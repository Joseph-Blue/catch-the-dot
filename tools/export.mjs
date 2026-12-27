#!/usr/bin/env node
// Run directly with Node, including before the first npm install.
import {availableParallelism, totalmem} from 'node:os';
import {spawnSync} from 'node:child_process';
import {constants, existsSync, rmSync} from 'node:fs';
import {copyFile, link, mkdir, mkdtemp, readFile, rm, stat} from 'node:fs/promises';
import {join, resolve} from 'node:path';
import {parseArgs} from 'node:util';
import {fileURLToPath} from 'node:url';
import {DURATION} from './settings.mjs';
import {heading, choose, closeUI} from './export/ui.mjs';
import {measure, estimate, duration} from './export/progress.mjs';
import {mediaTools} from './export/media.mjs';
import {prepareSource} from './export/source.mjs';
import {exportVersion} from './export/version.mjs';

const root=fileURLToPath(new URL('../',import.meta.url));
const help=`
  npm run render                      打开选择菜单
  node tools/export.mjs --estimate     只估算用时
  node tools/export.mjs --sample --yes 导出片头 5 秒
  node tools/export.mjs --yes          导出全片

向导中按 0 返回上一步，按 Q 退出。
带参数时默认从源码绘制带字幕的 720p30 省流版。未加 --yes 时需确认。
  --height 540|720|1080|2160     画面高度，2160 对应 4K
  --fps 30|60                    输出帧率
  --quality lite|high            省流 / 高清
  --source film|clean            带字幕 / 无字幕
  --from source|master           从源码绘制 / 使用 out 下已有的母版
  --jobs 1..8                    同时渲染的帧数，默认按电脑配置选择
  --out 目录                     默认 out，同名文件自动编号
  --estimate                     试绘三段画面或转码 10 秒，只估算全片
  --sample                       只做片头 5 秒样片
  --yes                          直接执行，不打开菜单
  --help                         查看帮助`;

const rates={540:[1550,2450],720:[2300,3500],1080:[4500,6800],2160:[14000,24000]};
const presets=[
  {height:720,fps:30,quality:'lite'},
  {height:1080,fps:60,quality:'high'},
  {height:2160,fps:60,quality:'high'},
];
const captionName=source=>source==='film'?'MV':'无字幕';
const masterName=(source,h)=>'稳稳地接住你 - '+captionName(source)+(h===2160?'-4K-60fps':'')+'.mp4';
const signalHandler=new AbortController();
const {signal}=signalHandler;
function args() {
  const options={};
  for(const k of ['yes','sample','estimate','help']) options[k]={type:'boolean'};
  for(const k of ['height','fps','quality','source','from','jobs','out']) options[k]={type:'string'};
  options.help.short='h';
  const {values:v}=parseArgs({options});
  if(v.help)return v;
  for (const [key,allowed] of Object.entries({
    height:Object.keys(rates),fps:['30','60'],source:['film','clean'],
    quality:['high','lite'],from:['source','master'],jobs:['1','2','3','4','5','6','7','8'],
  })) if(v[key]!==undefined && !allowed.includes(v[key]))
    throw Error('--'+key+' 请选择 '+allowed.join(' / '));
  if(v.estimate && v.sample)throw Error('--estimate 和 --sample 只能选择一个。');
  if(v.out==='')throw Error('请指定保存目录。');
  return v;
}

const BACK=-1;
const questions={
  preset:['打算怎么用？',[
    '手机分享    720p  ·  30 fps  ·  省流',
    '高清播放   1080p  ·  60 fps  ·  高清',
    '4K 大屏    2160p  ·  60 fps  ·  高清',
    '自定义分辨率、帧率和画质',
  ]],
  height:['分辨率',['960 × 540','1280 × 720','1920 × 1080','3840 × 2160  (4K)'],1],
  fps:['帧率',['30 fps  ·  适合分享','60 fps  ·  保留全部动作']],
  quality:['画质',['高清  ·  保留更多细节','省流  ·  文件更小']],
  source:['字幕',['带字幕','无字幕']],
};

