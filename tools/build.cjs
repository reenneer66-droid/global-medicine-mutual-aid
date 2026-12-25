// Build without a network or package manager. Only the HTML and its response headers are deployable.
const fs = require('node:fs'),
  path = require('node:path'),
  { createHash } = require('node:crypto');
const root = path.resolve(__dirname, '..'),
  read = (file) => fs.readFileSync(path.join(root, file), 'utf8').replaceAll('\r\n', '\n');
const check = process.argv.includes('--check');
const fingerprint = (s) => `'sha384-${createHash('sha384').update(s).digest('base64')}'`;
const dict = {};
const locales = fs
  .readdirSync(path.join(root, 'locales'))
  .filter((x) => x.endsWith('.json'))
  .map((x) => x.slice(0, -5))
  .sort();
const keys = Object.keys(JSON.parse(read('locales/en.json')));
for (const code of ['en', ...locales.filter((x) => x !== 'en')]) {
  if (!/^[a-z]{2}(-[A-Z]{2}|-[A-Z][a-z]{3})?$/.test(code)) throw Error('locale');
  const data = JSON.parse(read('locales/' + code + '.json'));
  if (Object.keys(data).length !== keys.length) throw Error(code + ' key count');
  for (const key of keys) {
    const value = data[key];
    if (typeof value !== 'string' || !value.trim() || /[<>"\u0000-\u001f\u202a-\u202e]/u.test(value))
      throw Error(code + ': unsafe/invalid text ' + key);
    if (code !== 'en' && String(value.match(/\{\w+\}/g)) !== String(dict.en[key].match(/\{\w+\}/g)))
      throw Error(code + ': placeholder ' + key);
  }
  dict[code] = data;
}
const inline = (n, mime) =>
  'data:' + mime + ';base64,' + fs.readFileSync(path.join(root, 'assets', n)).toString('base64');
const images = {};
for (const n of fs.readdirSync(path.join(root, 'assets')).filter((f) => f.endsWith('.png')))
  images[n.slice(0, -4)] = inline(n, 'image/png');
const logo = inline('mark.svg', 'image/svg+xml');
// Keep both the project's terms and third-party attribution with standalone offline copies.
const rights = ['LICENSE', 'NOTICES.md', 'assets/lucide-LICENSE.txt'].map(read).join('\n\n');
const code =
  `'use strict';\nconst rightsText=${JSON.stringify(rights)};\nconst catalogs=${JSON.stringify(dict)}, illustrations=${JSON.stringify(images)}, mark=${JSON.stringify(logo)};\n` +
  ['assets/icons.js', 'assets/world.js', 'rules.js', 'data.js', 'intake.js', 'app.js']
    .map(read)
    .join('\n;\n');
const style = read('style.css');
if (/<\/script/i.test(code) || /<\/style/i.test(style)) throw Error('invalid closing tag');
const csp = `default-src 'none'; script-src ${fingerprint(code)}; script-src-attr 'none'; style-src ${fingerprint(style)}; style-src-attr 'none'; img-src data:; connect-src 'none'; object-src 'none'; base-uri 'none'; form-action 'none'; frame-src 'none'; worker-src 'none'`;
const html = `<!doctype html>
<html lang="en" dir="ltr"><head>
<meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="${csp}">
<meta name="referrer" content="no-referrer"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Global Medicine Mutual Aid</title><link rel="icon" href="${logo}"><style>${style}</style></head>
<body><header id="top"></header><main id="main"></main><footer id="foot"></footer>
<dialog id="dialog" aria-labelledby="dialog-title"></dialog><div id="notice" role="status" aria-live="polite"></div>
<noscript>Global Medicine Mutual Aid · This offline demo requires JavaScript.</noscript>
<script>${code}</script></body></html>
`;
const headers = `/*
  Content-Security-Policy: ${csp}; frame-ancestors 'none'
  X-Content-Type-Options: nosniff
  X-Frame-Options: DENY
  Referrer-Policy: no-referrer
  Permissions-Policy: camera=(), microphone=(), geolocation=(), payment=(), usb=(), display-capture=()
  Cross-Origin-Opener-Policy: same-origin
  Cross-Origin-Resource-Policy: same-origin
  Strict-Transport-Security: max-age=31536000
  Cache-Control: no-cache, no-transform
`;
function output(name, value) {
  if (check) {
    if (value !== read(name)) throw Error('Stale or changed: ' + name);
  } else fs.writeFileSync(path.join(root, name), value);
}
output('index.html', html);
output('_headers', headers);
console.log(
  check ? 'Verified' : 'Built',
  locales.length,
  'languages,',
  keys.length,
  'messages each. HTML SHA256:',
  createHash('sha256').update(html).digest('hex'),
);
