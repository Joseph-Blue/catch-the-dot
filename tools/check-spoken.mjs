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
expect([['一直', 50], ['没', 32], ['还', 18]], {kind: 'honest'}, [74, honest, 26]);
const parting = [['抱', 30], ['我', 16], ['再', 54]];
expect(parting, {kind: 'farewell'}, [30, 16, 54], gates.apology - 1e-6);
expect(parting, {kind: 'farewell'}, [apology, 23, 77], gates.apology);
expect(parting, {kind: 'farewell'}, [apology, 100, farewell], gates.farewell);

const lines = Array.from({length: 18}, (_, i) => 61 + i);
assert.equal(vocab.encoding, 'o200k_base');
assert.deepEqual(Object.keys(spoken), lines.map(String));
const letters = units => units.map(p => p.text).join('');
const ids = units => units.map(p => p.id);
const bytes = p => Buffer.from(p.bytes ?? p.text);
const dictionary = new Map();
for (const [name, parts] of Object.entries(vocab.candidates)) {
  assert.equal(letters(parts), name);
  assert.deepEqual(Buffer.concat(parts.map(bytes)), Buffer.from(name), name);
  for (const p of parts) {
    assert(Number.isInteger(p.id) && p.id >= 0, name);
    if (dictionary.has(p.id)) assert.deepEqual(dictionary.get(p.id), bytes(p), name);
    dictionary.set(p.id, bytes(p));
  }
}
assert.deepEqual(ids(vocab.candidates['也许']), [12513, 37225]);
assert.deepEqual(ids(vocab.candidates['高兴']), [5319, 30853]);
assert.deepEqual(ids(vocab.candidates['不用']), [162157]);
assert.deepEqual(ids(vocab.candidates['躲']), [15859, 110]);
assert.deepEqual(ids(vocab.candidates['没关系']), [14612, 51746]);
assert.deepEqual(ids(vocab.candidates['下一步']), [60398, 24952]);

