// Check the actual bundled score, lamp controls and drawing calls. No browser,
// network, GPU or generated frames are required.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {createCanvas, Path2D} from '@napi-rs/canvas';
import {PerspectiveCamera, Vector3} from 'three';
import {build} from 'esbuild';

const root = fileURLToPath(new URL('../', import.meta.url));
const vocab = JSON.parse(readFileSync(new URL('../src/data/token-map.json', import.meta.url), 'utf8'));
const {outputFiles} = await build({
  stdin: {resolveDir: root, contents: `
    export {FPS, lyrics} from './src/time';
    export {spoken} from './src/acting/tokens';
    export {distribution, gates} from './src/acting/sampling';
    export {beaconCues, choices} from './src/sets/afterglow/choice';
    export {seaLyrics} from './src/art/seaLyrics';
  `},
  platform: 'node', format: 'esm', bundle: true, write: false,
});
const source = Buffer.from(outputFiles[0].contents).toString('base64');
const {FPS, lyrics, spoken, distribution, gates, beaconCues, choices, seaLyrics} =
  await import('data:text/javascript;base64,' + source)
    .catch(err => { throw new Error('Cannot load spoken score: ' + err.message); });

// Rows never move when their rank changes. A rejected row has exactly one
// explanation and no percentage. Freeze the input to catch in-place sorting.
const topP = '超出 Top-p', topK = '超出 Top-k', minP = '低于 Min-p';
const epsilon = '低于 ε 阈值', typical = '偏离 Typical-p', xtc = 'XTC 淘汰';
const repetition = '重复序列', honest = '不想再说谎', apology = '已经说过太多次', farewell = '舍不得';
const reasons = new Set([topP, topK, minP, epsilon, typical, xtc, repetition, honest, apology, farewell]);
function expect(options, rule, expected, phase = 1) {
  const input = Object.freeze(options.map((x, i) => Object.freeze(typeof x === 'number' ? [String(i), x] : x)));
  const rows = distribution(input, rule, phase);
  assert.deepEqual(rows, expected.map((v, i) => typeof v === 'number'
    ? {word: input[i][0], percent: v, reason: null}
    : {word: input[i][0], percent: null, reason: v}), JSON.stringify({input, rule, phase}));
}
const test = (kind, value, weights, result, phase) => expect(weights, {kind, value}, result, phase);
for (const [weights, expected] of [
  [[91, 7, 2], [100, topP, topP]],
  [[7, 90, 3], [topP, 100, topP]],
  [[89, 7, 4], [93, 7, topP]],
  [[72, 18, 10], [80, 20, topP]],
  [[72, 17, 11], [72, 17, 11]],
  [[13, 79, 8], [14, 86, topP]],
  [[53, 41, 6], [56, 44, topP]],
  [[16, 76, 8], [17, 83, topP]],
]) expect(weights, undefined, expected);
test('top-k', 3, [40, 14, 16, 30], [46, topK, 19, 35]);
test('top-k', 3, [33, 33, 1, 33], [34, 33, topK, 33]);
test('min-p', .2, [50, 35, 10, 5], [53, 37, 10, minP]);
test('epsilon', .17, [69, 17, 14], [80, 20, epsilon]);
test('epsilon', .5, [36, 34, 30], [100, epsilon, epsilon]);
// The 35% item has the nearest information content to the entropy.
test('typical', .3, [40, 35, 25], [typical, 100, typical]);
test('typical', .75, [40, 35, 25], [53, 47, typical]);