async function preferences(answers) {
  // Presets skip the custom pages in both directions. Going back from
  // source selection or dependency setup reopens the captions page.
  let page=answers.preset===undefined?'preset':'source';
  while(page){
    const [title,options,initial=0]=questions[page];
    const answer=await choose(title,options,answers[page]??initial,{back:page!=='preset'});
    if(answer!==BACK)answers[page]=answer;
    const route=presets[answers.preset] ? ['preset','source'] : Object.keys(questions);
    page=route[route.indexOf(page)+(answer===BACK?-1:1)];
  }
  const custom={
    height:[540,720,1080,2160][answers.height],
    fps:[30,60][answers.fps],
    quality:['high','lite'][answers.quality],
  };
  return {...(presets[answers.preset]??custom),source:['film','clean'][answers.source]};
}

async function settings(v,answers) {
  const choice=answers ? await preferences(answers) : {
    height:Number(v.height??720),fps:Number(v.fps??30),quality:v.quality??'lite',source:v.source??'film',
  };
  const {height,fps,quality}=choice;
  const jobs=Math.max(1,Math.min(height===2160?2:4,Math.floor(availableParallelism()/2),
    Math.floor(totalmem()/(1024**3)/4)));
  return {...choice,seconds:v.sample?5:DURATION,jobs:Number(v.jobs??jobs),
    crf:quality==='high'?16:24,maxrate:quality==='lite'?rates[height][Number(fps===60)]:0};
}

async function dependencies(interactive,back) {
  if(['@remotion/renderer','@remotion/bundler','puppeteer-core','remotion','three']
    .every(p=>existsSync('node_modules/'+p+'/package.json')))return;
  // npm can walk up into an unrelated parent project. Only install from a
  // complete checkout, with an explicit choice at a real terminal.
  const manifest=async name=>JSON.parse(await readFile(join(root,name),'utf8')).name;
  if(!existsSync('package.json') || !existsSync('package-lock.json') ||
    await manifest('package.json')!=='catch-the-dot' || await manifest('package-lock.json')!=='catch-the-dot')
    throw Error('未找到完整的工程配置。请重新解压完整工程，保留 package.json 和 package-lock.json。');
  const command='npm --prefix . ci --include=optional';
  if(!interactive || !process.stdin.isTTY || !process.stdout.isTTY || existsSync('node_modules'))
    throw Error('工程依赖不完整。请在工程目录运行 '+command+'，完成后再打开向导。');
  const action=await choose('首次渲染需要安装工程依赖。',['按锁文件联网安装到当前工程','退出，稍后自行安装'],1,{back});
  if(action===BACK)return BACK;
  if(action!==0)throw cancelled();
  const result=spawnSync(command,{shell:true,stdio:'inherit',cwd:root});
  if(result.status!==0)throw Error('安装失败。请确认 npm 和网络可用，再执行 '+command+'。');
}
const cancelled=()=>Object.assign(new Error(),{code:'CANCELLED'});

async function findMaster(plan,media) {
  for(const h of [1080,2160]){
    const file=join('out',masterName(plan.source,h));
    if(h<plan.height || !existsSync(file))continue;
    try {
      await media.check(file,{...plan,height:h,fps:60,seconds:DURATION});
      return {file,height:h};
    } catch(e) {console.warn('跳过不匹配的母版 '+file+'。'+e.message)}
  }
}

