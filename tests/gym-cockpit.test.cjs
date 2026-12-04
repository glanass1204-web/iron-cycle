const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const source = fs.readFileSync(path.join(__dirname, '../index.html'), 'utf8');
const start = source.indexOf('  function gymSetCursor(');
const end = source.indexOf('  function renderGym()', start);
assert.ok(start >= 0 && end > start);

const st = {
  ctx: 'current', e: { n: 'Жим' },
  warm: [{ ref: 'warm1', kg: 20, reps: 12 }, { ref: 'warm2', kg: 40, reps: 6 }],
  sets: [{ ref: 'set1', kg: 60, reps: '15–20', total: 3 }, { ref: 'set2', kg: 70, reps: 8, total: 2 }]
};
const env = {
  hist: [{ n: 'Жим', kg: 55, reps: 12, date: '2026-11-22' }, { n: 'Тяга', kg: 80, reps: 15, date: '2026-12-03' }],
  results: {
    current: { kg: 60, reps: 16, date: '2026-12-02' },
    misnamed: { kg: 80, reps: 15, date: '2026-12-03' },
    today: { kg: 70, reps: 9, date: '2026-12-04' },
    future: { kg: 80, reps: 8, date: '2026-12-05' }
  },
  findEx: k => ({ e: { n: k === 'misnamed' ? 'Тяга' : 'Жим' } }),
  fmtN: x => ('' + x).replace('.', ','),
  esc: x => x.replaceAll('<', '&lt;'),
  dayISO: () => '2026-12-04'
};
vm.runInNewContext(source.slice(start, end), env);
assert.equal(env.gymSetCursor(st, {}, {}).set.ref, 'warm1');
assert.equal(env.gymSetCursor(st, { warm1: true }, {}).set.ref, 'warm2');
assert.equal(env.gymSetCursor(st, {}, { set1: 1 }).set.ref, 'set1');
assert.equal(env.gymSetCursor(st, {}, { set1: 3 }).set.ref, 'set2');
assert.equal(env.gymSetCursor(st, {}, { set1: 3, set2: 2 }), null);
assert.equal(env.gymPrevious(st, '2026-12-04').reps, 16);
assert.match(env.gymPreviousHtml(st), /Прошлый раз:.*60 кг.*16 повт/);
delete env.results.current;
assert.equal(env.gymPrevious(st, '2026-12-04').kg, 55);
assert.equal(env.gymPrevious({ ctx: 'x', e: { n: 'Другое' } }, '2026-12-04'), null);
assert.match(env.gymRestPreview(st, env.gymSetCursor(st, {}, { set1: 3 })), /Дальше:.*Жим.*70 кг.*8 повт/);
assert.match(env.gymRestPreview(st, { set: { reps: 8, kg: null } }), /Вес на выбор/);
assert.doesNotMatch(env.gymValueHtml(0, 10), /0 кг/);
assert.match(env.gymFooter(env.gymRestHtml(''), 'action'), /role="timer".*gym-actions.*action/);
console.log('PASS: warm-up and set progression, previous actual records and rest preview');
