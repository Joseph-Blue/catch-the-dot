// Check the actual bundled performance against the vocal timing and vocabulary.
// Run with node tools/check-spoken.mjs. No browser, network or scratch files.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {build} from 'esbuild';

const data = name => JSON.parse(readFileSync(new URL(`../src/data/${name}.json`, import.meta.url), 'utf8'));
const lyrics = data('lyrics');
const vocab = data('token-map');
const {outputFiles} = await build({
  absWorkingDir: fileURLToPath(new URL('../', import.meta.url)),
  entryPoints: ['src/acting/tokens.ts'],
  platform: 'node', format: 'esm', bundle: true, write: false,
});
const source = Buffer.from(outputFiles[0].contents).toString('base64');
const {spoken, nucleusSize} = await import('data:text/javascript;base64,' + source)
  .catch(err => { throw new Error('Cannot load spoken score: ' + err.message); });

// Reaching exactly 90% retains the crossing row, never an extra one.
for (const [weights, expected] of [
  [[91, 7, 2], 1], [[90, 7, 3], 1], [[89, 7, 4], 2],
  [[72, 18, 10], 2], [[72, 17, 11], 3], [[40, 30, 16, 14], 3],
]) {
  const options = weights.map((weight, i) => [String(i), weight]);
  assert.equal(nucleusSize(options), expected, 'Nucleus size at ' + weights);
}

const lines = Array.from({length: 18}, (_, i) => 61 + i);
assert.equal(vocab.encoding, 'o200k_base');
assert.deepEqual(Object.keys(spoken), lines.map(String), 'Expected lyric indices 61 through 78');
let words = 0, chars = 0, secondChoices = 0;
const sizes = [0, 0, 0];
for (const line of lines) {
  const {text, words: syllables, s, e} = lyrics[line];
  const tokens = vocab.lines[line];
  const score = spoken[line];
  assert.equal(tokens.map(p => p.text).join(''), text, `Vocabulary mismatch at ${line}`);
  assert.equal(syllables[0][0], s, `Wrong onset at ${line}`);
  assert.equal(syllables.map(([, c]) => c).join(''), text.replace(/[，…]/g, ''), `Missing syllable at ${line}`);
  // Commas and the final ellipsis have no vocal onset. Compare the flattened
  // sequence of IDs separately, so a stray or skipped byte token cannot hide.
  const voiced = tokens.filter(p => !/^[，…]+$/.test(p.text));
  const items = line === 78 && score.at(-1).text === '……' ? score.slice(0, -1) : score;
  assert.deepEqual(items.map(w => w.text), voiced.filter(p => p.text).map(p => p.text), `Bad split at ${line}`);
  assert.deepEqual(items.flatMap(w => w.id.split('+')), voiced.map(p => String(p.id)), `Bad IDs at ${line}`);

  let index = 0;
  for (const word of items) {
    const at = `line ${line} syllable ${index} (${word.text})`;
    const next = index + Array.from(word.text).length;
    assert.equal(word.first, index, at + ' first');
    assert.equal(word.text, syllables.slice(index, next).map(([, c]) => c).join(''), at + ' lyric');
    assert.equal(word.start, syllables[index][0], at + ' onset');
    assert.equal(word.end, syllables[next]?.[0] ?? e, at + ' release');
    assert(word.start < word.end && word.end <= e, at + ' duration');
    if (word.text === '躲') assert.equal(word.id, '15859+110', at + ' byte fragments');
    else assert.match(word.id, /^\d+$/, at + ' ID');
    assert.equal(word.options.length, 3, at + ' candidate count');
    const names = new Set();
    let total = 0;
    for (const option of word.options) {
      assert(Array.isArray(option) && option.length === 2, at + ' candidate shape');
      const [name, percent] = option;
      assert(typeof name === 'string' && name.trim().length && !names.has(name), at + ' candidate ' + name);
      const units = vocab.candidates[name];
      assert(units?.length, at + ' unknown candidate ' + name);
      assert.equal(units.map(p => p.text).join(''), name, at + ' decoded candidate');
      // The two bytestrings for 躲 are the sole exception. Its partial
      // character never appears by itself as a candidate on the screen.
      if (name === '躲' && word.text === name) {
        assert.deepEqual(units.map(p => p.id), [15859, 110], at + ' byte fragments');
      } else {
        assert.equal(units.length, 1, at + ' expected a single token for ' + name);
      }
      if (name === word.text) {
        assert.equal(units.map(p => p.id).join('+'), word.id, at + ' candidate ID');
      }
      assert(Number.isInteger(percent) && percent > 0 && percent <= 100, at + ' percentage');
      total += percent;
      names.add(name);
    }
    assert.equal(total, 100, at + ' total');
    assert(names.has(word.text), at + ' missing chosen text');
    const weights = word.options.map(([, percent]) => percent);
    assert.deepEqual(weights, [...weights].sort((a, b) => b - a), at + ' ranking');
    assert(Number.isInteger(word.keep) && word.keep >= 1 && word.keep <= 3, at + ' retained count');
    const retained = word.options.slice(0, word.keep);
    assert(retained.some(([name]) => name === word.text), at + ' selected a filtered word');
    const mass = retained.reduce((sum, [, percent]) => sum + percent, 0);
    assert(mass >= 90 && mass - retained.at(-1)[1] < 90, at + ' non-minimal nucleus');
    sizes[word.keep - 1]++;
    if (word.options[0][0] !== word.text) secondChoices++;
    index = next;
  }
  assert.equal(index, syllables.length, `Incomplete line ${line}`);
  chars += index;
  words += items.length;
}
assert(sizes.every(n => n > 0), 'Expected examples retaining one, two and three rows');
assert(secondChoices > 0, 'Expected non-first picks');
console.log(`Verified ${lines.length} lines, ${chars} syllables, ${words} choices, ${3 * words} candidates, ${secondChoices} non-first picks.`);
console.log(`Top-k 3, top-p 0.90 retained 1/2/3 rows on ${sizes.join('/')} choices.`);