function target(plan) {
  const {source,height,fps,quality,seconds}=plan;
  const name=seconds===DURATION && height>=1080 && fps===60 && quality==='high'
    ?masterName(source,height)
    :'稳稳地接住你 - '+captionName(source)+'-'+height+'p-'+fps+'fps-'+(quality==='high'?'高清':'省流')+
      (seconds===DURATION?'':'-5秒样片')+'.mp4';
  return name;
}
const candidate=(dir,name,n)=>join(dir,n===1?name:name.slice(0,-4)+' ('+n+').mp4');
async function publish(file,dir,name,copy=false) {
  // The scratch file lives on the destination volume. A hard link atomically
  // publishes a verified MP4 without overwriting a concurrent export.
  for(let i=1;;i++) {
    const dest=candidate(dir,name,i);
    try {
      // An explicit copy of an existing master must never share its inode.
      if(copy)await copyFile(file,dest,constants.COPYFILE_FICLONE|constants.COPYFILE_EXCL);
      else try {await link(file,dest)}
      catch(e){
        if(!['EPERM','ENOSYS','ENOTSUP','EOPNOTSUPP','EXDEV'].includes(e.code))throw e;
        await copyFile(file,dest,constants.COPYFILE_EXCL);
      }
      return dest;
    }catch(e){if(e.code!=='EEXIST')throw e}
  }
}

async function main() {
  const menu=process.argv.length===2;
  const version=exportVersion(root);
  if(menu)heading(version);
  else console.log('稳稳地接住你 · 导出视频  '+version);
  const v=args();
  if(v.help){console.log(help);return}
  const dir=v.out?resolve(v.out):join(root,'out');
  process.chdir(root);
  const answers=menu?{}:null;
  for(;;){
    const plan=await settings(v,answers);
    if(await selectSource(v,dir,plan,answers)!==BACK)return;
  }
}

async function selectSource(v,dir,plan,answers) {
  const {height,source}=plan;
  const menu=!!answers;
  const fromFiles=v.from==='master';
  const interactive=!v.yes && !v.estimate;
  const canReuse=menu || fromFiles;
  const hasMaster=canReuse && [1080,2160].some(h=>h>=height && existsSync(join('out',masterName(source,h))));
  if(fromFiles && !hasMaster)throw Error('没有找到可用的母版，请用 --from source 从源码渲染。');
  if(!hasMaster && await dependencies(interactive,menu)===BACK)return BACK;
  let media;
  try {media=await mediaTools()}
  catch(error){
    if(!hasMaster || existsSync('node_modules'))throw error;
    if(await dependencies(interactive,menu)===BACK)return BACK;
    media=await mediaTools();
  }
  const available=hasMaster?await findMaster(plan,media):null;
  if(fromFiles && !available)throw Error('没有找到符合要求的母版，请用 --from source 从源码渲染。');
  const chooseSource=menu && available;
  for(;;){
    let reuse=fromFiles;
    if(chooseSource){
      const action=await choose('已有 '+available.file,[
        '用这份母版  ·  沿用原来的画面','从源码重新绘制  ·  包含本次修改',
      ],answers.method??0,{back:true});
      if(action===BACK)return BACK;
      answers.method=action;
      reuse=action===0;
    }
    if(hasMaster && !reuse && await dependencies(interactive,menu)===BACK){
      if(chooseSource)continue;
      return BACK;
    }
    const result=await confirmExport(v,dir,plan,media,reuse?available:null,menu);
    if(result!==BACK || !chooseSource)return result;
  }
}

