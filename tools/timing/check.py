"""Verify the timing data without additional dependencies."""
import json
import re
from pathlib import Path

DATA = Path(__file__).resolve().parents[2] / 'src/data'
lines = json.loads((DATA / 'lyrics.json').read_text(encoding='utf-8'))
score = json.loads((DATA / 'beat.json').read_text(encoding='utf-8'))
beats = score['beats']
bars = score['bars']
assert bars == beats[::4] and score['offset'] == beats[0]
assert 0 <= beats[0] < .42 and 0 < 270.72 - beats[-1] < .42
assert all(.40 < b-a < .42 for a,b in zip(beats,beats[1:]))
assert abs(score['bpm'] - 60*(len(beats)-1)/(beats[-1]-beats[0])) <= .0001
assert len(lines) == 79, 'The film references these cue IDs directly.'
last = 0
for i, row in enumerate(lines):
    text = row['text']
    starts, chars = zip(*row['words'])
    assert last <= row['s'] < row['e'] <= 270.72, (i, text, last)
    assert row['s'] == starts[0] and starts[-1] < row['e'], (i, text)
    assert re.sub(r'[，…]', '', text) == ''.join(chars), (i, text)
    assert all(y-x >= .04 for x, y in zip(starts, starts[1:])), (i,text)
    last = row['e']
assert lines[4]['text'] == '稳稳地接住你'
assert lines[12]['text'] == '被认真地回应'
assert lines[43]['text'] == '具体地去分析'
assert lines[64]['text'] == '说得太多了吧'
assert lines[78]['text'] == '我下一步可以……'
print(f"{len(lines)} cues, {sum(len(row['words']) for row in lines)} syllables, {len(beats)} beats, {len(bars)} bar starts.")
