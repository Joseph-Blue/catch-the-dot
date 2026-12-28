// Publish only the WebGL player. The local preview, renderer and out/ stay separate.
import {copyFile, mkdir, mkdtemp, readFile, rename, rm, writeFile} from 'node:fs/promises';
import {dirname, join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {buildPlayer} from './web-build.mjs';

const root=fileURLToPath(new URL('..',import.meta.url));
const work=join(root,'.work');
const output=join(work,'pages');
const assets=[
  'public/cover.webp','public/audio/master.m4a',
  'public/fonts/Block.woff2','public/fonts/Page.woff2','public/fonts/OFL.txt',
  'LICENSE','THIRD_PARTY_NOTICES.md','licenses/earcut.txt','licenses/paperjs.txt',
];

// Keep /2178 and /2178/about working locally. A project site may have any
// prefix, and an in-page route lets a shared About URL survive a refresh.
function staticPage(template){
  const base=new URL((process.env.PAGES_BASE_URL || 'https://joseph-blue.github.io/catch-the-dot').replace(/\/$/,'')+'/');
  const card=[
    '<meta name="description" content="一颗小红球跳上键盘，把熟悉的 AI 口头禅敲成了一首歌。用浏览器实时播放这支 4 分 33 秒的动画 MV。">',
    '<meta property="og:title" content="稳稳地接住你">',
    '<meta property="og:type" content="website">',
    '<meta property="og:url" content="'+base.href+'">',
    '<meta property="og:image" content="'+new URL('cover.webp',base).href+'">',
    '<meta property="og:image:alt" content="《稳稳地接住你》动画 MV 封面">',
    '<meta name="twitter:card" content="summary_large_image">',
  ].join('\n');
  const html=template
    .replace('<html lang="zh-CN">','<html lang="zh-CN" data-static>')
    .replace('>本地部署<','>Github Page 在线预览<')
    .replace('</title>','</title>\n'+card)
    .replaceAll('href="/2178/about"','href="#about"')
    .replace(' href="/film.mp4"','')
    .replaceAll('src="/','src="./');
  if(!html.includes(' data-static>') || !html.includes('src="./live.js"') ||
     /(?:src|href)="\//.test(html))throw Error('静态页面的标记或资源路径有误，请检查 web/index.html。');
  return html;
}

await mkdir(work,{recursive:true});
const dir=await mkdtemp(join(work,'build-pages-'));
try{
  await buildPlayer(dir);
  for(const asset of assets){
    const dest=join(dir,asset.replace(/^public\//,''));
    await mkdir(dirname(dest),{recursive:true});
    await copyFile(join(root,asset),dest);
  }
  const html=staticPage(await readFile(join(root,'web/index.html'),'utf8'));
  await writeFile(join(dir,'index.html'),html);
  await rm(output,{recursive:true,force:true});
  await rename(dir,output);
  console.log('静态播放器已生成至 .work/pages/');
}finally{
  await rm(dir,{recursive:true,force:true});
}