async function confirmExport(v,dir,plan,media,master,menu) {
  const {height,fps,source,quality}=plan;
  console.log('\n  '+(source==='film'?'带字幕':'无字幕')+'  ·  '+height*16/9+' × '+height+'  ·  '+fps+' fps  ·  '+(quality==='high'?'高清':'省流'));
  console.log('  '+(master?'使用 '+master.file:'从源码渲染  ·  '+plan.jobs+' 路并行')+'  ·  H.264 / AAC');
  if(master?.height===height && quality==='high' && fps===60 && !v.sample){
    console.log('\n已核实同规格成片，无需再次渲染。\n'+resolve(master.file));
    if(!v.estimate && dir!==join(root,'out')){
      if(!v.yes && await choose('另存到 '+dir+'？',['复制原片','退出']))throw cancelled();
      await mkdir(dir,{recursive:true});
      console.log('已另存到 '+await publish(master.file,dir,target(plan),true));
    }
    return;
  }
  if(!v.estimate)console.log('  保存目录  '+dir);
  for(;;){
    let trial=!!v.estimate;
    if(!v.yes && !v.estimate) {
      const options=v.sample
        ?['导出 5 秒样片','退出']
        :['先估算用时，再决定是否导出','直接导出全片  ·  片长 4 分 33 秒','只导出片头 5 秒样片','退出'];
      const action=await choose('下一步',options,0,{back:menu});
      if(action===BACK)return BACK;
      if(action===options.length-1)throw cancelled();
      trial=!v.sample && action===0;
      if(action===2)plan.seconds=5;
    }
    if(await runExport(dir,plan,media,master,trial,v.estimate)!==BACK)return;
  }
}

async function runExport(dir,plan,media,master,trial,estimateOnly) {
  if(!trial)closeUI();
  await mkdir(dir,{recursive:true});
  const work=await mkdtemp(join(dir,'.render-'));
  const abort=()=>signalHandler.abort();
  // The browser runner may call process.exit(130) on SIGINT and bypass the
  // asynchronous finally block. Only this invocation owns this directory.
  const cleanupOnExit=()=>{
    try {rmSync(work,{recursive:true,force:true,maxRetries:4})}
    catch {console.warn('未能清理临时目录 '+work)}
  };
  process.once('exit',cleanupOnExit);
  process.once('SIGINT',abort);
  process.once('SIGTERM',abort);
  try {
    const render=master ? (file,trial,progress)=>media.transcode(master.file,file,
      trial?{...plan,seconds:10}:plan,signal,progress)
      : await prepareSource(plan,{work,signal,report:console.log});
    if(trial){
      console.log(master?'正在试压前 10 秒…':'正在试绘唱片、弹珠台和纸船三个场景…');
      const {stamps,elapsed}=await measure('测速',p=>render(join(work,'trial.mp4'),true,p),true);
      const range=estimate(stamps,elapsed,DURATION*plan.fps,!master);
      console.log('\n  预计导出全片用时 '+range.map(duration).join(' 至 ')+'。');
      console.log('  根据本机短测估算。复杂镜头和同时运行的程序会影响速度。');
      if(estimateOnly)return;
      const action=await choose('继续导出？',['导出全片','只导出片头 5 秒样片','退出'],0,{back:true});
      if(action===BACK)return BACK;
      if(action===2)throw cancelled();
      if(action===1)plan.seconds=5;
      closeUI();
    }
    signal.throwIfAborted();
    const start=performance.now();
    const name=target(plan);
    console.log('\n正在导出 '+name+'  ·  Ctrl+C 取消');
    const silent=join(work,'picture.mp4'),complete=join(work,'ready.mp4');
    await measure(master?'压制':'渲染',p=>render(silent,false,p));
    signal.throwIfAborted();
    console.log('封装增响版音轨，检查帧数、色彩和时长…');
    await media.mux(silent,complete,plan,signal);
    await media.check(complete,plan);
    signal.throwIfAborted();
    const dest=await publish(complete,dir,name);
    const size=(await stat(dest)).size/(1024*1024);
    console.log('\n导出完成  ·  '+size.toFixed(1)+' MiB  ·  用时 '+duration((performance.now()-start)/1000)+'\n'+dest);
  }finally{
    process.off('SIGINT',abort);
    process.off('SIGTERM',abort);
    await rm(work,{recursive:true,force:true,maxRetries:4});
    process.off('exit',cleanupOnExit);
  }
}
try {await main()}
catch(e){
  if(signal.aborted || e.code==='CANCELLED'){
    console.log('\n已取消。');
    process.exitCode=130;
  }else{
    console.error('\n导出失败。'+e.message);
    process.exitCode=1;
  }
}finally{closeUI()}
