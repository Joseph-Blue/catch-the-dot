// Share the same notices between the production player and its isolated tests.
// Read licenses from the exact installed packages without serving node_modules.
import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {build} from 'esbuild';
import {revision} from './export/version.mjs';
const license=path=>readFileSync(new URL('../'+path,import.meta.url),'utf8').trim();
const notices=[
  'Catch the Dot\n'+license('LICENSE'),
  'Three.js · WebGL\n'+license('node_modules/three/LICENSE'),
  'Earcut · Mapbox\n'+license('licenses/earcut.txt'),
  'Paper.js · ShapePath algorithms\n'+license('licenses/paperjs.txt'),
].join('\n\n');
const fonts=[
  'Noto Sans CJK SC · Copyright 2014–2021 Adobe',
  'Noto Serif CJK SC · Copyright 2017–2024 Adobe',
  license('public/fonts/OFL.txt'),
].join('\n');

export const webBuildOptions={
  bundle:true, format:'esm', target:'chrome120', minify:true,
  define:{'process.env.NODE_ENV':'"production"'},
  // All standalone bundles carry the license notices.
  banner:{js:'const __WEB_NOTICES__ = '+JSON.stringify(notices+'\n\n'+fonts)+';'},
};

// The transport uses the track length and the small waveform. Keep the
// per-frame energy, kick and high-frequency curves in the WebGL bundles.
const transportAudio={
  name:'transport-audio',
  setup(api){
    api.onLoad({filter:/[\\/]src[\\/]data[\\/]features\.json$/},({path})=>{
      const {duration,wave}=JSON.parse(readFileSync(path,'utf8'));
      return {contents:JSON.stringify({duration,wave}),loader:'json'};
    });
  },
};

export async function buildPlayer(outdir,inspect=false){
  const scenes={preview:'web/entry.ts'};
  if(inspect)scenes.render='web/render.ts';
  await build({...webBuildOptions,outdir,entryPoints:scenes});
  const root=fileURLToPath(new URL('../',import.meta.url));
  // Keep the title and favicon in the same bundle for local preview and static hosting.
  const icon=readFileSync(new URL('../public/xiaohong.png',import.meta.url),'base64');
  const define={...webBuildOptions.define,
    __PROJECT_REVISION__:JSON.stringify(revision(root)),
    __PROJECT_ICON__:JSON.stringify('data:image/png;base64,'+icon),
  };
  await build({...webBuildOptions,define,outdir,entryPoints:{live:'web/live.ts'},plugins:[transportAudio]});
  return [...Object.keys(scenes),'live'];
}
