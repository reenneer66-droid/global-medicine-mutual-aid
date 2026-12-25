'use strict';
// ISO numeric map ID, ISO alpha-2, illustrative weight. No health statistics are imported.
const places = [
  [32, 'AR', 18],
  [36, 'AU', 14],
  [40, 'AT', 5],
  [50, 'BD', 31],
  [56, 'BE', 3],
  [68, 'BO', 6],
  [76, 'BR', 68],
  [104, 'MM', 14],
  [116, 'KH', 6],
  [120, 'CM', 10],
  [124, 'CA', 24],
  [144, 'LK', 7],
  [152, 'CL', 10],
  [156, 'CN', 48],
  [170, 'CO', 25],
  [180, 'CD', 28],
  [204, 'BJ', 4],
  [218, 'EC', 9],
  [231, 'ET', 39],
  [250, 'FR', 19],
  [276, 'DE', 16],
  [288, 'GH', 14],
  [320, 'GT', 7],
  [324, 'GN', 6],
  [332, 'HT', 5],
  [340, 'HN', 8],
  [356, 'IN', 87],
  [360, 'ID', 41],
  [364, 'IR', 16],
  [368, 'IQ', 10],
  [380, 'IT', 15],
  [392, 'JP', 12],
  [398, 'KZ', 10],
  [404, 'KE', 30],
  [410, 'KR', 9],
  [450, 'MG', 6],
  [454, 'MW', 7],
  [458, 'MY', 10],
  [466, 'ML', 9],
  [484, 'MX', 34],
  [496, 'MN', 6],
  [504, 'MA', 16],
  [508, 'MZ', 11],
  [524, 'NP', 15],
  [528, 'NL', 5],
  [554, 'NZ', 5],
  [562, 'NE', 6],
  [566, 'NG', 51],
  [578, 'NO', 4],
  [586, 'PK', 43],
  [600, 'PY', 7],
  [604, 'PE', 21],
  [608, 'PH', 23],
  [616, 'PL', 13],
  [620, 'PT', 5],
  [642, 'RO', 7],
  [643, 'RU', 18],
  [646, 'RW', 6],
  [682, 'SA', 11],
  [686, 'SN', 9],
  [704, 'VN', 19],
  [710, 'ZA', 34],
  [724, 'ES', 13],
  [729, 'SD', 15],
  [752, 'SE', 6],
  [756, 'CH', 3],
  [764, 'TH', 21],
  [788, 'TN', 5],
  [792, 'TR', 20],
  [800, 'UG', 11],
  [804, 'UA', 17],
  [818, 'EG', 24],
  [826, 'GB', 12],
  [834, 'TZ', 25],
  [840, 'US', 45],
  [854, 'BF', 9],
  [858, 'UY', 4],
  [860, 'UZ', 9],
  [894, 'ZM', 7],
  [12, 'DZ', 12],
  [24, 'AO', 13],
  [72, 'BW', 4],
  [64, 'BT', 2],
  [384, 'CI', 12],
  [862, 'VE', 14],
  [242, 'FJ', 2],
];
const drugs = [
  ['胰岛素', 'Insulin', 'pen', 25, '糖尿病', 'Diabetes'],
  ['二甲双胍', 'Metformin', 'bottle', 19, '糖尿病', 'Diabetes'],
  ['阿莫西林', 'Amoxicillin', 'capsules', 16, '感染性疾病', 'Infectious disease'],
  ['沙丁胺醇', 'Salbutamol', 'inhaler', 13, '呼吸系统疾病', 'Respiratory disease'],
  ['氨氯地平', 'Amlodipine', 'blister', 10, '高血压', 'Hypertension'],
  ['左甲状腺素', 'Levothyroxine', 'vial', 8, '甲状腺疾病', 'Thyroid disorder'],
  ['氯沙坦', 'Losartan', 'foil', 5, '高血压', 'Hypertension'],
  ['奥美拉唑', 'Omeprazole', 'orange', 4, '消化系统疾病', 'Digestive condition'],
];
const sum = (rows, k) => rows.reduce((n, row) => n + row[k], 0);
const snapshots = new Map();
// Demonstration assumption: each fictional person occurs in exactly one row per month.
function data(month, drug = -1) {
  const key = month + ':' + drug;
  if (snapshots.has(key)) return snapshots.get(key);
  const rows = places.map(([id, iso, weight]) => {
    const meds = drugs
      .map((d, k) => {
        const phase = id * 19 + k * 5 + month * 3;
        const n = Math.round(
          weight *
            d[3] *
            6.5 *
            (1 + month * 0.03) *
            (0.88 + 0.18 * Math.cos(phase * 0.72) + 0.08 * Math.sin(phase * 1.2)),
        );
        const missing = Math.round(
          n * (0.24 + 0.12 * Math.cos(phase * 0.24) + 0.05 * Math.sin(id + month)),
        );
        return { k, n, missing, met: n - missing };
      })
      .filter((d) => drug < 0 || drug === d.k);
    return { id, iso, meds, n: sum(meds, 'n'), missing: sum(meds, 'missing'), met: sum(meds, 'met') };
  });
  const meds = drugs.map((_, k) => {
    const entries = rows.flatMap((r) => r.meds.filter((m) => m.k === k));
    return { k, n: sum(entries, 'n'), missing: sum(entries, 'missing'), met: sum(entries, 'met') };
  });
  const stats = {
    rows,
    meds,
    n: sum(rows, 'n'),
    met: sum(rows, 'met'),
    missing: sum(rows, 'missing'),
    coverage: (100 * sum(rows, 'met')) / sum(rows, 'n'),
  };
  snapshots.set(key, stats);
  return stats;
}
