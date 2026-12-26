// Share the same notices between the production player and its isolated tests.
// Read licenses from the exact installed packages without serving node_modules.
import {readFileSync} from 'node:fs';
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
  // Both live.js and the frame renderer carry the licenses of the code they use.
  banner:{js:'const __WEB_NOTICES__ = '+JSON.stringify(notices+'\n\n'+fonts)+';'},
};