const sizes = [0, 0, 0], ranks = [0, 0, 0], stream = [];
let words = 0, chars = 0, multi = 0;
for (const line of lines) {
  const {text, words: syllables, s, e} = lyrics[line];
  const pieces = vocab.lines[line];
  assert.equal(letters(pieces), text);
  assert.equal(syllables[0][0], s);
  assert.equal(syllables.map(([, c]) => c).join(''), text.replace(/[，…]/g, ''));
  const voiced = pieces.filter(p => !/^[，…]+$/.test(p.text));
  let offset = 0, index = 0;
  for (const group of spoken[line]) {
    const at = 'Line ' + line + ' / ' + group.text;
    const next = index + group.text.length;
    assert.equal(group.line, line, at);
    assert.equal(group.first, index, at);
    assert.equal(group.start, syllables[index][0], at);
    assert.equal(group.end, syllables[next]?.[0] ?? e, at);
    assert.equal(group.text, syllables.slice(index, next).map(([, c]) => c).join(''), at);
    assert.deepEqual(ids(group.steps), ids(vocab.candidates[group.text]), at);
    let pending = Buffer.alloc(0);
    for (const step of group.steps) {
      const token = voiced[offset++];
      assert.equal(step.id, token.id, at);
      assert.equal(step.text, token.text, at);
      assert.equal(step.first, index, at);
      const onset = syllables[index][0];
      assert.equal(step.at, token.text ? onset : (syllables[index-1][0]+onset)/2, at);
      assert(step.at >= group.start && step.at < group.end, at);
      const previous = stream.at(-1);
      const frame = Math.ceil(step.at * FPS);
      if (previous) assert(previous.frame < frame, at + ' commit collision');
      // A sung pickup after a long rest starts with its own short cue.
      const pickup = !previous || (index === 0 && step.at - lyrics[previous.line].e > .64);
      const from = pickup ? step.at - (line === 61 ? .16 : line === 69 ? .27 : .34) : previous.step.at;
      stream.push({line, step, frame, from});
      const {options, rule, ids: offered} = step;
      assert.equal(options.length, 3, at);
      assert.equal(offered.length, 3, at);
      assert.equal(new Set(offered).size, 3, at + ' duplicate next ID');
      assert.equal(new Set(options.map(([label]) => label)).size, 3, at);
      const rank = offered.indexOf(step.id);
      assert(rank >= 0, at);
      for (const [j, [name]] of options.entries()) {
        const part = dictionary.get(offered[j]);
        assert(part, at + ' absent vocabulary ID ' + offered[j]);
        const decoder = new TextDecoder('utf-8', {fatal: true});
        const decoded = decoder.decode(Buffer.concat([pending, part]), {stream: true});
        if (decoded) {
          assert.equal(decoder.decode(), '', at);
          assert.equal(decoded, name, at + ' candidate spans multiple tokens');
        } else {
          assert.equal(name, part.toString('hex').toUpperCase().match(/../g).join(' '), at);
        }
      }
      pending = token.text ? Buffer.alloc(0) : Buffer.concat([pending, bytes(token)]);
      const weights = options.map(([, n]) => n);
      assert(weights.every(n => Number.isInteger(n) && n > 0), at);
      assert.equal(weights.reduce((a, b) => a+b), 100, at);
      assert.deepEqual(weights, [...weights].sort((a,b) => b-a), at);
      for (let tick = 0; tick <= 100; tick++) {
        const rows = distribution(options, rule, tick/100);
        assert.equal(rows.length, 3, at);
        assert(rows[rank].percent !== null, at + ' selected a filtered ID');
        let total = 0, kept = 0;
        for (const [j, row] of rows.entries()) {
          assert.equal(row.word, options[j][0], at + ' display slot');
          if (row.reason !== null) {
            assert(reasons.has(row.reason), at + ' filter reason');
            assert.equal(row.percent, null, at + ' excluded percentage');
          } else {
            assert(Number.isInteger(row.percent) && row.percent > 0, at);
            total += row.percent;
            kept++;
          }
        }
        assert.equal(total, 100, at + ' displayed total');
        if (tick === 100) assert.equal(kept, step.keep, at);
      }
      sizes[step.keep - 1]++;
      ranks[rank]++;
      index += token.text.length;
    }
    assert.equal(pending.length, 0, at + ' unfinished UTF-8 sequence');
    assert.equal(index, next, at);
    if (group.text.length > 1) multi++;
    words++;
  }
  assert.equal(index, syllables.length, 'Incomplete line ' + line);
  assert.equal(offset, voiced.length, 'Dropped token ID at ' + line);
  chars += index;
}
assert.deepEqual([chars, stream.length, words, multi], [104, 84, 60, 38]);
assert(sizes.every(n => n > 0) && ranks.every(n => n > 0));
assert.deepEqual(spoken[64][0].steps.map(s => s.options.map(r => r[0])),
  [['想','说','问'],['得','了','过']]);
assert.notDeepEqual(spoken[65][0].steps[1].options, spoken[65][1].steps[1].options);

