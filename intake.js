'use strict';
function stepper(n) {
  return `<ol class="steps">${[msg.level0, msg.level1, msg.level2].map((s, i) => `<li ${n === i + 1 ? 'aria-current="step"' : ''} class="${i < n ? 'active' : ''}"><b>${i + 1 < n ? ico('Check', 15) : fmt(i + 1)}</b>${s}</li>`).join('')}</ol>`;
}
function evidenceField(receipt) {
  const types = receipt ? '.json,.png,.jpg,.jpeg,.pdf' : '.png,.jpg,.jpeg,.pdf';
  return `<label class="upload">${ico('FileCheck2', 24)}<b>${receipt ? msg.uploadReceipt : msg.uploadDocs}</b><small>PDF / PNG / JPEG ${receipt ? '/ JSON' : ''} · 10 MB</small><input type="file" id="localFile" accept="${types}" aria-label="${receipt ? msg.uploadReceipt : msg.uploadDocs}"></label><p class="err" role="alert"></p>`;
}
// Files selected here are never rendered, forwarded or retained. A header check is not a fraud check.
async function inspectFile(file, receipt) {
  if (!file || file.size === 0 || file.size > 10 * 1024 * 1024) throw Error('file');
  if (receipt && /\.json$/i.test(file.name) && file.size <= 1024) {
    const obj = JSON.parse(await file.text());
    if (!obj || typeof obj !== 'object' || Array.isArray(obj)) throw Error('receipt');
    return ['match', obj];
  }
  const bytes = new Uint8Array(await file.slice(0, 8).arrayBuffer());
  const formats = [
    [/\.pdf$/i, 'PDF', [37, 80, 68, 70, 45]],
    [/\.png$/i, 'PNG', [137, 80, 78, 71, 13, 10, 26, 10]],
    [/\.jpe?g$/i, 'JPEG', [255, 216, 255]],
  ];
  const valid = formats.find(
    ([ext, , prefix]) => ext.test(file.name) && prefix.every((b, i) => bytes[i] === b),
  );
  if (!valid) throw Error('file');
  return [receipt ? 'manual' : 'document', valid[1]];
}
function renderCase(r) {
  const index = reports.indexOf(r);
  if (index < 0) return;
  $('#intake').replaceChildren();
  const at = ['receiptDue', 'receiptReview', 'beneficiary'].includes(r.state) ? 3 : 2;
  $('#progress').innerHTML = stepper(r.state === 'beneficiary' ? 4 : at);
  const next = (event, val) => {
    if (reports[index] !== r) return;
    const changed = AidRules.transition(r, event, val);
    reports[index] = changed;
    renderCase(changed);
  };
  const action = (event, text, primary = false) =>
    `<button type="button" class="btn ${primary ? 'primary' : ''} wide" data-case="${event}">${text}</button>`;
  const replace = action('replace', msg.replace);
  const steps = {
    statement: () => note(msg.fileNotice) + evidenceField(false) + action('fixture', msg.sampleDoc),
    aiPending: () => note(msg.aiOffline) + replace,
    aiDemo: () =>
      note(msg.aiOffline) + action('screen', msg.aiPass, true) + action('flag', msg.aiFlag) + replace,
    clarify: () => note(msg.moreInfo) + replace,
    handoff: () => note(msg.handoffText) + action('refer', msg.sendLocal, true) + replace,
    localPending: () =>
      note(msg.localCheck) + action('issue', msg.localPass, true) + action('return', msg.aiFlag),
    receiptDue: () =>
      note(msg.receiptText) +
      action('download', msg.getReceipt) +
      evidenceField(true) +
      action('match', msg.useReceipt, true) +
      replace,
    receiptReview: () => note(msg.receiptPending) + action('retry', msg.replace),
    beneficiary: () => note(msg.finalText, 'BadgeCheck') + line(msg.level2, esc(r.receipt.reference)),
  };
  const box = $('#caseStep');
  box.innerHTML = `<div class="case-ref"><small>${r.id} · ${country(r.iso)} · ${medName(r.med)}</small><h3>${msg[r.state]}</h3></div>${steps[r.state]()}<div class="actions end">${button('account', msg.records + ico('ArrowRight', 16), 'link')}</div>`;
  box.querySelectorAll('[data-case]').forEach(
    (b) =>
      (b.onclick = () => {
        const event = b.dataset.case;
        if (event === 'download') {
          const a = document.createElement('a');
          a.href = URL.createObjectURL(
            new Blob([JSON.stringify(r.receipt)], { type: 'application/json' }),
          );
          a.download = r.id + '-sample.json';
          a.click();
          setTimeout(() => URL.revokeObjectURL(a.href), 1500);
          return;
        }
        next(
          event,
          event === 'issue'
            ? 'R-' + crypto.randomUUID().slice(0, 8)
            : event === 'match'
              ? r.receipt
              : undefined,
        );
      }),
  );
  const file = $('#localFile');
  if (file)
    file.onchange = async () => {
      file.disabled = true;
      try {
        const [event, value] = await inspectFile(file.files[0], at === 3);
        if (file.isConnected && modal.open) next(event, value);
      } catch {
        if (file.isConnected)
          box.querySelector('.err').textContent = at === 3 ? msg.badReceipt : msg.badFile;
      } finally {
        file.value = '';
        file.disabled = false;
      }
    };
  modal.scrollTop = 0;
}
