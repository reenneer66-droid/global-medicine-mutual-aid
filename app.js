'use strict';
const $ = (s) => document.querySelector(s),
  $$ = (s) => [...document.querySelectorAll(s)];
const modal = $('#dialog');
let route = 'overview',
  month = 12,
  metric = 'n',
  drug = -1,
  page = 0,
  query = '',
  picked = 356,
  kind = 'person';
let reports = [],
  orders = [],
  complaint = null,
  pledgeDraft = {},
  zoom = 1,
  offset = [0, 0];
const votes = new Set(),
  today = () => new Date().toISOString().slice(0, 10);
// Only an explicit language preference persists. No automatic locale inference or remote translation.
const langKey = 'medicine-aid.language';
let lang = 'en',
  msg,
  regionNames,
  langNames,
  numbers,
  currency,
  percentage;
try {
  const saved = localStorage.getItem(langKey);
  if (saved && Object.hasOwn(catalogs, saved)) lang = saved;
} catch {
  /* A restricted browser can still switch languages for this session. */
}
function initLocale() {
  msg = catalogs[lang];
  const root = document.documentElement;
  root.lang = lang;
  root.dir = ['ar', 'fa', 'ur', 'he'].includes(lang) ? 'rtl' : 'ltr';
  regionNames = new Intl.DisplayNames(lang, { type: 'region' });
  langNames = new Intl.DisplayNames(lang, { type: 'language' });
  numbers = new Intl.NumberFormat(lang);
  percentage = new Intl.NumberFormat(lang, {
    style: 'percent',
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  });
  currency = new Intl.NumberFormat(lang, { style: 'currency', currency: 'USD' });
}
const fmt = (n) => numbers.format(n),
  percent = (fraction) => percentage.format(fraction),
  money = (c) => currency.format(c / 100);
const sampleOrder = Object.freeze({ id: 'A-001', expected: 60, drug: 4 });
const esc = (s) =>
  String(s)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
const name = () => msg.name;
const ico = (key, size = 18) =>
  `<svg class="ico" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${icons[key]}</svg>`;
const button = (action, label, cls = 'btn') =>
  `<button type="button" class="${cls}" data-act="${action}">${label}</button>`;
const iconBtn = (act, i, title, cls = 'icon') =>
  `<button type="button" class="${cls}" aria-label="${title}" title="${title}" data-act="${act}">${ico(i, 19)}</button>`;
const opt = (v, label, current) =>
  `<option value="${v}" ${v == current ? 'selected' : ''}>${label}</option>`;
const medName = (k) => msg['drug' + k],
  illness = (k) => msg['illness' + (k === 1 ? 0 : k)],
  photo = (k) =>
    `<img class="drug-photo" src="${illustrations[drugs[k][2]]}" alt="" width="48" height="48">`;
const regions = {
  zh: new Intl.DisplayNames('zh-CN', { type: 'region' }),
  en: new Intl.DisplayNames('en', { type: 'region' }),
};
// Hong Kong, Macao and Taiwan share China's listing, application area and petition.
const cnAreas = ['HK', 'MO', 'TW'];
const country = (iso) => regionNames.of(cnAreas.includes(iso) ? 'CN' : iso);
const areaNames = () =>
  lang === 'zh-CN'
    ? ['中国香港', '中国澳门', '中国台湾']
    : lang === 'zh-Hant'
      ? ['中國香港', '中國澳門', '中國臺灣']
      : cnAreas.map((code) => regionNames.of(code));
function matchPlace(r, term) {
  const labels = [country(r.iso), regions.en.of(r.iso), regions.zh.of(r.iso), r.iso];
  if (r.iso === 'CN')
    labels.push(
      ...areaNames(),
      ...cnAreas,
      '中国香港',
      '中国澳门',
      '中国台湾',
      '中國香港',
      '中國澳門',
      '中國臺灣',
      '中國台灣',
      '台湾省',
      '香港特別行政區',
      '澳門特別行政區',
      'Hong Kong',
      'Hongkong',
      'Macau',
      'Macao',
      'Taiwan',
    );
  const fold = (s) =>
    s
      .normalize('NFKD')
      .replace(/\p{M}/gu, '')
      .toLowerCase()
      .replace(/[\s,，-]/g, '');
  return labels.some((label) => fold(label).includes(fold(term)));
}
const areaNote = (iso) =>
  iso === 'CN'
    ? `<p class="territories"><strong>${country('CN')}</strong> · ${areaNames().map(esc).join(' / ')}</p>`
    : '';
const ordered = () => [...places].sort((a, b) => country(a[1]).localeCompare(country(b[1]), lang));
const regionList = (v) =>
  ordered()
    .map(([id, iso]) => opt(id, country(iso), v))
    .join('');
const drugList = (v) => drugs.map((d, k) => opt(k, medName(k), v)).join('');
const sample = () => `<span class="sample">${ico('FlaskConical', 14)}${msg.demo}</span>`;
const months = () =>
  Array.from({ length: 12 }, (_, i) => opt(12 - i, monthName(12 - i), month)).join('');
