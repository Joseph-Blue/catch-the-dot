// All times below are monotonic seconds. Never extrapolate webpack or browser
// startup time as if it were a per-frame cost.
const now = () => performance.now() / 1000;
export function duration(seconds) {
  const n = Math.max(0, Math.ceil(seconds));
  const h = Math.floor(n / 3600), m = Math.floor(n / 60) % 60;
  return ((h ? h + ' 小时 ' : '') + (m ? m + ' 分 ' : '') + (n%60 || !m && !h ? n%60 + ' 秒' : '')).trim();
}

export function estimate(stamps, elapsed, frames, source) {
  if (!source) {
    // A ten-second transcode includes opening and flushing the encoder.
    const seconds = elapsed * frames / stamps.total;
    return [seconds * .65, seconds * 1.5];
  }
  // First frames of each scene include WebGL setup. Measure steady throughput
  // separately, then allow for a fresh set approximately every ten seconds.
  const n = stamps.total / 3;
  // The renderer can report a batch of completed frames together. Use
  // points actually observed within each scene, including in this case.
  const points = Object.keys(stamps).map(Number).filter(i => i>0 && i<=stamps.total);
  const timings = [0,n,2*n].map(i => {
    const from=points.find(f=>f>=i+12 && f<i+n);
    const to=points.findLast(f=>f<=i+n);
    return (stamps[to]-stamps[from])/(to-from);
  }).filter(s => s>0 && Number.isFinite(s));
  if (!timings.length) {
    const seconds=elapsed*frames/stamps.total;
    return [seconds*.5,seconds*1.5];
  }
  const average = timings.reduce((a,b) => a+b) / timings.length;
  const startup = stamps[1] || 0;
  const overhead = Math.max(0,elapsed-startup-average*stamps.total);
  const base = startup + average*frames;
  return [base*.75 + overhead, base*1.4 + overhead*12];
}

export async function measure(label, run, trial=false) {
  const tty=process.stdout.isTTY && process.env.TERM!=='dumb', started=now(), stamps={};
  let last=-Infinity, first, firstDone, previous=0;
  function progress(done,total) {
    const elapsed=now()-started;
    if (trial) {
      stamps.total=total;
      stamps[done]=elapsed;
    }
    if (!done) return;
    if (first===undefined) {first=elapsed; firstDone=done}
    if (done<total && elapsed-last < (tty ? .35 : 10) || done===previous) return;
    previous=done;
    last=elapsed;
    const ratio=done/total, speed=(done-firstDone)/(elapsed-first);
    const columns=tty ? process.stdout.columns : Infinity;
    const width=columns<94 ? 0 : 15;
    const fill=Math.round(ratio*width);
    const bar=width ? ' ' + '━'.repeat(fill)+'─'.repeat(width-fill) : '';
    let line=label+bar+' '+(ratio*100).toFixed(1)+'%';
    if (columns>=60) line+='  '+done+'/'+total+' 帧';
    if (done===total) line+='  ·  收尾中';
    else if (done-firstDone>=12 && elapsed-first>=1 && speed>0 && isFinite(speed)) {
      if (columns>=78) line+='  ·  '+speed.toFixed(1)+' 帧/秒';
      if (columns>=124) line+='  ·  已用 '+duration(elapsed);
      line+='  ·  还需约 '+duration((total-done)/speed);
    } else line+='  ·  测速中';
    process.stdout.write(tty ? '\r\x1b[2K'+line : line+'\n');
  }
  try {
    await run(progress);
    return {stamps,elapsed:now()-started};
  } finally {
    if (tty && previous) console.log();
  }
}
