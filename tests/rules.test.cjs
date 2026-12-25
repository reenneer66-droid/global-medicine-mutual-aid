const test = require('node:test');
const assert = require('node:assert/strict');
const rules = require('../rules.js');
const first = '2026-12-25',
  items = [
    { drug: 1, cents: 100 },
    { drug: 2, cents: 50 },
  ];
const basket = rules.pledge('person', items, first, []);
const quotes = items.map(({ drug }) => ({
  drug,
  verified: true,
  inStock: true,
  providerApproved: true,
  assigned: 80,
}));
const complete = {
  pharma: false,
  affiliated: false,
  fraud36: false,
  litigation36: false,
  conditional: false,
  prohibited: false,
  owners: true,
  company: true,
  representative: true,
  executives: true,
  funds: true,
  sanctionsReview: true,
};
test('multiple medicines, one basket, nothing paid until quote', () => {
  assert.equal(basket.paid, 0);
  assert.equal(basket.items.length, 2);
  assert.throws(() => rules.pledge('person', items, first, [basket]), /daily/);
  assert.doesNotThrow(() => rules.pledge('person', items, '2026-12-26', [basket]));
  assert.throws(() => rules.pledge('person', [items[0], items[0]], first, []), /duplicate/);
  for (const cents of [0, -1, NaN, 1.1, 101])
    assert.throws(() => rules.pledge('person', [{ drug: 2, cents }], first, []));
});
test('organization cap is $1000 per drug, not per basket', () => {
  const pledges = [
    { drug: 0, cents: 100000 },
    { drug: 1, cents: 100000 },
  ];
  const o = rules.pledge('org', pledges, first, []);
  assert.equal(
    o.items.reduce((s, v) => s + v.cents, 0),
    200000,
  );
  assert.throws(() => rules.pledge('org', pledges, first, [o]), /daily/);
  assert.throws(() => rules.pledge('org', [{ drug: 5, cents: 100001 }], first, []), /amount/);
});
test('one confirmation after quote, no reassignment of unspent cents', () => {
  assert.throws(() => rules.settle(basket, true));
  assert.throws(() => rules.quote(basket, []));
  const q = rules.quote(basket, quotes);
  assert.equal(q.due, 130);
  assert.equal(q.paid, 0);
  assert.throws(() => rules.settle(q, false));
  const paid = rules.settle(q, true);
  assert.equal(paid.paid, 130);
  assert.throws(() => rules.settle(paid, true));
  const released = rules.quote(
    basket,
    quotes.map((q) => ({ ...q, assigned: 0 })),
  );
  assert.equal(released.state, 'released');
  assert.throws(() => rules.settle(released, true));
});
test('only verified and available supply, reject unsupported exclusive price', () => {
  for (const diff of [
    { inStock: false },
    { verified: false },
    { providerApproved: false },
    { assigned: -1 },
    { exclusive: true },
    { exclusive: true, floor: 100, price: 81 },
  ]) {
    assert.throws(() => rules.quote(basket, [{ ...quotes[0], ...diff }, quotes[1]]));
  }
  assert.doesNotThrow(() =>
    rules.quote(basket, [{ ...quotes[0], exclusive: true, floor: 100, price: 80 }, quotes[1]]),
  );
});
test('no automatic sponsor approval, no bypass with missing information', () => {
  assert.equal(rules.sponsor(complete), 'review');
  assert.equal(rules.sponsor({}), 'hold');
  for (const key of Object.keys(complete)) {
    const copy = { ...complete };
    delete copy[key];
    assert.equal(rules.sponsor(copy), 'hold');
    if (!complete[key]) assert.equal(rules.sponsor({ ...complete, [key]: true }), 'ineligible');
  }
});
test('strictly over ten percent, known verified denominator', () => {
  assert.equal(rules.eligible(1000000, 10000000), false);
  assert.equal(rules.eligible(1000001, 10000000), true);
  assert.equal(rules.eligible(11, 10), false);
  assert.equal(rules.eligible(10, 0), false);
});
const start = { id: 'DEMO-one', revision: 1, state: 'statement' };
const move = rules.transition;
test('receipt validation is a separate step after both checks', () => {
  const doc = move(start, 'document', 'PDF');
  assert.equal(doc.state, 'aiPending');
  assert.throws(() => move(doc, 'screen'));
  assert.throws(() => move(doc, 'issue'));
  const sample = move(start, 'fixture');
  const screened = move(sample, 'screen');
  const pending = move(screened, 'refer');
  const issued = move(pending, 'issue', 'R-100');
  for (const v of [start, sample, screened, pending, move(sample, 'flag'), move(pending, 'return')])
    assert.throws(() => move(v, 'match', issued.receipt));
  assert.equal(issued.state, 'receiptDue');
  const image = move(issued, 'manual');
  assert.equal(image.state, 'receiptReview');
  assert.throws(() => move(image, 'match', issued.receipt));
  for (const key of ['reference', 'revision', 'issuer', 'caseId', 'demo'])
    assert.throws(() => move(issued, 'match', { ...issued.receipt, [key]: null }));
  const replaced = move(issued, 'replace');
  assert.equal(replaced.revision, 2);
  assert(!replaced.receipt);
  const done = move(issued, 'match', issued.receipt);
  assert.equal(done.state, 'beneficiary');
  assert.throws(() => move(done, 'match', issued.receipt));
});
test('feedback is tied to the original order and never creates a second request', () => {
  const order = { id: 'A-001', expected: 60 };
  const feedback = rules.feedback(order, 'part', 30);
  assert.equal(feedback.order, order.id);
  assert.equal(feedback.received, 30);
  assert.throws(() => rules.feedback(order, 'part', 30, feedback));
  for (const n of [0, 60, 61, 0.5, NaN]) assert.throws(() => rules.feedback(order, 'part', n));
  assert.equal(rules.feedback(order, 'other').received, null);
  assert.equal(rules.feedback(order, 'none').received, 0);
});