function monthName(n) {
  return new Date(2026, n - 1, 1).toLocaleDateString(lang, {
    year: 'numeric',
    month: 'short',
    calendar: 'gregory',
  });
}
function filter(id, icon, label, content) {
  return `<label class="filter">${ico(icon, 16)}<select id="${id}" aria-label="${label}">${content}</select>${ico('ChevronDown', 15)}</label>`;
}
const dateFilter = () => filter('month', 'CalendarDays', msg.month, months());
function title(text, actions = '') {
  return `<div class="page-title"><div><h1>${text}</h1>${sample()}</div><div class="actions">${actions}</div></div>`;
}
const segment = (a, b, selected) =>
  `<div class="segment">${[a, b].map(([act, v]) => `<button type="button" aria-pressed="${selected === act}" data-act="${act}">${v}</button>`).join('')}</div>`;
function toast(txt) {
  const node = $('#notice');
  node.textContent = txt;
  node.classList.add('show');
  clearTimeout(toast.timeout);
  toast.timeout = setTimeout(() => node.classList.remove('show'), 3300);
}
function show(heading, html) {
  modal.innerHTML = `<div class="modal-head"><h2 id="dialog-title">${heading}</h2>${iconBtn('close', 'X', msg.close)}</div><div class="modal-content">${html}</div>`;
  if (!modal.open) modal.showModal();
  modal.scrollTop = 0;
}
function nav() {
  const links = [
    ['overview', msg.home],
    ['medicines', msg.catalog],
    ['petition', msg.petitions],
    ['initiative', msg.mission],
    ['governance', msg.governance],
  ];
  const menu = links
    .map(([id, label]) => `<a href="#${id}" ${route === id ? 'aria-current="page"' : ''}>${label}</a>`)
    .join('');
  $('#top').innerHTML =
    `<div class="wrap topbar"><a class="brand" href="#overview"><img src="${mark}" width="36" height="36" alt=""><span>${name()}</span></a><nav>${menu}</nav><div class="nav-tools"><button type="button" class="lang" data-act="language" aria-label="${msg.language}" title="${msg.language}">${ico('Globe', 18)}<bdi>${lang.split('-')[0].toUpperCase()}</bdi>${ico('ChevronDown', 13)}</button>${iconBtn('account', 'CircleUserRound', msg.records, 'user-icon')}${button('register', ico('Plus', 18) + msg.report, 'btn primary new')}${iconBtn('menu', 'Menu', msg.menu, 'mobile-menu')}</div></div><nav id="smallnav" hidden>${menu}<a href="#account">${msg.records}</a></nav>`;
  $('#foot').innerHTML =
    `<div class="wrap foot"><span>${msg.name} · ${msg.demo}</span><nav><a href="#initiative">${msg.mission}</a>${button('method', msg.method, 'text')}<a href="#governance">${msg.governance}</a><a href="#thanks">${msg.thanks}</a>${button('terms', msg.terms, 'text')}</nav><div class="no-funds">${ico('ShieldCheck',16)}<span>${msg.noFunds}</span></div></div>`;
}
function languagePicker() {
  const options = Object.keys(catalogs).map((code) => {
    const label = new Intl.DisplayNames(code, { type: 'language' }).of(code);
    const native =
      code === 'zh-CN'
        ? '简体中文'
        : code === 'zh-Hant'
          ? '繁體中文'
          : label[0].toLocaleUpperCase(code) + label.slice(1);
    const second = langNames.of(code),
      english = new Intl.DisplayNames('en', { type: 'language' }).of(code);
    return {
      code,
      native,
      second,
      search: [code, english, native, second].join(' ').toLocaleLowerCase(lang),
    };
  });
  show(
    msg.language,
    `<label class="search locale-search">${ico('Search')}<input type="search" autocomplete="off" maxlength="50" placeholder="${msg.findLanguage}" aria-label="${msg.findLanguage}"></label><div class="locale-list"></div>`,
  );
  const search = $('.locale-search input');
  function update() {
    const q = search.value.toLocaleLowerCase(lang).trim();
    $('.locale-list').innerHTML =
      options
        .filter((row) => row.search.includes(q))
        .map(
          ({ code, native, second }) =>
            `<button type="button" class="locale" data-act="lang:${code}" aria-pressed="${code === lang}"><span><bdi lang="${code}">${esc(native)}</bdi><small>${esc(second)}</small></span>${code === lang ? ico('Check') : ''}</button>`,
        )
        .join('') || `<p class="empty">${msg.notFound}</p>`;
  }
  search.oninput = update;
  update();
}
function spark(k) {
  const vals = Array.from({ length: 18 }, (_, i) => data(month - 17 + i, drug)[k]);
  const low = Math.min(...vals),
    range = Math.max(1e-6, Math.max(...vals) - low);
  const pts = vals.map((n, i) => [i * 6, 32 - ((n - low) * 27) / range]);
  let path = `M${pts[0].join(' ')}`;
  for (let j = 1; j < pts.length; j++) {
    const [x, y] = pts[j];
    path += ` C${x - 3} ${pts[j - 1][1]} ${x - 3} ${y} ${x} ${y}`;
  }
  return `<svg class="spark" viewBox="-1 0 104 40" aria-hidden="true"><defs><linearGradient id="${k}-ink" x2="0" y2="1"><stop stop-color="currentColor" stop-opacity=".21"/><stop offset="1" stop-color="currentColor" stop-opacity="0"/></linearGradient></defs><path d="${path} V40 H0Z" fill="url(#${k}-ink)"/><path d="${path}" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>`;
}
function stats(s) {
  return `<section class="kpis">${[
    ['n', 'UsersRound', msg.verifiedNeed, 'green'],
    ['met', 'PackageCheck', msg.supplied, 'blue'],
    ['missing', 'HandHeart', msg.unmetNeed, 'orange'],
    ['coverage', 'ChartNoAxesCombined', msg.pct, 'purple'],
  ]
    .map(
      ([k, icon, label, c]) =>
        `<article class="kpi ${c}"><div class="klabel"><span class="tone">${ico(icon, 19)}</span>${label}</div><div class="statline"><b>${k === 'coverage' ? percent(s[k] / 100) : fmt(s[k])}</b>${spark(k)}</div></article>`,
    )
    .join('')}</section>`;
}
function medRow(d, max) {
  return `<button class="medrow" data-act="drug:${d.k}">${photo(d.k)}<span class="rowbody"><span class="rowtop"><strong>${medName(d.k)}</strong><b>${fmt(d.n)}</b></span><span class="track"><i data-width="${(100 * d.n) / max}"></i></span></span></button>`;
}
function overview() {
  const s = data(month, drug),
    all = data(month).meds;
  return (
    title(
      msg.overview,
      filter('drug', 'Pill', msg.drugFilter, opt(-1, msg.allDrugs, drug) + drugList(drug)) +
        dateFilter(),
    ) +
    stats(s) +
    `<div class="visuals"><section class="mapbox panel"><div class="panel-head"><h2>${msg.distribution}</h2>${segment(['metric:n', msg.need], ['metric:missing', msg.unmet], 'metric:' + metric)}</div><div id="geo"></div></section><section class="panel medbox"><div class="panel-head"><h2>${msg.medicines}</h2><a href="#medicines" class="link">${msg.all}${ico('ArrowRight', 16)}</a></div><div class="medlist">${all
      .slice(0, 6)
      .map((d) => medRow(d, Math.max(...all.map((v) => v.n))))
      .join('')}</div></section></div>
 <section class="panel tablebox"><div class="panel-head"><h2>${msg.countries}</h2><label class="search">${ico('Search', 17)}<input id="find" type="search" value="${esc(query)}" aria-label="${msg.search}" placeholder="${msg.search}"></label></div><div id="results"></div></section>`
  );
}
function table() {
  const rows = data(month, drug)
    .rows.filter((r) => matchPlace(r, query.trim()))
    .sort((a, b) => country(a.iso).localeCompare(country(b.iso), lang));
  const pages = Math.max(1, Math.ceil(rows.length / 8));
  page = Math.min(page, pages - 1);
  $('#results').innerHTML = rows.length
    ? `<div class="scroll"><table><thead><tr>${[msg.region, msg.verifiedNeed, msg.supplied, msg.unmet, msg.rate, ''].map((x) => `<th>${x}</th>`).join('')}</tr></thead><tbody>${rows
        .slice(page * 8, page * 8 + 8)
        .map(
          (r) =>
            `<tr><td>${button('place:' + r.id, country(r.iso), 'text')}</td><td>${fmt(r.n)}</td><td>${fmt(r.met)}</td><td>${fmt(r.missing)}</td><td>${percent(r.met / r.n)}</td><td>${iconBtn('place:' + r.id, 'ChevronRight', country(r.iso))}</td></tr>`,
        )
        .join(
          '',
        )}</tbody></table></div><div class="pager"><small>${msg.regionCount.replace('{n}', fmt(rows.length))}</small><div><button class="icon" data-act="prev" aria-label="${msg.prev}" ${!page ? 'disabled' : ''}>${ico('ChevronLeft')}</button>${fmt(page + 1)} / ${fmt(pages)}<button class="icon" data-act="next" aria-label="${msg.next}" ${page >= pages - 1 ? 'disabled' : ''}>${ico('ChevronRight')}</button></div></div>`
    : `<p class="empty">${msg.notFound}</p>`;
}
const shades = ['#e3e9eb', '#c4ede3', '#83d6c6', '#3db8a4', '#0a907f', '#006257'];
function geo() {
  const s = data(month, drug),
    byId = new Map(s.rows.map((row) => [row.id, row]));
  const max = Math.max(...s.rows.map((d) => d[metric])),
    step = max > 20000 ? 1000 : max > 2000 ? 100 : 10;
  const limits = [0.08, 0.2, 0.38, 0.66].map((p) => Math.ceil((max * p) / step) * step);
  const short = (n) => (n >= 1000 ? fmt(n / 1000) + 'k' : fmt(n));
  const values = [
    msg.noData,
    `<${short(limits[0])}`,
    ...limits.slice(0, -1).map((x, i) => `${short(x)}–${short(limits[i + 1])}`),
    `${short(limits[3])}+`,
  ];
  $('#geo').innerHTML =
    `<div class="viewport"><svg id="map" viewBox="-8 -8 1016 ${atlas.h + 16}" aria-label="${msg.mapTitle}"><g>${atlas.paths
      .map(([id, p]) => {
        const rec = byId.get(id);
        const c = rec ? 1 + limits.filter((v) => v <= rec[metric]).length : 0;
        return `<path ${rec ? `data-id="${id}" aria-label="${country(rec.iso)} ${fmt(rec[metric])}"` : ''} d="${p}" fill="${shades[c]}"/>`;
      })
      .join(
        '',
      )}${atlas.cnHitAreas.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="1.1" fill="transparent" data-id="156" aria-hidden="true"/>`).join('')}</g></svg><div class="zoom">${iconBtn('in', 'Plus', msg.zoomIn)}${iconBtn('out', 'Minus', msg.zoomOut)}${iconBtn('reset', 'Maximize2', msg.reset)}</div><div id="tip" hidden></div></div><div class="legend">${values.map((v) => `<span><i></i><bdi dir="ltr">${esc(v)}</bdi></span>`).join('')}${iconBtn('method', 'Info', msg.method)}</div>`;
  $$('.legend i').forEach((el, i) => (el.style.backgroundColor = shades[i]));
  let start = null;
  const viewport = $('.viewport'),
    tip = $('#tip');
  viewport.onpointerdown = (e) => {
    if (!e.target.closest('.zoom'))
      start = { x: e.clientX, y: e.clientY, offset: [...offset], id: e.target.dataset.id };
  };
  viewport.onpointermove = (e) => {
    if (start && zoom > 1) {
      offset = [start.offset[0] + e.clientX - start.x, start.offset[1] + e.clientY - start.y];
      applyZoom();
      tip.hidden = true;
      return;
    }
    const rec = byId.get(+e.target.dataset.id);
    tip.hidden = !rec;
    if (!rec) return;
    const rect = viewport.getBoundingClientRect();
    tip.innerHTML = `<strong>${country(rec.iso)}</strong><br>${metric === 'n' ? msg.need : msg.unmet} · ${fmt(rec[metric])}`;
    tip.style.left =
      Math.min(rect.width - tip.offsetWidth - 6, Math.max(5, e.clientX - rect.left + 12)) + 'px';
    tip.style.top = Math.max(4, e.clientY - rect.top - 67) + 'px';
  };
  viewport.onpointerup = (e) => {
    if (start?.id && Math.hypot(e.clientX - start.x, e.clientY - start.y) < 6) {
      tip.hidden = true;
      place(+start.id);
    }
    start = null;
  };
  viewport.onpointerleave = viewport.onpointercancel = () => {
    tip.hidden = true;
    start = null;
  };
  applyZoom();
}
function applyZoom() {
  const viewport = $('.viewport');
  const bounds = [viewport.clientWidth, viewport.clientHeight].map((v) => (v * (zoom - 1)) / 2);
  offset = offset.map((v, i) => Math.max(-bounds[i], Math.min(v, bounds[i])));
  $('#map').style.transform = `translate(${offset[0]}px,${offset[1]}px) scale(${zoom})`;
  viewport.classList.toggle('zoomed', zoom > 1);
  $('[data-act="in"]').disabled = zoom >= 4;
  $('[data-act="out"]').disabled = zoom <= 1;
}
const group = (label, body) => `<label class="field"><span>${label}</span>${body}</label>`;
const note = (text, icon = 'Info') => `<div class="hint">${ico(icon, 18)}<span>${text}</span></div>`;
const line = (label, value) => `<div class="line"><span>${label}</span><strong>${value}</strong></div>`;
const block = (title, text) => `<h3>${title}</h3><p>${text}</p>`;
const demoText = () => msg.local;
function place(id) {
  const r = data(month, drug).rows.find((v) => v.id === id);
  picked = id;
  show(
    country(r.iso) + ' · ' + msg.need,
    smallDate() +
      areaNote(r.iso) +
      `<div class="mini">${line(msg.verifiedNeed, fmt(r.n))}${line(msg.supplied, fmt(r.met))}${line(msg.unmetNeed, fmt(r.missing))}</div><h3>${msg.unmetByDrug}</h3>${r.meds.map((d) => line(medName(d.k), fmt(d.missing))).join('')}<div class="actions end">${button('petition', msg.viewPetition)}${button('register', msg.report, 'btn primary')}</div>`,
  );
}
const smallDate = () => `<div class="small-date">${sample()} ${monthName(month)}</div>`;
function drugDetail(k) {
  const v = data(month).meds[k];
  show(
    medName(k),
    `<div class="product">${photo(k)}<div>${smallDate()}<b>${msg.regions}: ${places.length}</b></div></div>` +
      line(msg.verifiedNeed, fmt(v.n)) +
      line(msg.supplied, fmt(v.met)) +
      line(msg.unmetNeed, fmt(v.missing)) +
      line(msg.rate, percent(v.met / v.n)) +
      `<div class="actions end">${button('focus:' + k, msg.map)}${button('basket:' + k, msg.pledgeDemo, 'btn primary')}</div>`,
  );
}
function medicines() {
  const meds = data(month).meds;
  return (
    title(
      msg.medicines,
      dateFilter() + button('basket', ico('ShoppingBasket') + msg.pledgeDemo, 'btn primary'),
    ) +
    `<section class="catalog">${meds.map((d) => `<button class="panel medcard" data-act="drug:${d.k}"><div class="product">${photo(d.k)}<div><h2>${medName(d.k)}</h2><small>${illness(d.k)}</small></div>${ico('ChevronRight')}</div>${line(msg.verifiedNeed, fmt(d.n))}${line(msg.unmetNeed, fmt(d.missing))}<span class="track"><i data-width="${(100 * d.met) / d.n}"></i></span><small>${msg.rate} ${percent(d.met / d.n)}</small></button>`).join('')}</section>` +
    note(msg.fiction)
  );
}
function register(mode = 'new', active = null) {
  const options = (prefix, count) =>
    Array.from({ length: count }, (_, i) =>
      opt(i, (prefix === 'level' ? fmt(i + 1) + ' · ' : '') + msg[prefix + i], 0),
    ).join('');
  show(
    msg.reportTitle,
    `<div class="request-switch">${segment(['entry:new', ico('ClipboardPlus') + msg.newNeed], ['entry:feedback', ico('MessageCircleMore') + msg.feedbackTab], 'entry:' + mode)}</div>` +
      `<section data-entry="new"><div id="progress"></div><div id="caseStep"></div><div id="intake">${note(msg.noHealth)}
    <form id="report" autocomplete="off">
    <div class="row-title"><b>${msg.level0}</b>${button('example', ico('FileText', 15) + msg.example, 'link')}</div>
    <div class="two">${group(msg.fullName, '<input required name="applicant" autocomplete="off" maxlength="64" placeholder="Alex Demo">')}
    ${group(msg.idNumber, '<input required name="documentId" type="text" autocomplete="off" placeholder="DEMO-1234" maxlength="14" pattern="DEMO-[0-9]{4,9}" title="DEMO-1234">')}</div>
    ${group(msg.personal, `<textarea name="statement" required rows="2" maxlength="480" spellcheck="false" placeholder="${msg.personalHint}"></textarea>`)}
    <div class="two">
    ${group(msg.region, `<select name="area">${regionList(picked)}</select>`)}
    ${group(msg.med, `<select name="med" id="registerDrug">${drugList(Math.max(drug, 0))}</select>`)}</div>
    ${group(msg.condition, `<output id="condition">${illness(Math.max(drug, 0))}</output>`)}
    <div class="two">${group(msg.needQty, '<input required type="number" name="need" min="1" max="9999" value="3">')}${group(msg.gotQty, '<input type="number" name="got" min="0" max="9999" value="1">')}</div>
    ${group(msg.obstacle, `<select name="issue">${options('issue', 5)}</select>`)}
    <small>${msg.unknownHint}</small><p class="err" role="alert"></p><button class="btn primary wide">${msg.save}${ico('ArrowRight')}</button></form></div></section>
    <section data-entry="feedback">${deliveryInfo()}${complaint ? '' : feedbackForm()}</section>`,
  );
  chooseEntry(mode);
  if (!complaint) bindFeedback();
  if (active) {
    renderCase(active);
    return;
  }
  $('#progress').innerHTML = stepper(1);
  $('#registerDrug').onchange = (e) => ($('#condition').textContent = illness(+e.target.value));
  $('#report').onsubmit = (e) => {
    e.preventDefault();
    const v = Object.fromEntries(new FormData(e.target));
    if (
      !places.some(([id]) => String(id) === v.area) ||
      !drugs[Number(v.med)] ||
      !Number.isInteger(+v.need) ||
      +v.need < 1 ||
      +v.need > 9999 ||
      !Number.isInteger(+v.got) ||
      +v.got < 0 ||
      +v.got > +v.need
    ) {
      $('.err').textContent = msg.tooMany;
      return;
    }
    if (!v.applicant.trim() || !v.statement.trim() || !/^DEMO-[0-9]{4,9}$/.test(v.documentId)) {
      $('#report .err').textContent = msg.noHealth;
      return;
    }
    // Never retain a name, document number, narrative or raw file in a demo record.
    const record = {
      id: 'DEMO-' + crypto.randomUUID().slice(0, 8),
      state: 'statement',
      revision: 1,
      med: Number(v.med),
      need: Number(v.need),
      got: v.got === '' ? '' : Number(v.got),
      issue: Number(v.issue),
      iso: places.find(([id]) => id == v.area)[1],
    };
    reports.push(record);
    renderCase(record);
  };
}
function chooseEntry(mode) {
  $$('[data-entry]').forEach((el) => (el.hidden = el.dataset.entry !== mode));
  $$('.request-switch button').forEach((el) =>
    el.setAttribute('aria-pressed', el.dataset.act === 'entry:' + mode),
  );
}
function deliveryInfo() {
  const context = `<div class="delivery-info">${photo(sampleOrder.drug)}<div><b>${medName(sampleOrder.drug)}</b><br><small>${msg.orderSample}</small></div></div>`;
  if (!complaint) return context;
  const labels = { none: msg.none, part: msg.submitShort, other: msg.incorrect };
  return (
    context +
    line(msg.feedbackTab, msg.inReview) +
    line(msg.obstacle, labels[complaint.type]) +
    line(msg.gotTablets, complaint.received === null ? msg.unknown : fmt(complaint.received)) +
    note(msg.receivedNote)
  );
}
function feedbackForm() {
  return `<form id="deliveryForm" autocomplete="off">${group(msg.obstacle, `<select id="missing"><option value="none">${msg.none}</option><option value="part">${msg.submitShort}</option><option value="other">${msg.incorrect}</option></select>`)}
  <div id="partialAmount" hidden>${group(msg.gotTablets, `<input type="number" min="1" max="${sampleOrder.expected - 1}" id="actual" value="30" disabled required>`)}</div>
  ${note(msg.independent)}<p class="err" role="alert"></p><button class="btn primary wide" data-act="sendfeedback">${msg.saveFeedback}</button></form>`;
}
function bindFeedback() {
  const field = $('#missing'),
    amount = $('#actual');
  field.onchange = () => {
    amount.disabled = $('#partialAmount').hidden = field.value !== 'part';
  };
  $('#deliveryForm').onsubmit = (e) => {
    e.preventDefault();
    try {
      complaint = AidRules.feedback(sampleOrder, field.value, amount.valueAsNumber, complaint);
    } catch {
      $('#deliveryForm .err').textContent = msg.quantityError;
      return;
    }
    go('account');
    toast(msg.feedbackSaved);
  };
}
function petition() {
  const iso = places.find(([id]) => id === picked)[1],
    supported = votes.has(picked),
    base = 1000000 * ((picked % 20) + 1),
    valid = Math.round(base * (0.04 + (picked % 12) / 100));
  const ok = AidRules.eligible(valid, base),
    accounts = valid + picked * 102 + Number(supported);
  return (
    title(msg.petitions, filter('pick', 'Globe', msg.pickRegion, regionList(picked))) +
    `<div class="split"><section class="panel prose"><h2>${country(iso)} · ${msg.petitionHeading}</h2><p>${msg.petitionText}</p>${note(msg.voluntary)}${button('support', (supported ? ico('Check') : '') + (supported ? msg.withdrawVote : msg.support), 'btn wide ' + (supported ? '' : 'primary'))}</section><section class="panel prose"><h2>${msg.progress}</h2>${line(msg.accounts, fmt(accounts))}${line(msg.citizens, fmt(valid))}${line(msg.base, fmt(base))}${line(msg.share, percent(valid / base))}<p class="accent">${ok ? msg.above : msg.below}</p><small>${msg.separate}</small></section></div>`
  );
}
function account() {
  const iso = (id) => places.find(([n]) => n === id)[1];
  const status = {
    pledged: msg.waiting,
    quoted: msg.priced,
    simulated: msg.simulated,
    released: msg.released,
  };
  return (
    title(msg.records, button('basket', ico('ShoppingBasket') + msg.pledgeDemo, 'btn primary')) +
    note(demoText()) +
    `<div class="split"><section class="panel prose"><h2>${msg.myNeeds}</h2>${reports.map((r, i) => `<div class="entry"><b>${country(r.iso)} · ${medName(r.med)}</b>${line(msg.pendingLevel, msg[r.state])}${line(msg.obstacle, msg['issue' + r.issue])}${line(msg.gap, r.got === '' ? msg.unknown : fmt(r.need - r.got))}<small>${r.id}</small><div class="actions">${button('case:' + i, msg.details + ico('ArrowRight', 15), 'link')}${button('remove:' + i, msg.withdraw, 'link')}</div></div>`).join('')}
    <h3>${msg.ticket}</h3>${deliveryInfo()}<div class="actions">${button('register', ico('Plus') + msg.newNeed)}${button('feedback', ico('MessageCircleMore') + msg.feedbackTab)}</div>
    <h3>${msg.myVotes}</h3>${[...votes].map((id) => button('visit:' + id, country(iso(id)) + ' ' + ico('ChevronRight', 14), 'link')).join(' ') || fmt(0)}</section>
    <section class="panel prose"><h2>${msg.myPledges}</h2>${orders.map((o, i) => `<div class="entry"><b>${o.kind === 'person' ? msg.individual : msg.org} · ${status[o.state]}</b><br><small>${o.day} UTC</small>${o.items.map((it) => line(medName(it.drug), money(it.cents))).join('')}${line(msg.paid, money(o.paid))}${button('order:' + i, msg.orderDetails + ico('ChevronRight', 15), 'link')}</div>`).join('') || `<p>${msg.emptyPledges}</p>`}</section></div>`
  );
}
function basket(chosen) {
  const prev = orders.findIndex((o) => o.day === today() && o.kind === kind);
  const cap = AidRules.caps[kind];
  if (chosen != null) pledgeDraft[chosen] = cap / 100;
  const content =
    prev >= 0
      ? `<p>${msg.already}</p>${button('order:' + prev, msg.todayOrder, 'btn primary wide')}`
      : `<form id="cart">${drugs.map((d, i) => `<div class="cartrow"><label><input type="checkbox" name="pick" value="${i}" ${Object.hasOwn(pledgeDraft, i) ? 'checked' : ''}>${photo(i)}${medName(i)}</label><input type="number" aria-label="${medName(i)} USD" id="amount${i}" min="0.01" max="${cap / 100}" step="0.01" value="${esc(pledgeDraft[i] ?? cap / 100)}" required></div>`).join('')}<div class="cartfoot">${line(msg.maximum, '<span id="total">$0</span>')}<button class="btn primary wide" id="submitPledge">${msg.pledgeSubmit}</button></div></form>`;
  show(
    msg.byMed,
    note(msg.noFunds, 'ShieldCheck') +
      segment(['kind:person', msg.individual], ['kind:org', msg.org], 'kind:' + kind) +
      `<p class="note">${msg.basketInfo.replace('{cap}', () => money(cap))}</p>` +
      content +
      `<div class="end actions">${button('review', msg.majorDonor, 'link')}</div>`,
  );
  if (prev >= 0) return;
  const cart = $('#cart');
  function update() {
    const items = [];
    pledgeDraft = {};
    for (const c of $$('#cart [name="pick"]')) {
      const input = $('#amount' + c.value);
      input.disabled = !c.checked;
      if (c.checked) {
        pledgeDraft[c.value] = input.value;
        items.push({ drug: +c.value, cents: Math.round(input.valueAsNumber * 100) });
      }
    }
    const valid = cart.checkValidity();
    $('#total').textContent = valid ? money(sum(items, 'cents')) : '—';
    $('#submitPledge').disabled = !items.length || !valid;
    return items;
  }
  update();
  cart.oninput = update;
  cart.onsubmit = (e) => {
    e.preventDefault();
    const items = update();
    if (!items.length || !cart.checkValidity()) return;
    try {
      orders.push(AidRules.pledge(kind, items, today(), orders));
      pledgeDraft = {};
      order(orders.length - 1);
    } catch {
      toast(msg.checkCap);
    }
  };
}
function order(i) {
  const o = orders[i],
    quoted = o.state === 'quoted',
    waiting = o.state === 'pledged';
  const amount = sum(o.items, 'cents');
  show(
    msg.pledgeOrder + ' #' + (i + 1),
    sample() +
      `<p>${msg.sequence}</p>` +
      o.items
        .map((d) => line(medName(d.drug), money(d.cents) + (waiting ? '' : ' → ' + money(d.due))))
        .join('') +
      line(msg.pledged, money(amount)) +
      (waiting ? '' : line(msg.uncharged, money(amount - o.due))) +
      line(msg.paid, money(o.paid)) +
      note(waiting ? msg.waitInfo : quoted ? msg.quoteInfo : msg.paidInfo) +
      (waiting
        ? button('quote:' + i, msg.quote, 'btn primary wide')
        : quoted
          ? button('settle:' + i, msg.payNow + ' ' + money(o.due), 'btn primary wide')
          : button('account', msg.records, 'btn primary wide')),
  );
}
function review() {
  const fields = [
    ['pharma', msg.isPharma],
    ['fraud36', msg.hasFraud],
    ['litigation36', msg.hasLitigation],
    ['prohibited', msg.prohibited],
    ['conditional', msg.directs],
    ['complete', msg.checked],
  ];
  show(
    msg.majorDonor,
    note(msg.reviewInfo) +
      `<form id="review">${fields.map(([id, label]) => group(label, `<select name="${id}"><option value="">${msg.unknown}</option><option value="no">${msg.no}</option><option value="yes">${msg.yes}</option></select>`)).join('')}<button class="btn primary wide">${msg.check}</button><p id="decision" role="status"></p></form>`,
  );
  $('#review').onchange = () => ($('#decision').textContent = '');
  $('#review').onsubmit = (e) => {
    e.preventDefault();
    const v = Object.fromEntries(
      [...new FormData(e.target)].map(([k, v]) => [k, v === '' ? null : v === 'yes']),
    );
    const flags = { ...v, affiliated: v.pharma };
    for (const k of ['company', 'representative', 'owners', 'executives', 'funds', 'sanctionsReview'])
      flags[k] = v.complete;
    const result = AidRules.sponsor(flags);
    $('#decision').textContent = {
      hold: msg.hold,
      ineligible: msg.ineligible,
      review: msg.refer,
    }[result];
  };
}
function governance() {
  const blocks = [
    [msg.independentOps, msg.independentOpsText],
    [msg.settlement, msg.settlementText],
    [msg.procurement, msg.procurementText],
    [msg.majorDonor, msg.admissionText],
    [msg.appeals, msg.enforcementText],
    [msg.disputes, msg.disputesText],
  ];
  return (
    title(
      msg.governance,
      button('eligibility', ico('Building2') + msg.majorDonor) +
        button('integrity', ico('Scale') + msg.appeals),
    ) +
    `<div class="split policy">${blocks.map(([a, b], i) => `<section class="panel prose"><h2>${ico(['Landmark', 'Wallet', 'Scale', 'ShieldCheck', 'Gavel', 'MessageCircleMore'][i], 22)}${a}</h2><p>${b}</p></section>`).join('')}</div>`
  );
}
function eligibility() {
  return (
    title(msg.majorDonor, button('review', ico('ClipboardCheck') + msg.demoReview, 'btn primary')) +
    note(msg.eligibilityInfo) +
    `<section class="panel prose">` +
    block(msg.conflict, msg.conflictText) +
    block(msg.lastThree, msg.lastThreeText) +
    block(msg.decision, msg.decisionText) +
    button('governance', ico('ArrowLeft') + msg.governance, 'link') +
    '</section>'
  );
}
function integrity() {
  return (
    title(msg.appeals) +
    note(msg.misconductInfo) +
    `<section class="panel prose">` +
    block(msg.investigation, msg.investigationText) +
    block(msg.sanctions, msg.sanctionsText) +
    block(msg.crime, msg.crimeText) +
    button('governance', ico('ArrowLeft') + msg.governance, 'link') +
    '</section>'
  );
}
const declaration = ['mission1', 'mission2', 'mission3', 'mission4', 'mission5'];
function initiative() {
  return `<article class="reading"><img src="${mark}" width="52" height="52" alt=""><h1>${msg.missionTitle}</h1><p><strong>${msg.principle}</strong></p>${declaration.map((key) => `<p>${msg[key]}</p>`).join('')}${note(msg.noFunds,'ShieldCheck')}<div class="actions">${button('petition', msg.petitions + ico('ArrowRight'), 'btn primary')}${button('governance', msg.governance)}${button('terms',msg.terms,'link')}</div></article>`;
}
function thanks() {
  return (
    title(msg.thanks) +
    `<article class="panel prose">${block(msg.volunteers, msg.volunteersText)}${block(msg.donors, msg.donorsText)}${block(msg.meeting, msg.meetingText)}</article>`
  );
}
function render() {
  const views = {
    overview,
    medicines,
    petition,
    initiative,
    governance,
    eligibility,
    integrity,
    account,
    thanks,
  };
  route = Object.hasOwn(views, location.hash.slice(1)) ? location.hash.slice(1) : 'overview';
  initLocale();
  document.title = name();
  nav();
  $('#main').innerHTML = views[route]();
  $$('[data-width]').forEach((el) => (el.style.width = Number(el.dataset.width) + '%'));
  if (route === 'overview') {
    geo();
    table();
    $('#find').oninput = (e) => {
      page = 0;
      query = e.target.value;
      table();
    };
  }
}
function go(dest) {
  modal.close();
  if (route === dest) {
    render();
    scrollTo(0, 0);
  } else location.hash = dest;
}
window.addEventListener('hashchange', () => {
  modal.close();
  render();
  scrollTo(0, 0);
});
document.addEventListener('change', (e) => {
  switch (e.target.id) {
    case 'month':
      month = +e.target.value;
      break;
    case 'drug':
      drug = +e.target.value;
      break;
    case 'pick':
      picked = +e.target.value;
      break;
    default:
      return;
  }
  page = 0;
  zoom = 1;
  render();
});
modal.addEventListener('click', (e) => {
  if (e.target === modal) {
    const r = modal.getBoundingClientRect();
    if (e.clientX < r.left || e.clientY < r.top || e.clientX > r.right || e.clientY > r.bottom)
      modal.close();
  }
});
modal.addEventListener('close', () => {
  if (!modal.open) modal.replaceChildren();
  if (!modal.open && route === 'account') render();
});
document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-act]');
  if (!b) return;
  const [action, value] = b.dataset.act.split(':'),
    i = Number(value);
  switch (action) {
    case 'close':
      modal.close();
      break;
    case 'menu':
      $('#smallnav').hidden = !$('#smallnav').hidden;
      break;
    case 'language':
      languagePicker();
      break;
    case 'terms':
      show(msg.terms, note(msg.noFunds, 'ShieldCheck') + `<div class="license-text" dir="ltr" lang="en">${esc(rightsText)}</div>`);
      break;
    case 'lang':
      if (!Object.hasOwn(catalogs, value)) return;
      lang = value;
      try {
        localStorage.setItem(langKey, lang);
      } catch {
        /* Preference is session-only. */
      }
      modal.close();
      render();
      break;
    case 'prev':
    case 'next':
      page += action === 'prev' ? -1 : 1;
      table();
      break;
    case 'metric':
      metric = value;
      $$('.mapbox .segment button').forEach((x) => x.setAttribute('aria-pressed', x === b));
      geo();
      break;
    case 'in':
    case 'out':
    case 'reset':
      zoom = action === 'reset' ? 1 : Math.max(1, Math.min(4, zoom + (action === 'in' ? 0.5 : -0.5)));
      applyZoom();
      break;
    case 'method':
      show(
        msg.method,
        note(demoText()) +
          `<p>${msg.methodText}</p><small>${msg.geography}: Natural Earth · World Atlas. ${msg.boundaries}</small>`,
      );
      break;
    case 'focus':
      drug = i;
      zoom = 1;
      page = 0;
      query = '';
      go('overview');
      break;
    case 'place':
      place(i);
      break;
    case 'drug':
      drugDetail(i);
      break;
    case 'register':
      register();
      break;
    case 'example': {
      const form = $('#report');
      form.elements.applicant.value = 'Alex Demo';
      form.elements.documentId.value = 'DEMO-1234';
      form.elements.statement.value = msg.personalHint;
      break;
    }
    case 'case':
      if (reports[i]) register('new', reports[i]);
      break;
    case 'support':
      if (votes.has(picked)) votes.delete(picked);
      else votes.add(picked);
      render();
      break;
    case 'visit':
      picked = i;
      go('petition');
      break;
    case 'remove':
      reports.splice(i, 1);
      render();
      break;
    case 'feedback':
      register('feedback');
      break;
    case 'entry':
      chooseEntry(value);
      break;
    case 'sendfeedback':
      // Native submit validation runs before the form handler.
      break;
    case 'kind':
      if (kind !== value) pledgeDraft = {};
      kind = value;
      basket();
      break;
    case 'basket':
      basket(value === undefined ? null : i);
      break;
    case 'order':
      order(i);
      break;
    case 'quote':
      orders[i] = AidRules.quote(
        orders[i],
        orders[i].items.map((d) => ({
          drug: d.drug,
          verified: true,
          inStock: true,
          providerApproved: true,
          assigned: Math.ceil((d.cents * 4) / 5),
        })),
      );
      order(i);
      break;
    case 'settle':
      orders[i] = AidRules.settle(orders[i], true);
      order(i);
      break;
    case 'review':
      review();
      break;
    default:
      go(action);
  }
});
render();
