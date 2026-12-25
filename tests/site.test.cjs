const assert = require('node:assert/strict'),
  test = require('node:test'),
  fs = require('node:fs'),
  path = require('node:path'),
  vm = require('node:vm');
const read = (file) =>
  fs.readFileSync(path.join(__dirname, '..', file), 'utf8').replaceAll('\r\n', '\n');
test('offline copies retain the noncommercial terms, third-party credits and localized notices', () => {
  const html = read('index.html');
  for (const file of ['LICENSE', 'NOTICES.md', 'assets/lucide-LICENSE.txt']) {
    assert(html.includes(JSON.stringify(read(file)).slice(1,-1)));
  }
  for (const file of fs.readdirSync(path.join(__dirname,'../locales'))) {
    const locale=JSON.parse(read('locales/'+file));
    for (const key of ['terms','noFunds','principle']) assert(locale[key] && html.includes(locale[key]));
  }
});
test('one CN reporting and map unit, including all the island coordinates', () => {
  const ctx = vm.createContext({});
  for (const file of ['assets/world.js', 'data.js']) vm.runInContext(read(file), ctx);
  assert.equal(
    vm.runInContext(
      `places.filter(([id,iso])=>[156,158,344,446].includes(id)||['CN','TW','HK','MO'].includes(iso)).map(r=>r[1]).join()`,
      ctx,
    ),
    'CN',
  );
  assert.equal(
    vm.runInContext('atlas.paths.filter(([k])=>[156,158,344,446].includes(k)).map(r=>r[0]).join()', ctx),
    '156',
  );
  assert.equal(
    vm.runInContext('atlas.paths.find(([k])=>k===156)[1].includes("M832.8,175.5")', ctx),
    true,
  );
  for (let month = 1; month <= 12; month++)
    assert(vm.runInContext(`data(${month}).rows.filter(r=>r.id===156).length===1`, ctx));
});
test('the two inline digest pins match exactly and the hosting policy also blocks framing', () => {
  const html = read('index.html'),
    headers = read('_headers');
  for (const tag of ['style', 'script']) {
    const body = html.split(`<${tag}>`)[1].split(`</${tag}>`)[0];
    const pin =
      tag +
      "-src 'sha384-" +
      require('node:crypto').createHash('sha384').update(body).digest('base64') +
      "'";
    assert(html.includes(pin) && headers.includes(pin));
  }
  assert(!headers.includes('unsafe-'));
  assert(headers.includes("frame-ancestors 'none'"));
  assert(headers.includes("connect-src 'none'"));
  assert(headers.includes("form-action 'none'"));
});
