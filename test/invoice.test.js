'use strict';

const assert = require('node:assert/strict');
const test = require('node:test');

const invoice = require('../lib/invoice');
const pricing = require('../lib/pricing');

function item(name, price, qty, hsn, gstRate) {
  return { name, sku: name.toUpperCase().replace(/ /g, '-'), price, qty, hsn, gstRate };
}

function calculateBoth(order) {
  return {
    invoice: invoice.computeInvoiceFigures(order),
    checkout: pricing.computeTotals(order.items, order.coupon)
  };
}

function invoiceSnapshot(figures) {
  return {
    subtotal: figures.subtotal,
    discount: figures.discount,
    tax: figures.tax,
    cgst: figures.cgst,
    sgst: figures.sgst,
    total: figures.total,
    rows: figures.rows.map(function (row) {
      return {
        name: row.name,
        sku: row.sku,
        hsn: row.hsn,
        qty: row.qty,
        price: row.price,
        gstPercent: row.gstPercent,
        line: row.line,
        lineTax: row.lineTax
      };
    })
  };
}

test('CURRENT BEHAVIOUR: #1001 invoice uses the supplied 5% and 12% rates without a coupon', function () {
  const order = {
    id: 1001,
    coupon: '',
    items: [
      item('Five percent item', 640, 1, '1006', 5),
      item('Twelve percent item', 450, 1, '0405', 12)
    ]
  };
  const { invoice: figures, checkout } = calculateBoth(order);

  assert.deepEqual(invoiceSnapshot(figures), {
    subtotal: 1090,
    discount: 0,
    tax: 86,
    cgst: 43,
    sgst: 43,
    total: 1176,
    rows: [
      { name: 'Five percent item', sku: 'FIVE-PERCENT-ITEM', hsn: '1006', qty: 1, price: 640, gstPercent: 5, line: 640, lineTax: 32 },
      { name: 'Twelve percent item', sku: 'TWELVE-PERCENT-ITEM', hsn: '0405', qty: 1, price: 450, gstPercent: 12, line: 450, lineTax: 54 }
    ]
  });
  assert.equal(checkout.tax, 86);
  assert.equal(checkout.total, 1176);
});

test('#1002 invoice applies SAVE10 to subtotal before calculating GST', function () {
  const order = {
    id: 1002,
    coupon: 'SAVE10',
    items: [
      item('Five percent item', 600, 1, '1006', 5),
      item('Eighteen percent item', 400, 1, '0902', 18)
    ]
  };
  const { invoice: figures, checkout } = calculateBoth(order);

  assert.deepEqual(invoiceSnapshot(figures), {
    subtotal: 1000,
    discount: 100,
    tax: 91.8,
    cgst: 45.9,
    sgst: 45.9,
    total: 991.8,
    rows: [
      { name: 'Five percent item', sku: 'FIVE-PERCENT-ITEM', hsn: '1006', qty: 1, price: 600, gstPercent: 5, line: 600, lineTax: 27 },
      { name: 'Eighteen percent item', sku: 'EIGHTEEN-PERCENT-ITEM', hsn: '0902', qty: 1, price: 400, gstPercent: 18, line: 400, lineTax: 64.8 }
    ]
  });
  assert.equal(checkout.discount, 100);
  assert.equal(checkout.tax, 91.8);
  assert.equal(checkout.total, 991.8);
});

test('#1004 invoice honors the SAVE10 ₹150 cap before calculating GST on ₹2,240', function () {
  const order = {
    id: 1004,
    coupon: 'SAVE10',
    items: [
      item('Five percent item', 1000, 1, '1006', 5),
      item('Twelve percent item', 1240, 1, '0405', 12)
    ]
  };
  const { invoice: figures, checkout } = calculateBoth(order);

  assert.deepEqual(invoiceSnapshot(figures), {
    subtotal: 2240,
    discount: 150,
    tax: 185.49,
    cgst: 92.75,
    sgst: 92.74,
    total: 2275.49,
    rows: [
      { name: 'Five percent item', sku: 'FIVE-PERCENT-ITEM', hsn: '1006', qty: 1, price: 1000, gstPercent: 5, line: 1000, lineTax: 46.65 },
      { name: 'Twelve percent item', sku: 'TWELVE-PERCENT-ITEM', hsn: '0405', qty: 1, price: 1240, gstPercent: 12, line: 1240, lineTax: 138.84 }
    ]
  });
  assert.equal(checkout.discount, 150);
  assert.equal(checkout.tax, 185.49);
  assert.equal(checkout.total, 2275.49);
});
test('CURRENT BEHAVIOUR: #1008 invoice and checkout agree for all-18% items without a coupon', function () {
  const order = {
    id: 1008,
    coupon: '',
    items: [
      item('Eighteen percent item A', 100, 1, '0902', 18),
      item('Eighteen percent item B', 200, 1, '0901', 18)
    ]
  };
  const { invoice: figures, checkout } = calculateBoth(order);

  assert.deepEqual(invoiceSnapshot(figures), {
    subtotal: 300,
    discount: 0,
    tax: 54,
    cgst: 27,
    sgst: 27,
    total: 354,
    rows: [
      { name: 'Eighteen percent item A', sku: 'EIGHTEEN-PERCENT-ITEM-A', hsn: '0902', qty: 1, price: 100, gstPercent: 18, line: 100, lineTax: 18 },
      { name: 'Eighteen percent item B', sku: 'EIGHTEEN-PERCENT-ITEM-B', hsn: '0901', qty: 1, price: 200, gstPercent: 18, line: 200, lineTax: 36 }
    ]
  });
  assert.equal(checkout.tax, 54);
  assert.equal(checkout.total, 354);
});

test('invoice matches checkout HSN slabs and capped SAVE10 discount before tax', function () {
  const order = {
    id: 1004,
    coupon: 'SAVE10',
    items: [
      { name: 'Five percent item', sku: 'FIVE-PERCENT-ITEM', price: 1000, qty: 1, hsn: '1006' },
      { name: 'Twelve percent item', sku: 'TWELVE-PERCENT-ITEM', price: 1240, qty: 1, hsn: '0405' }
    ]
  };
  const { invoice: figures, checkout } = calculateBoth(order);

  assert.deepEqual(invoiceSnapshot(figures), {
    subtotal: 2240,
    discount: 150,
    tax: 185.49,
    cgst: 92.75,
    sgst: 92.74,
    total: 2275.49,
    rows: [
      { name: 'Five percent item', sku: 'FIVE-PERCENT-ITEM', hsn: '1006', qty: 1, price: 1000, gstPercent: 5, line: 1000, lineTax: 46.65 },
      { name: 'Twelve percent item', sku: 'TWELVE-PERCENT-ITEM', hsn: '0405', qty: 1, price: 1240, gstPercent: 12, line: 1240, lineTax: 138.84 }
    ]
  });
  assert.equal(checkout.discount, 150);
  assert.equal(checkout.tax, 185.49);
  assert.equal(checkout.total, 2275.49);
});
