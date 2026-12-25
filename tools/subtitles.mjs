// Run with node tools/subtitles.mjs. SRT follows the vocal cues, including
// held notes and instrumental breaks, independently of shot or frame cuts.
import assert from 'node:assert/strict';
import { mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';

const data = name => JSON.parse(readFileSync(new URL(`../src/data/${name}.json`, import.meta.url), 'utf8'));
const lyrics = data('lyrics');
const { duration } = data('features');
const out = new URL('../out/', import.meta.url);
const file = new URL('稳稳地接住你.srt', out);

const ms = s => Math.round(s * 1000);
const pad = (n, width = 2) => String(n).padStart(width, '0');
function timestamp(t) {
  const h = Math.floor(t / 3600000);
  const m = Math.floor(t / 60000) % 60;
  const s = Math.floor(t / 1000) % 60;
  return `${pad(h)}:${pad(m)}:${pad(s)},${pad(t % 1000, 3)}`;
}

assert.equal(lyrics.length, 79);
assert.equal(lyrics[4].text, '稳稳地接住你');
assert.equal(lyrics[48].text, '原则上接住你');
assert.equal(lyrics.at(-1).text, '我下一步可以……');

let previousEnd = 0;
const cues = lyrics.map(({ s, e, text, words }, i) => {
  const start = ms(s), end = ms(e);
  const id = i + 1;
  assert(previousEnd <= start && start < end && end <= ms(duration), `Bad cue time at ${id}`);
  assert(text.trim() && !/[\r\n]/.test(text), `Bad cue text at ${id}`);
  assert.equal(text.replace(/[，…]/g, ''), words.map(([, char]) => char).join(''), `Text mismatch at ${id}`);
  assert.equal(start, ms(words[0][0]), `Vocal start mismatch at ${id}`);
  let prev = start - 1;
  for (const [time] of words) {
    assert(prev < ms(time) && ms(time) < end, `Bad word time at ${id}`);
    prev = ms(time);
  }
  previousEnd = end;
  return `${id}\r\n${timestamp(start)} --> ${timestamp(end)}\r\n${text}\r\n\r\n`;
});

mkdirSync(out, { recursive: true });
const draft = new URL('.subtitles-' + process.pid + '.tmp', out);
writeFileSync(draft, cues.join(''), 'utf8');
renameSync(draft, file);
console.log(`out/稳稳地接住你.srt · ${cues.length} cues · ${timestamp(ms(lyrics[0].s))} – ${timestamp(previousEnd)}`);