// Capture the actual drawing calls, including the strokes under the letters.
// A future word or ID in a muted colour would still show up here.
globalThis.Path2D = Path2D;
const ctx = createCanvas(1, 1).getContext('2d');
const ink = [], strokes = [], numbers = [], labels = [], candidates = [], lampNumbers = [];
const seen = new Set(), shown = new Set();
// A token owns one U-shaped underline. Ignore the unrelated paths for
// candidate meters, forked threads and the traveling dot.
const rails = [], path = [], glyphs = [], tags = [];
for (const method of ['beginPath', 'moveTo', 'lineTo', 'stroke']) {
  const original = ctx[method].bind(ctx);
  ctx[method] = (...args) => {
    if (method === 'beginPath') path.length = 0;
    else if (method === 'moveTo' || method === 'lineTo') path.push(args);
    else if (!args.length && path.length === 4) {
      const [[x,y],[a,b],[c,d],[u,v]] = path;
      if (a === x && c === u && y === v && b === d && b > y && u > x) {
        const m = ctx.getTransform();
        rails.push([m.a*x + m.e, m.a*u + m.e]);
      }
    }
    return original(...args);
  };
}
// These are literal canvas labels on the first frame of each commit.
// A single ID can cover two characters. A byte prefix can commit silently.
const note = (line, i) => lyrics[line].words[i][0];
const examples = new Map([
  [note(63,0), '也', ['[12513]']],
  [note(63,1), '也许', ['[12513]', '[37225]']],
  [note(66,0), '不用', ['[162157]']],
  [note(66,6), '不用特意回复消息', ['[162157]', '[8176]', '[11987]', '[78272]', '[46477]']],
  [note(68,4), '我也替你高', ['[7522]', '[12513]', '[97113]', '[12370]', '[5319]']],
  [note(68,5), '我也替你高兴', ['[7522]', '[12513]', '[97113]', '[12370]', '[5319]', '[30853]']],
  [(note(75,0) + note(75,1))/2, '不', ['[3428]', '[15859]']],
  [note(75,1), '不躲', ['[3428]', '[15859]', '[110]']],
].map(([t, text, ids]) => [Math.ceil(t*FPS), {text, ids}]));
const size = () => Number(ctx.font.match(/([0-9.]+)px/)?.[1]);
ctx.fillText = (s, x, y, maxWidth) => {
  if (reasons.has(s) || s.endsWith('%')) labels.push(s);
  else if (size() > 60) {
    ink.push(s);
    const m = ctx.getTransform();
    glyphs.push(m.a*x + m.c*y + m.e);
  } else if (size() <= 25) {
    assert.equal(ctx.textAlign, 'center', 'Token label alignment for ' + s);
    numbers.push(s);
    const m = ctx.getTransform();
    tags.push({mid: m.a*x + m.c*y + m.e, width: m.a*maxWidth});
  } else if (size() === 26 && /\d/.test(s)) lampNumbers.push(s);
  else if (size() === 41 || size() === 32) candidates.push(s);
};
ctx.strokeText = s => {if (size() > 60) strokes.push(s)};
const lamps = choices(), camera = new PerspectiveCamera(), ball = new Vector3();
camera.position.z = 10;
camera.updateMatrixWorld();
const value = r => r.reason ?? r.percent + '%';
const first = Math.ceil((lyrics[61].s-.16)*FPS), end = Math.ceil(255.086*FPS);
let tables = 0, beacons = 0, waitingFrames = 0;
for (let frame = first; frame < end; frame++) {
  const t = frame / FPS;
  const lamp = beaconCues.find(c => t >= c.start && t < c.leave);
  labels.length = lampNumbers.length = 0;
  lamps.direct(t, camera, ball, 1080);
  lamps.labels(ctx, t);
  assert.equal(labels.length, lamp ? 3 : 0, 'Lamp handoff at ' + t);
  for (const id of lampNumbers) {
    assert.match(id, /^\[\d+\]$/, 'Malformed beacon ID at ' + t);
    const cue = beaconCues.find(c => t >= c.start && t < c.out);
    assert(cue.ids.includes(id.slice(1, -1)), 'Unknown beacon ID at ' + t);
  }
  if (lamp && frame === Math.ceil(lamp.start*FPS))
    assert.deepEqual(lampNumbers, lamp.ids.map(id => '['+id+']'), 'Missing beacon IDs at ' + t);
  if (lamp?.line === 76) {
    assert.deepEqual(labels, ['57%', '43%', topP], 'Unstable sky selection at ' + t);
    assert.deepEqual(ink, ['想','等','陪'], 'Missing sky selection at ' + t);
    waitingFrames++;
  }
  if (lamp && lamp.line !== 76) {
    const phase = (t - lamp.start) / (lamp.leave - lamp.start);
    const options = lamp.paths.map((name, i) => [name, lamp.initial[i]]);
    const rows = distribution(options, lamp.rule, phase);
    assert.deepEqual(labels, rows.map(value), 'Lamp timing at ' + t);
    assert.deepEqual(ink, rows.map((r,i) => r.reason ? lamp.words[i] : r.word), 'Lamp preview at ' + t);
  }
  if (t >= beaconCues[0].leave && t < beaconCues[0].sing)
    assert(ink.includes('没') && !ink.includes('没关系'), 'Uncommitted delivery at ' + t);
  ink.length = strokes.length = numbers.length = candidates.length = rails.length = 0;
  glyphs.length = tags.length = 0;
  seaLyrics(ctx, {t});
  const line = lines.findLast(i => lyrics[i].s <= t);
  const current = spoken[line] ?? [];
  const committed = current.flatMap(g => g.steps.filter(s => s.at <= t));
  const text = letters(committed);
  const onset = stream.find(x => x.frame === frame);
  if (onset || ink.length || strokes.length) {
    assert.equal(ink.join(''), text, 'Early or missing lyric at ' + t);
    assert.equal(strokes.join(''), text, 'Early or missing outline at ' + t);
  }
  if (line === 78) assert.equal(numbers.length, 0, 'Late ID at ' + t);
  else if (onset || numbers.length || (ink.length && t <= current.at(-1).steps.at(-1).at))
    assert.deepEqual(numbers, committed.map(s => '[' + s.id + ']'),
      'Merged, missing or future token ID at ' + t);
  assert.equal(rails.length, numbers.length, 'Expected one underline per token at ' + t);
  for (const [j, [left, right]] of rails.entries()) {
    const {mid, width} = tags[j], prev = tags[j - 1], step = committed[j];
    assert(Math.abs(mid - (left + right)/2) < .01, 'Off-centre token ID at ' + t);
    assert(width >= 8*numbers[j].length, 'Cramped token ID at ' + t);
    if (prev) {
      assert(rails[j - 1][1] < left, 'Overlapping token underlines at ' + t);
      assert(prev.mid + prev.width/2 < mid - width/2, 'Overlapping token IDs at ' + t);
    }
    // Only a committed UTF-8 suffix can place the shared glyph. It falls
    // between its two slots. An ordinary rail spans all its own glyphs.
    if (!step.text) continue;
    const x = glyphs[step.first];
    if (j && !committed[j - 1].text)
      assert(Math.abs(x - (prev.mid + mid)/2) < .01, 'Misaligned byte pair at ' + t);
    else
      assert(left < x && right > glyphs[step.first + step.text.length - 1], 'Short underline at ' + t);
  }
  if (examples.has(frame)) {
    assert.deepEqual({text: ink.join(''), ids: numbers}, examples.get(frame), 'Token drawing at ' + t);
    examples.delete(frame);
  }
  ink.length = 0;
  const next = stream.find(x => x.step.at > t);
  const handoff = next && beaconCues.find(c => c.sing === next.step.at);
  if (next && next.line !== 78 && t >= next.from && !handoff)
    assert.equal(labels.length, 3, 'Late table for ' + next.step.id + ' at ' + t);
  if (t >= beaconCues.at(-1).leave) assert.equal(labels.length, 0, 'Late percentage at ' + t);
  if (!labels.length) continue;
  assert.equal(labels.length, 3, 'Overlapping tables at ' + t);
  if (!lamp) {
    assert(next && !handoff, 'Unexpected table at ' + t);
    const {step, from} = next;
    const phase = (t-from)/(step.at-from);
    const rows = distribution(step.options, step.rule, phase).reverse();
    assert.deepEqual(labels, rows.map(value), 'Wrong conditional probability at ' + t);
    assert.deepEqual(candidates, rows.map(r => r.reason === honest ? '没事' : r.word),
      'Wrong next token at ' + t);
    shown.add(step);
  }
  let total = 0;
  for (const label of labels) {
    if (reasons.has(label)) seen.add(label);
    else {
      assert.match(label, /^[1-9]\d?%$|^100%$/, 'Invalid percentage at ' + t);
      total += Number(label.slice(0,-1));
    }
  }
  assert.equal(total, 100, 'Incomplete displayed total at ' + t);
  if (lamp) beacons++;
  else tables++;
}
assert.deepEqual(seen, reasons, 'Missing filter on screen');
assert.equal(examples.size, 0, 'Unvisited token examples');
assert.equal(shown.size, 78);
assert(waitingFrames >= FPS, 'Keep all three sky choices readable for at least one second');
console.log(`Verified ${lines.length} lines, ${chars} syllables, ${words} groups (${multi} multi-character), ${stream.length} next-ID decisions.`);
console.log(`At lock, 1/2/3 candidates on ${sizes.join('/')} steps. Winning ranks 1/2/3 on ${ranks.join('/')} steps.`);
console.log(`Checked ${end-first} frames. ${shown.size} tables (${tables} frames), 3 lamp choices (${beacons} frames). All ${seen.size} reasons appeared.`);