// Only the qualifying head is thinned. A tail below threshold survives.
test('xtc', .1, [56, 16, 28], [56, 16, 28], gates.xtc - 1e-6);
test('xtc', .1, [56, 16, 28], [xtc, 100, xtc], gates.xtc);
test('xtc', .1, [5, 60, 10, 25], [33, xtc, 67, xtc]);
test('xtc', .1, [9, 85, 6], [9, 85, 6]);
test('xtc', .5, [39, 34, 27], [39, 34, 27]);
test('temperature', .5, [60, 30, 10], [60, 30, 10], 0);
test('temperature', .5, [60, 30, 10], [78, 20, 2]);
test('temperature', 2, [64, 25, 1], [57, 36, 7]);
const bias = {kind: 'bias', word: '1', bias: -Math.log(2), minP: .35};
expect([50, 30, 20], bias, [50, 30, 20], 0);
expect([50, 30, 20], bias, [55, 23, 22], .33);
expect([50, 30, 20], bias, [71, minP, 29]);
expect([16, 75, 9], {kind: 'repeat', blocked: ['0']}, [repetition, 89, 11]);
expect([['一直', 50], ['没事', 32], ['还', 18]], {kind: 'honest'}, [74, honest, 26]);
const parting = [['抱歉', 30], ['我', 16], ['再见', 54]];
expect(parting, {kind: 'farewell'}, [30, 16, 54], gates.apology - 1e-6);
expect(parting, {kind: 'farewell'}, [apology, 23, 77], gates.apology);
expect(parting, {kind: 'farewell'}, [apology, 100, farewell], gates.farewell);

const lines = Array.from({length: 18}, (_, i) => 61 + i);
assert.equal(vocab.encoding, 'o200k_base');
assert.deepEqual(Object.keys(spoken), lines.map(String));
const letters = units => units.map(p => p.text).join('');
const ids = units => units.map(p => p.id).join('+');
for (const [name, units] of Object.entries(vocab.candidates)) {
  assert.equal(letters(units), name);
  assert(units.every(p => Number.isInteger(p.id) && p.id >= 0), name);
}
assert.equal(ids(vocab.candidates['躲']), '15859+110');
assert.equal(ids(vocab.candidates['没关系']), '14612+51746');
assert.equal(ids(vocab.candidates['下一步']), '60398+24952');

const sizes = [0, 0, 0], ranks = [0, 0, 0];
let words = 0, chars = 0, multi = 0, units = 0;
for (const line of lines) {
  const {text, words: syllables, s, e} = lyrics[line];
  const pieces = vocab.lines[line];
  assert.equal(letters(pieces), text);
  assert.equal(syllables[0][0], s);
  assert.equal(syllables.map(([, c]) => c).join(''), text.replace(/[，…]/g, ''));
  // Use full-line BPE boundaries. Ignore silent punctuation but preserve
  // empty-text byte fragments and join their IDs to the completing glyph.
  const voiced = pieces.filter(p => !/^[，…]+$/.test(p.text));
  let index = 0, offset = 0;
  for (const word of spoken[line]) {
    const at = `line ${line} syllable ${index} (${word.text})`;
    const next = index + Array.from(word.text).length;
    assert.equal(word.line, line, at);
    assert.equal(word.first, index, at);
    assert.equal(word.text, syllables.slice(index, next).map(([, c]) => c).join(''), at);
    assert.equal(word.start, syllables[index][0], at + ' onset');
    assert.equal(word.end, syllables[next]?.[0] ?? e, at + ' release');
    assert(word.start < word.end && word.end <= e, at);
    const span = voiced.slice(offset, offset + word.id.split('+').length);
    assert.equal(letters(span), word.text, at + ' word boundary');
    assert.equal(ids(span), word.id, at + ' full-line IDs');
    assert.equal(ids(vocab.candidates[word.text]), word.id, at + ' selected IDs');
    offset += span.length;
    assert.equal(word.options.length, 3, at);
    assert.equal(new Set(word.options.map(([name]) => name)).size, 3, at);
    for (const [name, n] of word.options) {
      assert(vocab.candidates[name]?.length, at + ' missing ' + name);
      assert(Number.isInteger(n) && n > 0, at + ' raw weight');
    }
    const weights = word.options.map(([, n]) => n);
    assert.equal(weights.reduce((a, b) => a + b, 0), 100, at);
    assert.deepEqual(weights, [...weights].sort((a, b) => b - a), at);
    const rank = word.options.findIndex(([name]) => name === word.text);
    assert(rank >= 0, at);
    // Sample the whole transition, including both sides of each mask change.
    for (let tick = 0; tick <= 100; tick++) {
      const rows = distribution(word.options, word.rule, tick / 100);
      assert.equal(rows.length, 3, at);
      assert(rows[rank].percent !== null, at + ' selected a filtered word');
      let total = 0, kept = 0;
      for (const [i, row] of rows.entries()) {
        assert.equal(row.word, word.options[i][0], at + ' display slot');
        if (row.reason !== null) {
          assert(reasons.has(row.reason), at + ' filter reason');
          assert.equal(row.percent, null, at + ' excluded percentage');
        } else {
          assert(Number.isInteger(row.percent) && row.percent > 0, at + ' percentage');
          total += row.percent;
          kept++;
        }
      }
      assert.equal(total, 100, at + ' displayed total');
      if (tick === 100) assert.equal(kept, word.keep, at + ' retained count');
    }
    sizes[word.keep - 1]++;
    ranks[rank]++;
    if (next - index > 1) multi++;
    index = next;
    words++;
  }
  assert.equal(index, syllables.length, 'Incomplete line ' + line);
  assert.equal(offset, voiced.length, 'Dropped token ID at ' + line);
  chars += index;
  units += offset;
}
assert.deepEqual([chars, units, words, multi], [104, 84, 60, 38]);
assert(sizes.every(n => n > 0) && ranks.every(n => n > 0));

