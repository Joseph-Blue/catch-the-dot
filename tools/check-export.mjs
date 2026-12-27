// Test the piped wizard in an isolated project, including its default out/.
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {constants,existsSync} from 'node:fs';
import {cp,mkdir,mkdtemp,readdir,readFile,rm,writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {duration,estimate} from './export/progress.mjs';
import {mediaTools} from './export/media.mjs';
import {exportVersion,revision} from './export/version.mjs';
import {DURATION} from './settings.mjs';

// A ten-second encode at 5x and a real-time renderer with a 2 s startup.
// Startup cost should be counted once, never once per frame.
function checkRange(range,expected) {
  const [low,high]=range;
  assert.ok(low>expected*.5 && low<=expected && high>=expected && high<expected*2,range.join('–'));
}
checkRange(estimate({total:300},2,DURATION*30,false),DURATION/5);
const stamps={total:144};
for(let i=1;i<=stamps.total;i++) stamps[i]=2+i/30;
checkRange(estimate(stamps,stamps[144],DURATION*30,true),DURATION+2);
for(const frame of [12,48,60,96,108,144])delete stamps[frame];
checkRange(estimate(stamps,2+144/30,DURATION*30,true),DURATION+2);
checkRange(estimate({total:144,144:5},5,DURATION*30,true),DURATION);
assert.equal(duration(-1),'0 秒');

const root=fileURLToPath(new URL('../',import.meta.url));
await mkdir(join(root,'.work'),{recursive:true});
const dir=await mkdtemp(join(root,'.work','check-export-'));
const copy=path=>cp(join(root,path),join(dir,path),{recursive:true,mode:constants.COPYFILE_FICLONE});
function run(args,input,status) {
  const result=spawnSync(process.execPath,['tools/export.mjs',...args],{
    cwd:dir,input,encoding:'utf8',timeout:120000,env:{...process.env,npm_config_offline:'true'},
  });
  if(result.error) throw result.error;
  const log=result.stdout+result.stderr;
  assert.equal(result.status,status,log);
  assert.doesNotMatch(log,/\x1b\[|NaN|Infinity/);
  return log;
}
// A step lists its numbered choices, then the default used by Enter. The
// root step has no back row, even when revisited or opened with CLI flags.
function steps(log) {
  const screens=[...log.replaceAll('\r','').matchAll(/^(.+)\n((?:\d+\. .+\n)+)请选择 \[(\d+)\]/gm)];
  return screens.map(([,title,body,selected])=>{
    const rows=body.trim().split('\n');
    if(title!==screens[0][1]) assert.equal(rows.pop(),'0. 返回上一步',title);
    rows.forEach((row,i)=>assert.ok(row.startsWith((i+1)+'. '),row));
    return {title:title.replace(/^已有 .*/,'已有'),selected:Number(selected)};
  });
}
try {
  // Never offer installation in a scripted menu, or let npm find a parent.
  for(const path of ['package.json','tools/export.mjs','tools/export','tools/settings.mjs',
    'src/data/film.json','src/data/features.json']) await copy(path);
  // A zip extracted under another Git checkout must never borrow its HEAD.
  const stamp=join(dir,'REVISION');
  assert.equal(revision(dir),'无本地提交信息');
  await writeFile(stamp,'$Format:%h$\n');
  assert.equal(revision(dir),'无本地提交信息');
  await writeFile(stamp,'1a2b3c4\r\n');
  assert.equal(revision(dir),'1a2b3c4');
  assert.ok(run(['--help'],'',0).split('\n')[0].endsWith(exportVersion(dir)));
  assert.ok(run([],'q\n',130).includes(exportVersion(dir)));
  for(const args of [['--fps','59'],['--height','480'],['--jobs','0'],['--estimate','--sample']]) {
    assert.ok(run(args,'',1).includes(args[0]),args.join(' '));
  }
  // Reject 0 at the root, choose non-defaults, back out one step at a
  // time, then use only Enter to recover the previous custom settings.
  const menu=run([],'0\n4\n1\n2\n2\n'+'0\n'.repeat(4)+'\n'.repeat(4)+'q\n',130);
  assert.match(menu,/1 到 4.*已取消/s);
  const trail=['打算怎么用？','分辨率','帧率','画质','字幕'];
  const custom=steps(menu);
  assert.deepEqual(custom.map(s=>s.title),[...trail,'画质','帧率','分辨率',...trail],menu);
  assert.deepEqual(custom.slice(-5,-1).map(s=>s.selected),[4,1,2,2]);
  const preset=steps(run([],'2\n0\n\nq\n',130));
  assert.deepEqual(preset.map(s=>s.title),['打算怎么用？','字幕','打算怎么用？','字幕']);
  assert.equal(preset[2].selected,2);
  assert.match(run([],'\n',130),/已取消/); // defaults, then EOF
  assert.match(run([], '1\n1\n1\n',1),/未找到完整的工程配置/);
  await copy('package-lock.json');
  assert.match(run([], '1\n1\n1\n',1),/工程依赖不完整/);
  assert.match(run(['--yes'], '',1),/工程依赖不完整/);
  assert.ok(!existsSync(join(dir,'node_modules')));
  await mkdir(join(dir,'node_modules'));
  assert.ok(!existsSync(join(dir,'out')));

  const master='out/稳稳地接住你 - MV.mp4';
  if(existsSync(join(root,master))) {
    await copy(master);
    await copy('public/audio/master.m4a');
    assert.match(run([], '1\n1\n1\n4\n',130),/使用 out.*已取消/s);
    const back=run([],'1\n1\n1\n0\n0\nq\n',130);
    assert.deepEqual(steps(back).map(s=>s.title),
      ['打算怎么用？','字幕','已有','下一步','已有','字幕'],back);
    // Buffered answers must survive a ten-second timing sample and cleanup.
    const log=run(['--from','master'],'1\n0\nq\n',130);
    assert.match(log,/预计.*全片.* [\d 分秒小时]+ 至 [\d 分秒小时]+。.*已取消/s);
    assert.deepEqual(steps(log).map(s=>s.title),['下一步','继续导出？','下一步'],log);
    assert.deepEqual(await readdir(join(dir,'out')),['稳稳地接住你 - MV.mp4']);
    const dest=join(dir,'测试 输出');
    await mkdir(dest);
    const name='稳稳地接住你 - MV-720p-30fps-省流-5秒样片';
    const original=join(dest,name+'.mp4'),sample=join(dest,name+' (2).mp4');
    await writeFile(original,'keep me');
    const result=run(['--from','master','--out',dest],'1\n2\n',0);
    assert.match(result,/预计.*全片.*只导出片头 5 秒样片.*导出完成/s);
    assert.ok(result.includes(sample),result);
    assert.equal(await readFile(original,'utf8'),'keep me');
    assert.equal((await readdir(dest)).length,2);
    await (await mediaTools()).check(sample,{height:720,fps:30,seconds:5});
    console.log('FFmpeg timing, cancellation and numbered 720p30 sample passed.');
  } else console.log('No 1080p master, skipping the FFmpeg sample.');
  console.log('Export menu, input validation and estimates passed.');
} finally {
  await rm(dir,{recursive:true,force:true,maxRetries:4});
}
