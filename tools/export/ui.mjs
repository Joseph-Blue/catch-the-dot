import {stdin, stdout} from 'node:process';
import {clearLine, createInterface, cursorTo, emitKeypressEvents, moveCursor} from 'node:readline';

const interactive = stdin.isTTY && stdout.isTTY && process.env.TERM !== 'dumb';
const color = interactive && !('NO_COLOR' in process.env) && stdout.hasColors();
const accent = text => color ? `\x1b[1;36m${text}\x1b[0m` : text;
const cancelled = () => Object.assign(new Error('已取消导出。'), {code: 'CANCELLED'});
let reader, lines, cancelKeys;

export function heading(version) {
  console.log('\n' + accent('稳稳地接住你 · 导出视频') + (version ? '  ' + version : ''));
  console.log(interactive
    ? '↑ ↓ 选择，Enter 确认，也可直接按数字。0 返回上一步，Q 退出。'
    : '输入编号后回车，直接回车选默认项。0 返回上一步，Q 退出。');
}

export function closeUI() {
  cancelKeys?.();
  // The wizard may ask again after timing a short render. Do not discard
  // confirmation lines already buffered by a pipe, including a partial line.
  if (reader && !reader.closed) reader.pause();
}

async function readNumber(count, initial, back) {
  const first = back ? 0 : 1;
  // Keep one iterator: a pipe may deliver all the answers in a single chunk.
  if (!reader) {
    reader = createInterface({input: stdin, terminal: false, crlfDelay: Infinity});
    lines = reader[Symbol.asyncIterator]();
  } else if (!reader.closed) reader.resume();
  while (true) {
    stdout.write(`请选择 [${initial + 1}] › `);
    const {value, done} = await lines.next();
    const answer = value?.trim() ?? '';
    if (!stdin.isTTY) console.log(/^(?:\d+|q)$/i.test(answer) ? answer : '');
    if (done || /^q$/i.test(answer)) throw cancelled();
    if (!answer) return initial;
    if (/^\d+$/.test(answer) && +answer >= first && +answer <= count) return +answer - 1;
    console.log(`请输入 ${first} 到 ${count} 之间的编号。`);
  }
}

async function readKeys(rows, numbers, current) {
  // If labels might wrap, print them once and move only a one-line selector.
  // Count non-ASCII characters conservatively to leave room for CJK glyphs.
  const compact = rows.length >= stdout.rows ||
    rows.some(row => row.replace(/[^\x00-\x7f]/gu, '  ').length + 3 >= stdout.columns);
  if (compact) console.log(rows.join('\n'));
  function draw() {
    if (compact) stdout.write(accent(`> ${numbers[current]}`));
    else stdout.write(rows.map((row, i) => i === current ? accent('> ' + row) : '  ' + row).join('\n'));
  }
  const wasRaw = stdin.isRaw, flowing = stdin.readableFlowing;
  let onKey;
  try {
    emitKeypressEvents(stdin);
    stdin.setRawMode(true);
    draw();
    return await new Promise((resolve, reject) => {
      cancelKeys = () => reject(cancelled());
      onKey = (str, key) => {
        if (key.name === 'q' || (key.ctrl && ['c', 'd'].includes(key.name))) return cancelKeys();
        if (['return', 'enter'].includes(key.name)) return resolve(numbers[current] - 1);
        const shortcut = numbers.findIndex(number => String(number) === str);
        if (shortcut >= 0) {
          current = shortcut;
          resolve(numbers[current] - 1);
        } else if (key.name === 'up') current = (current + rows.length - 1) % rows.length;
        else if (key.name === 'down') current = (current + 1) % rows.length;
        else return;
        cursorTo(stdout, 0);
        if (compact) clearLine(stdout, 0);
        else moveCursor(stdout, 0, 1 - rows.length);
        draw();
      };
      stdin.once('end', cancelKeys);
      stdin.on('keypress', onKey);
      stdin.resume();
    });
  } finally {
    if (onKey) stdin.off('keypress', onKey);
    if (cancelKeys) stdin.off('end', cancelKeys);
    cancelKeys = undefined;
    if (!flowing) stdin.pause();
    stdin.setRawMode(wasRaw);
    stdout.write('\n');
  }
}

export async function choose(title, options, initial = 0, {back = false} = {}) {
  if (!Number.isInteger(initial) || initial < 0 || initial >= options.length) {
    throw new RangeError('默认选项超出菜单范围。');
  }
  console.log('\n' + title);
  const numbers = options.map((_, i) => i + 1);
  if (back) numbers.push(0);
  const rows = numbers.map(n => `${n}. ${n === 0 ? '返回上一步' : options[n - 1]}`);
  if (interactive) return readKeys(rows, numbers, initial);
  console.log(rows.join('\n'));
  return readNumber(options.length, initial, back);
}
