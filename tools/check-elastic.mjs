// Replay the trampoline from absolute times, independently of WebGL, at 1 ms.
// Run from the project root with node tools/check-elastic.mjs.
import assert from 'node:assert/strict';
import {build} from 'esbuild';
const {outputFiles}=await build({entryPoints:['src/sets/keys/elastic.ts'],
  platform:'node',format:'esm',bundle:true,write:false});
const code=Buffer.from(outputFiles[0].contents).toString('base64');
const {stroke,strokes,cloth}=await import('data:text/javascript;base64,'+code);
const radius=.673;
const supported=strokes.map(()=>0);
const epsilon=1e-7;
const near=(x,y,tolerance,label)=>assert(Math.abs(x-y)<tolerance,label+' '+x+' vs '+y);
for(const [j,k] of strokes.entries()){
 const load=stroke(k.peak);
 assert.equal(load.k,j);
 near(load.sink,k.depth,epsilon,'Bed peak at contact '+j);
 near(load.stretch,1-k.flatten,epsilon,'Flattening at contact '+j);
 for(const t of [k.start,k.peak,k.end]){
  const a=stroke(t-epsilon),b=stroke(t),c=stroke(t+epsilon);
  for(const key of ['x','y','z']){
   const vin=(b[key]-a[key])/epsilon,vout=(c[key]-b[key])/epsilon;
   near(vin,vout,.002,'Velocity change on '+key+' at '+t);
  }
 }
 const next=strokes[j+1];
 if(next){
  const peak=stroke((k.end+next.start)/2);
  assert(peak.y>radius);
  near(peak.stretch,1,epsilon,'Relaxed at apex '+j);
 }
}
let minStretch=1,maxStretch=1,minGap=Infinity,contactError=0;
for(let n=9860;n<14980;n++){
 const t=n/1000,s=stroke(t),surface=cloth(t,s);
 minStretch=Math.min(minStretch,s.stretch);
 maxStretch=Math.max(maxStretch,s.stretch);
 assert(s.stretch>.75&&s.stretch<1.15&&s.sink>=-epsilon);
 const gap=s.y-radius*s.stretch-surface.height(s.x,s.z);
 minGap=Math.min(gap,minGap);
 assert(gap>=-epsilon,'Penetration at '+t);
 if(s.k>=0){
  supported[s.k]++;
  contactError=Math.max(contactError,Math.abs(gap));
  for(let j=0;j<32;j++){
   const [r,y]=surface.edge(j*Math.PI/16);
   assert(r>=2.96&&r<=3.09&&Math.abs(y)<.27,'Unseated trampoline spring');
  }
 }
}
assert(supported.every(n=>n>=80)&&supported.length===7);
assert(contactError<epsilon);
console.log('Trampoline', {contacts:supported.length,contactError,minGap,minStretch,maxStretch});
