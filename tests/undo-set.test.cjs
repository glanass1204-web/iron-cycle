const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const source = fs.readFileSync(path.join(__dirname, '../index.html'), 'utf8');
const start = source.indexOf('  function setExerciseState(ref)');
const end = source.indexOf('  function closeSheet()', start);
assert.ok(start >= 0 && end > start, 'Cannot find set-completion handlers');
const ctx = '1|0|0|a';
const ref0 = ctx + '|0', ref1 = ctx + '|1';

function fixture(type, parts, initial, checked, reps = {}) {
  const box = { checked, events: [], dispatchEvent(e) { this.events.push([e.type, e.bubbles, this.checked]); } };
  const writes = {};
  const f = {
    setsDone: { ...initial }, setReps: structuredClone(reps),
    findEx: () => ({ e: { t: type, s: 'test plan' } }),
    parseSets: () => parts,
    document: { getElementById(id) { assert.equal(id, 'c1-0-0'); return box; } },
    Event: function (type, options) { this.type = type; this.bubbles = options.bubbles; },
    store: { set(key, value) { writes[key] = structuredClone(value); } }
  };
  vm.runInNewContext(source.slice(start, end), f);
  return { ...f, box, writes };
}

// Barbell: ticking the last set marks the exercise; undo clears the tick and persists 2/3.
const bench = fixture('b', [[55, 15, 3]], { [ref0]: 3 }, false, { [ref0]: [15, 16, 17] });
bench.autoCheck(ref0);
assert.deepEqual(bench.box.events, [['change', true, true]]);
bench.undoSet(ref0);
assert.deepEqual(bench.box.events.at(-1), ['change', true, false]);
assert.equal(bench.writes.sets2[ref0], 2);
assert.deepEqual(bench.writes.setreps[ref0], [15, 16]);
bench.setsDone[ref0] = 3;
bench.autoCheck(ref0);
assert.equal(bench.box.checked, true);

// Multi-line exercise: undoing a set on the second line leaves the first unchanged.
const multi = fixture('b', [[55, 15, 3], [60, 10, 2]], { [ref0]: 3, [ref1]: 2 }, true);
multi.undoSet(ref1);
assert.deepEqual(multi.writes.sets2, { [ref0]: 3, [ref1]: 1 });
assert.equal(multi.box.checked, false);

// An independently checked exercise with missing sets doesn't lose its manual mark.
const manual = fixture('k', [[12, 3]], { [ref0]: 2 }, true);
manual.undoSet(ref0);
assert.equal(manual.box.checked, true);
assert.equal(manual.box.events.length, 0);

// Non-barbell plans store the set count in a different column.
const assistance = fixture('k', [[12, 3]], { [ref0]: 3 }, true);
assistance.undoSet(ref0);
assert.equal(assistance.box.checked, false);

// No-op undo with nothing recorded.
const empty = fixture('k', [[12, 3]], {}, false);
empty.undoSet(ref0);
assert.deepEqual(empty.writes, {});
console.log('PASS: completion, undo/re-do, persistence, split sets and manual marks');