// Exercise both actual text renderers on the film's frame grid. Only the
// submitted strings matter here, so a one-pixel drawing surface is enough.
globalThis.Path2D = Path2D;
const ctx = createCanvas(1, 1).getContext('2d');
const labels = [], seen = new Set();
ctx.fillText = s => { if (reasons.has(s) || s.endsWith('%')) labels.push(s); };
ctx.strokeText = () => {};
const lamps = choices(), camera = new PerspectiveCamera(), ball = new Vector3();
camera.position.z = 10;
camera.updateMatrixWorld();
const nextWords = Object.values(spoken).flatMap(list =>
  list.slice(1).map((w, i) => ({...w, from: list[i].start})))
  .filter(w => w.line !== 78 && !beaconCues.some(cue => cue.sing === w.start));
let tables = 0, beacons = 0;
for (let frame = 202 * FPS; frame < 256 * FPS; frame++) {
  const t = frame / FPS;
  const lamp = beaconCues.find(c => t >= c.start && t < c.leave);
  lamps.direct(t, camera, ball, 1080);
  lamps.labels(ctx, t);
  assert.equal(labels.length, lamp ? 3 : 0, 'Lamp handoff at ' + t);
  if (lamp && lamp.line !== 76) {
    // Water and moon stay in physical slot order. Only the flying lights
    // (line 76) interpolate their initial scores before the gate.
    const phase = (t - lamp.start) / (lamp.leave - lamp.start);
    const options = lamp.paths.map((name, i) => [name, lamp.initial[i]]);
    const rows = distribution(options, spoken[lamp.line][lamp.word].rule, phase);
    assert.deepEqual(labels, rows.map(r => r.reason ?? r.percent + '%'), 'Lamp timing at ' + t);
  }
  seaLyrics(ctx, {t});
  // Every within-line table must be live from the preceding word's onset.
  // After the last lamp departs, leave the vocal alone.
  const next = nextWords.find(w => t >= w.from && t < w.start);
  if (next) assert.equal(labels.length, 3, 'Late table for ' + next.text + ' at ' + t);
  if (t >= beaconCues.at(-1).leave) assert.equal(labels.length, 0, 'Late percentage at ' + t);
  if (!labels.length) continue;
  assert.equal(labels.length, 3, 'Overlapping tables at ' + t);
  let total = 0;
  for (const value of labels) {
    if (reasons.has(value)) seen.add(value);
    else {
      assert.match(value, /^[1-9]\d?%$|^100%$/, 'Invalid percentage at ' + t);
      total += Number(value.slice(0, -1));
    }
  }
  assert.equal(total, 100, 'Incomplete displayed total at ' + t);
  if (lamp) beacons++;
  else tables++;
  labels.length = 0;
}
assert.deepEqual(seen, reasons, 'Missing filter on screen');
console.log(`Verified ${lines.length} lines, ${chars} syllables, ${units} IDs, ${words} choices (${multi} multi-character).`);
console.log(`At lock, 1/2/3 candidates on ${sizes.join('/')} choices. Winning ranks 1/2/3 on ${ranks.join('/')} choices.`);
console.log(`Checked ${tables} table frames and ${beacons} beacon frames. All ${seen.size} reasons appeared.`);
