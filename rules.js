'use strict';
// All amounts are integer US cents. These functions operate on fictional demo records only.
const AidRules = (() => {
  const caps = { person: 100, org: 100000 };
  const valid = (n) => Number.isSafeInteger(n) && n >= 0;
  function pledge(kind, items, day, existing) {
    if (!Object.hasOwn(caps, kind) || !items.length) throw Error('empty');
    if (existing.some((x) => x.kind === kind && x.day === day)) throw Error('daily');
    const seen = new Set();
    for (const { drug, cents } of items) {
      if (!Number.isInteger(drug) || drug < 0 || drug > 7 || seen.has(drug)) throw Error('duplicate');
      if (!valid(cents) || !cents || cents > caps[kind]) throw Error('amount');
      seen.add(drug);
    }
    return {
      kind,
      day,
      items: items.map(({ drug, cents }) => ({ drug, cents })),
      state: 'pledged',
      paid: 0,
    };
  }
  function quote(record, quotes) {
    if (record.state !== 'pledged' || quotes.length !== record.items.length) throw Error('stage');
    const items = record.items.map((row) => {
      const q = quotes.find((v) => v.drug === row.drug);
      if (!q?.verified || !q.inStock || !q.providerApproved || !valid(q.assigned)) throw Error('quote');
      if (
        q.exclusive &&
        (!valid(q.floor) ||
          q.floor === 0 ||
          !valid(q.price) ||
          BigInt(q.price) * 5n > BigInt(q.floor) * 4n)
      )
        throw Error('price');
      return { ...row, due: Math.min(row.cents, q.assigned) };
    });
    const due = items.reduce((s, i) => s + i.due, 0);
    return { ...record, items, due, state: due ? 'quoted' : 'released' };
  }
  function settle(record, confirmed) {
    if (record.state !== 'quoted' || confirmed !== true) throw Error('consent');
    return { ...record, state: 'simulated', paid: record.due };
  }
  // No automatic approval: a complete file only proceeds to independent review.
  function sponsor(s) {
    if (
      s.pharma === true ||
      s.affiliated === true ||
      s.fraud36 === true ||
      s.litigation36 === true ||
      s.conditional === true ||
      s.prohibited === true
    )
      return 'ineligible';
    const clear = ['pharma', 'affiliated', 'fraud36', 'litigation36', 'conditional', 'prohibited'].every(
      (k) => s[k] === false,
    );
    const complete = [
      'owners',
      'company',
      'representative',
      'executives',
      'funds',
      'sanctionsReview',
    ].every((k) => s[k] === true);
    return clear && complete ? 'review' : 'hold';
  }
  const eligible = (people, base) =>
    valid(people) && valid(base) && base > 0 && people <= base && BigInt(people) * 10n > BigInt(base);
  function feedback(order, type, quantity, prior) {
    if (!order?.id || !valid(order.expected) || !order.expected || prior) throw Error('order');
    if (!['none', 'part', 'other'].includes(type)) throw Error('reason');
    if (type === 'part' && (!valid(quantity) || quantity === 0 || quantity >= order.expected))
      throw Error('quantity');
    return {
      order: order.id,
      type,
      received: type === 'part' ? quantity : type === 'none' ? 0 : null,
      status: 'pending',
    };
  }
  // The demo models a hand-off, not an authority to assess documents or sign receipts.
  function transition(report, event, value) {
    const routes = {
      statement: { document: 'aiPending', fixture: 'aiDemo' },
      aiPending: { replace: 'statement' },
      aiDemo: { flag: 'clarify', screen: 'handoff', replace: 'statement' },
      clarify: { replace: 'statement' },
      handoff: { refer: 'localPending', replace: 'statement' },
      localPending: { issue: 'receiptDue', return: 'clarify', replace: 'statement' },
      receiptDue: { manual: 'receiptReview', match: 'beneficiary', replace: 'statement' },
      receiptReview: { retry: 'receiptDue', replace: 'statement' },
    };
    const next = routes[report.state]?.[event];
    if (typeof next !== 'string') throw Error('stage');
    if (
      event === 'match' &&
      (!report.receipt ||
        !value ||
        !['demo', 'reference', 'caseId', 'issuer', 'revision'].every(
          (k) => value[k] === report.receipt[k],
        ) ||
        value.demo !== true ||
        value.caseId !== report.id ||
        value.revision !== report.revision)
    )
      throw Error('receipt');
    const out = { ...report, state: next };
    if (event === 'replace') {
      out.revision++;
      delete out.receipt;
      delete out.format;
    }
    if (event === 'document') out.format = value;
    if (event === 'issue')
      out.receipt = {
        demo: true,
        caseId: report.id,
        issuer: 'DEMO-LOCAL',
        revision: report.revision,
        reference: value,
      };
    return out;
  }
  return { caps, pledge, quote, settle, sponsor, eligible, feedback, transition };
})();
if (typeof module !== 'undefined') module.exports = AidRules;
