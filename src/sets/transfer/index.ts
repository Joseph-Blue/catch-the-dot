import * as T from 'three';
import {makeCanvas,isPreview} from '../../preview';
import {Studio,box,mesh,group,paint,flat,texture,dome,weld,lerp3,XYZ} from '../vinyl/studio';
import {arc,clamp,frac,idxAt,lerp,lyrics,ramp,smooth,TAU} from '../../time';
import {at,dot,ink,red,plain,spark,white,Ctx} from '../../art/draw';
import {airmail} from './airmail';
import {receipt} from './receipt';
import {rain} from './rain';
import {prospectus} from './prospectus';
import {computerWorld} from './desktop';
import {detailShot} from './letter';
import {landingLog} from './landing';
import type {FrameState,SetInstance} from '../../types';
const steel='#ccd3d6',slate='#808398',navy='#0b2187',light='#f8fcff',black='#121333';
const PI=Math.PI;
function retroClouds(parent:T.Group){
 const uniforms={time:{value:0},night:{value:0},rise:{value:0},market:{value:0},sunset:{value:0}};
 const world=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
  uniforms,depthWrite:false,depthTest:false,
  vertexShader:`varying vec2 vUv;
  void main(){vUv=uv;gl_Position=vec4(position.xy,1.,1.);}`,
  fragmentShader:`varying vec2 vUv;
  uniform float time,night,rise,market,sunset;
  float rand(vec2 p){return fract(sin(dot(p,vec2(113.53,89.22)))*45621.655);}
  float wave(vec2 p){return sin(p.x*1.27+p.y*2.4)+cos(p.x*4.3-p.y*.8)*.42+sin(p.y*5.+p.x*7.2)*.26;}
  void main(){
   vec2 st=floor(vUv*vec2(384.,216.))/216.;
   vec2 p=st-vec2(.888,.5);
   float h=st.y;
   vec3 c=mix(vec3(.095,.828,.77),vec3(.026,.222,.66),h);
   vec3 horizon=mix(vec3(.89,.43,.65),vec3(.085,.047,.36),clamp(h*1.56,0.,1.));
   c=mix(c,horizon,night);
   c=mix(c,mix(vec3(.08,.59,.89),vec3(.035,.018,.21),h)+vec3(.27,.02,.35)*(.5+.5*sin(p.x*8.+h*4.)),market);
   c+=vec3(.24,.077,.052)*sunset*(1.-h);
   float k=wave(vec2(p.x*4.+time,st.y*9.5));
   float drift=smoothstep(.1,1.,sunset);
   float d=length(vec2(p.x+.298*drift,p.y-.1+(.75-rise)*.4+.075*drift));
   float sun=step(d,.168-.035*drift);
   // Low resolution star pixels and a violet gradation around the rising disk.
   vec2 grid=st*13.,cell=floor(grid);
   float seed=rand(cell);
   vec2 xy=abs(fract(grid)-.23-.54*vec2(seed,rand(cell.yx+vec2(77.,47.))));
   float distanceToStar=max(xy.x,xy.y);
   float shape=step(distanceToStar,.036)+.47*step(distanceToStar,.095)*step(min(xy.x,xy.y),.026);
   c+=vec3(1.,.94,.72)*shape*smoothstep(.48,.93,seed)*night*night*smoothstep(.51,.78,h)*(.67+.22*sin(time*4.+seed*33.));
   c+=vec3(.18,.086,.047)*exp(-5.9*d)*night;
   c=mix(c,vec3(1.,.91,.67),(1.-smoothstep(.12,.47,d))*.39*night);
   if(sun>.5)c=mix(c,mix(vec3(1.,.72,.35),vec3(1.,1.,.89),smoothstep(-.1,.18,p.y)),smoothstep(.22,.51,night));
   c=mix(c,vec3(.21,.86,1.),market*sun*.68);
   c=mix(c,vec3(1.,.77,.38),sunset*sun*.65);
   if(k>.97)c=mix(c,mix(vec3(.95,.99,1.),vec3(.91,.64,.94),night),k>1.05?.22:.1);
   for(int i=0;i<3;i++){
    float j=float(i);
    float hh=.232-j*.086+.079*wave(vec2(st.x*1.8+time*(.46+j*.4),j*4.3));
    vec3 hill=mix(vec3(.05,.74,.6),vec3(.012,.21,.45),j*.37);
    if(h<hh)c=mix(hill,mix(vec3(.39,.23,.62),vec3(.102,.035,.32),j*.5),night);
   }
   vec2 dots=mod(floor(vUv*vec2(384.,216.)),2.);
   c+=abs(dots.x-dots.y)*.015;
   gl_FragColor=vec4(pow(max(c,vec3(.001)),vec3(2.15)),1.);
   #include <colorspace_fragment>
  }`
 }));
 world.renderOrder=-1000;world.frustumCulled=false;parent.add(world);return uniforms
}
function stampPage(c:Ctx,arrival=false) {
 c.fillStyle='#fffdf6';c.fillRect(0,0,1000,1000);
 c.lineWidth=23;c.strokeStyle=black;c.strokeRect(12,12,976,976);
 c.fillStyle='#283688';c.fillRect(95,98,262,45);
 for(let i=0;i<5;i++){
  c.fillStyle=i===0&&!arrival?navy:'#8790a9';
  c.fillRect(95,266+i*88,arrival?823:i===4?415:i===2?680:783,22)
 }
 c.fillStyle='#bcc9df';c.beginPath();c.moveTo(690,17);c.lineTo(690,228);c.lineTo(984,228);c.fill();
 c.lineWidth=14;c.strokeStyle=black;c.stroke();
 at(c,747,786,-.2);dot(c,0,0,114,red);spark(c,0,0,73,white);c.restore();
}
function sheetBuffer(){
 const g=new T.PlaneGeometry(1,1,16,14);return g;
}
function bend(g:T.PlaneGeometry,t:number){
 const p=g.attributes.position,u=g.attributes.uv;
 for(let i=0;i<p.count;i++){
  const x=u.getX(i)-.5,y=u.getY(i)-.5,theta=x*2.14+t;
  const phi=.29*Math.sin(t+3*y);
  p.setXYZ(i,x*1.155+phi*.116*y,y*1.35+.093*Math.sin(theta*2),.13*Math.sin(x*3+y*4+t)+phi*x+.16*y*y)
 }
 p.needsUpdate=true;g.computeVertexNormals()
}
export function folder(s:Studio,root:T.Group,side:number,level=false) {
 const g=group(root,side*3.54,.65,.81);
 const trim=paint('#56332c',.26,.064),cover=paint('#ffce2f',.28,.03),high=paint('#ffea72',.24),dark=paint('#e68b21',.38),card=paint('#fffbed');
 const back=group(g,0,-.59,-.12);
 box(back,trim,[0,.635,0],[2.03,1.27,.1],.045);
 box(back,dark,[0,.633,.032],[1.979,1.226,.092],.042);
 box(back,trim,[-.51,1.259,-.002],[.959,.332,.096],.047);
 box(back,cover,[-.51,1.259,.023],[.901,.276,.095],.046);
 box(back,high,[-.51,1.34,.072],[.742,.041,.015],.006);
 back.rotation.x=-.11;
 weld(back);
 const files=group(g,0,-.58,.02);
 for(let j=0;j<4;j++){
  const paper=group(files,0,0,j*.059);paper.rotation.x=.04*j;paper.rotation.z=.065*Math.cos(j*7+side);
  box(paper,card,[0,.62,0],[1.76,.97+j*.05,.029],.014);box(paper,paint('#6d6a9d'),[0,1.039+j*.021,.015],[1.15,.018,.006],.002);
 }
 weld(files);
 const front=group(g,0,-.63,.235);
 box(front,trim,[0,.557,0],[2.17,1.185,.114],.055);
 box(front,cover,[0,.559,.036],[2.094,1.108,.118],.05);
 box(front,high,[-.008,1.057,.102],[1.956,.083,.016],.008);
 box(front,dark,[.01,.105,.103],[1.98,.106,.011],.004);
 box(front,high,[-.967,.583,.098],[.107,.953,.019],.008);
 box(front,s.ivory,[-.34,.696,.1],[.929,.281,.025],.01);
 box(front,s.ebony,[-.431,.697,.117],[.468,.037,.009],.004);
 box(front,s.lacquer,[.756,.343,.107],[.253,.253,.036],.01);
 weld(front);
 if(level){
  back.name='receiver-back';
  files.name='receiver-pages';
  front.name='receiver-flap';
 }
 return (b:number,p:number,jitter:number,anticipate=false)=>{
  // Load the spring over five frames before the next packet arrives.
  const cycle=frac(b/2);
  const hit=Math.max(Math.exp(-cycle*9),anticipate?smooth(.89,1,cycle):0);
  front.rotation.x=side*(.03*hit)+.32+.33*p;front.rotation.z=.028*side*hit;
  g.rotation.y=-side*(.18+.055*Math.sin(b*1.57));g.rotation.z=side*(.01+.046*Math.sin(b*1.57));
  if(level)g.rotation.set(0,0,0);
  files.position.y=-.59+.107*p+.25*hit;files.rotation.x=level?-.08:.04+.08*p;
  g.position.z=.81+.21*hit;g.position.y=.65-.07*hit+.053*jitter;
  g.scale.set(1+.06*hit,1-.146*hit,1);
 }
}
function rectangle(c:Ctx,x:number,y:number,w:number,h:number,bg:string,raised=true,d=6){
 c.fillStyle=raised?black:light;c.fillRect(x,y,w,h);
 c.fillStyle=raised?light:slate;c.fillRect(x,y,w-d,h-d);
 c.fillStyle=raised?slate:black;c.fillRect(x+d,y+d,w-2*d,h-2*d);
 c.fillStyle=bg;c.fillRect(x+2*d,y+2*d,w-4*d,h-4*d)
}
// Dynamic canvas uploads to sRGB can force a CPU round trip. Upload to an
// ordinary RGBA8 sampler, then feed the same sRGB mip chain through a 1:1
// GPU pass. The sampler on the angled screen still uses linear-light filtering.
function dialogMap(renderer:T.WebGLRenderer,label:HTMLCanvasElement){
 const source=new T.CanvasTexture(label);
 if(!isPreview(renderer)){
  source.anisotropy=4;source.colorSpace=T.SRGBColorSpace;
  return {map:source,update(){source.needsUpdate=true},dispose(){}};
 }
 source.generateMipmaps=false;source.minFilter=T.NearestFilter;
 const target=new T.WebGLRenderTarget(label.width,label.height,{
  colorSpace:T.SRGBColorSpace,anisotropy:4,generateMipmaps:true,
  minFilter:T.LinearMipmapLinearFilter,depthBuffer:false,
 });
 const camera=new T.OrthographicCamera(-1,1,1,-1,0,1);
 const pass=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
  uniforms:{page:{value:source}},depthTest:false,depthWrite:false,
  vertexShader:'void main(){gl_Position=vec4(position.xy,0.,1.);}',
  fragmentShader:'uniform sampler2D page; void main(){gl_FragColor=sRGBTransferEOTF(texelFetch(page,ivec2(gl_FragCoord.xy),0));}',
 }));
 pass.frustumCulled=false;
 return {map:target.texture,update(){
  source.needsUpdate=true;
  const previous=renderer.getRenderTarget();
  renderer.setRenderTarget(target);
  try{renderer.render(pass,camera)}finally{renderer.setRenderTarget(previous)}
 },dispose(){
  pass.geometry.dispose();pass.material.dispose();source.dispose();target.dispose();
 }};
}
function screen(s:Studio,root:T.Group,renderer:T.WebGLRenderer){
 box(root,s.ebony,[.086,-.099,-.202],[12.04,6.52,.276],.072);
 box(root,paint('#dae3e8'),[0,0,-.133],[12,6.5,.246],.054);
 const label=makeCanvas();label.width=2400;label.height=1300;
 const c=label.getContext('2d')!,dialog=dialogMap(renderer,label);
 const face=new T.MeshBasicMaterial({map:dialog.map});
 const board=mesh(root,new T.PlaneGeometry(12,6.5),face,0,0,.003);board.castShadow=false;
 const log=landingLog(s,root);
 const cloud=group(root,4.7,-2.2,.048);
 const pointer=new T.Shape();pointer.moveTo(0,0);pointer.lineTo(.09,-.9);pointer.lineTo(.31,-.68);pointer.lineTo(.5,-1);pointer.lineTo(.68,-.91);pointer.lineTo(.48,-.591);pointer.lineTo(.813,-.57);pointer.closePath();
 const outline=new T.ExtrudeGeometry(pointer,{depth:.078,bevelThickness:.022,bevelSize:.04,bevelSegments:1});
 mesh(cloud,outline,[flat('#ffffff'),s.ebony] as unknown as T.Material,0,0,.101);
 const art=(f:FrameState)=>{
  const b=f.beat-232,t=f.t;
  log(t);
  const i=clamp(idxAt(t+.088),24,27);
  const dismiss=arc((t-107.12)/.255);
  const click=arc((b-30.95)/.58)+dismiss;
  const pct=b<20?Math.min(.955,.055+.898*(b/20)**.89):b<22?lerp(.955,.99,ramp(20,22,b)):b<29.1?.99:lerp(.99,1,smooth(29.1,30,b));
  const number=Math.floor(pct*100);
  c.setTransform(1.25,0,0,1.25,0,0);
  rectangle(c,0,0,1920,1040,steel,true,7);
  const g=c.createLinearGradient(26,0,1885,0);g.addColorStop(0,'#0d2180');g.addColorStop(1,'#2475dc');c.fillStyle=g;c.fillRect(25,24,1870,104);
  for(let j=0;j<2;j++)rectangle(c,71-j*16,43+j*13,48,55,light,true,3);
  plain(c,'正在传送消息',157,74,52,light,'Block','left');
  plain(c,number+'%',1670,74,63,light,'mono','right');
  rectangle(c,1700,36,78,76,steel,true,4);rectangle(c,1795,36,78,76,steel,true,4);
  c.fillStyle=black;c.fillRect(1717,88,38,7);
  at(c,1834,74,Math.PI/4);c.fillRect(-27,-5,54,10);c.fillRect(-5,-27,10,54);c.restore();
  for(let n=0;n<23;n++){
   const a=n/22;const value=1-Math.abs(frac(b/2)-a);
   c.fillStyle=value>.9?navy:'#8e96ab';
   c.fillRect(558+806*a,409-123*Math.sin(a*PI),12,12)
  }
  plain(c,'你的消息',395,594,40,black);
  plain(c,'上下文',1524,594,40,black);
  c.fillStyle='#818695';c.fillRect(85,648,1750,4);c.fillStyle=light;c.fillRect(85,652,1750,4);
  // The status line detaches from the dialog during tracking shots.
  if(detailShot(b)||t>=lyrics[28].s-.09){
   for(let j=0;j<70;j++){
    const p=j/70;
    const d=Math.abs(p-frac(b*.5));
    const h=13+(1-Math.min(1,d*3))*(29+48*f.energy+18*f.high)*(.46+.54*Math.abs(Math.sin(4*j+b*6)));
    c.fillStyle=p<pct?'#6076b1':'#a4aabd';
    c.fillRect(119+j*24,758-h/2,15,h);
   }
  }else{
   const w=lyrics[i].words;
   const idx=w.findLastIndex(([s])=>s<=t+.042);
   const size=Math.min(120,1660/w.length),offset=960-(w.length-1)*size*.5;
   for(let j=0;j<w.length;j++){
    const a=w[j][0],jump=arc((t-a+.064)/.184);
    const hi=idx>=j;
    const x=offset+j*size,y=758-jump*13;
    if(hi){c.fillStyle='#102a9a';c.fillRect(x-size*.5-1,y-size*.57,size+2,size*1.14)}
    plain(c,w[j][1],x,y,size*.883,hi?light:black)
   }
  }
  rectangle(c,86,877,1360,93,'#e6ebed',false,5);
  for(let j=0;j<42;j++){if((j+1)/42>pct+.0001)continue;c.fillStyle=j<41?'#1235ad':red;c.fillRect(102+j*31.7,891,26,65)}
  rectangle(c,1518,872,312,110,steel,click<.5,6);
  const clarify=t>=105.15&&number<100;
  plain(c,clarify?'进一步澄清':number>=100?'完成':'取消',1671+7*click,922+8*click,clarify?51:55,ink);
  if(b>=23&&b<=29.8){
   for(let j=0;j<7;j++){c.fillStyle=j%2?navy:light;c.fillRect(680+88*(j+frac(b*.93)),422,48,6)}
  }
  dialog.update();
  const time=smooth(19.5,23.3,b);
  cloud.position.set(7.5-3.25*time+.56*Math.sin(b*1.43)*(1-smooth(28,30,b)),-4.3+2.08*time+.437*Math.cos(b*1.18)*(1-smooth(28,30,b)),.15+.24*(1-click));
  // The 99% stall gives way as soon as the user asks for a clarification.
  const hover=smooth(105.18,105.46,t)-smooth(107.31,107.59,t);
  const strike=smooth(106.86,107.18,t)-smooth(107.31,107.59,t);
  cloud.position.x=lerp(cloud.position.x,4.81,hover*.84);
  cloud.position.y=lerp(cloud.position.y,-2.65+.176*strike,hover);
  cloud.scale.setScalar(.98-click*.1);
 };
 return {draw:art,dispose:dialog.dispose};
}

export function createTransfer(renderer:T.WebGLRenderer):SetInstance {
 const s=new Studio(renderer),w=group(s.world),desk=group(w),sky=retroClouds(w);
 s.world.environmentIntensity=.46;s.key.position.set(-4.5,7,8.8);s.rim.position.set(3.7,3,8);
 const view=screen(s,desk,renderer),computer=computerWorld(s,w);
 const a=folder(s,desk,-1),b=folder(s,desk,1);
 const pageMap=texture(768,stampPage,960);
 const paper=new T.MeshStandardMaterial({map:pageMap,roughness:.83,side:T.DoubleSide});
 const ride=airmail(s,w,paper,g=>folder(s,g,1,true));
 const handoff=receipt(s,renderer);
 const files=Array.from({length:4},()=>mesh(desk,sheetBuffer(),paper));
 const ruby=dome(desk,s.dotPaint,[0,1,1],.168,36);
 const copies=Array.from({length:9},(_,i)=>{
  const clone=group(w);
  box(clone,s.ebony,[0,0,-.124],[11.95,6.44,.141],.036);
  box(clone,paint('#d2d3d5'),[0,0,0],[11.94,6.45,.139],.034);
  box(clone,flat(i%2?navy:'#2871cb'),[0,2.715,.069],[11.62,.642,.06],.018);
  box(clone,s.ivory,[5.47,2.735,.09],[.46,.441,.07],.01);
  weld(clone);return clone
 });
 const stock=paper.clone();
 stock.map=stock.emissiveMap=texture(768,c=>stampPage(c,true),960);
 const incoming=mesh(w,sheetBuffer(),stock),outgoing=mesh(w,sheetBuffer(),prospectus(2));
 const animateRain=rain(s,w,paper);
 function draw(f:FrameState){
  const {beat,kick,high}=f;
  const t=beat-232;
  const escape=smooth(30,34,t);
  sky.time.value=t*.089;sky.night.value=smooth(26,39,t);sky.rise.value=smooth(34,46,t);
  sky.market.value=smooth(108.22,109.36,f.t)*(1-smooth(111.48,112.82,f.t));
  sky.sunset.value=smooth(111.67,114.61,f.t);
  const windowMove=handoff.begin(f),opening=windowMove?.opening;
  animateRain(f);
  incoming.visible=t<1.76;outgoing.visible=t>=30;
  const flight=ride(t,!!windowMove);
  if(flight){
   computer(t,false);
   desk.visible=false;
   for(const o of copies)o.visible=false;
   if(!windowMove){s.draw(renderer,f);return}
   handoff.capture(f,flight.ball);
   flight.world.visible=false;
  }
  computer(t,true);
  // Leave the last letter in mid-flight. Its onward movement continues
  // in the glider shot, and the recipient catches it only after that ride.
  const boarding=t>=10&&(t<11.97||opening);
  const phase=boarding?.19*(t-10):frac(t/2);
  const drop=boarding?.55:0;
  const hold=smooth(21.4,22.05,t)-smooth(28.7,29.5,t);
  const p=lerp(phase,.57+.019*Math.sin(t*13),hold);

  // Pages repeat every two beats. Give the hinged covers time to trade
  // places across the loop instead of snapping shut in a single frame.
  const turn=t-2*Math.round(t/2);
  const reset=(t>1&&t<10.5)||t>29.5;
  const hinge=reset?p+((turn<0?0:1)-smooth(-.22,.22,turn)):p;
  a(t,1-hinge,high,!windowMove);b(t,hinge,high,!windowMove);
  desk.visible=t<34.01;
  if(desk.visible)view.draw(f);
  for(let j=0;j<files.length;j++){
   // Let trailing pages reach the receiver before reusing them. After
   // the glider ride only Dot's letter remains, completing at 100%.
   const g=files[j],lag=p-j*.043;
   const q=lag<0&&t>1&&t<10.8?1+lag:lag;
   g.visible=q>.001&&q<1&&(!j||t<12.5)&&t<30;
   if(!g.visible)continue;
   const h=4*q*(1-q);
   const x=lerp(-3.55,3.55,q),y=.62+(1.175-drop)*h-.062*j;
   const z=1.05+.818*h-j*.33;
   g.position.set(x,y,z);
   const size=(.5+.204*h)*(1-.106*j);
   g.scale.setScalar(size);g.rotation.set(-.36*Math.cos(PI*q)+.2,h*.3+q*TAU*(1-hold),.4-.85*q+.32*Math.sin(TAU*q));
   bend(g.geometry as T.PlaneGeometry,t*3.5+j*.44);
  }
  // Sheets loop, but the traveller only boards the last one. At 100% it
  // stays in the receiving folder as the next sheet lifts out of it.
  const ridePhase=t<10?0:t>=30?1:p;
  const loft=4*ridePhase*(1-ridePhase);
  const wait=smooth(4,4.52,t)*(1-smooth(9.62,10,t));
  const bob=.062*(1-Math.cos(Math.PI*t));
  const perch=smooth(4,4.52,t)*(1-smooth(9.97,10.22,t));
  const pocket=smooth(30,30.25,t);
  ruby.position.set(-3.53+7.06*ridePhase-.37*wait,.91+(1.24-drop)*loft+(.32+bob)*perch-.24*pocket,1.47+.79*loft-.43*pocket);
  // Bounce on the hinged lip three times before boarding the last sheet.
  if(t>4&&t<11.62){
   const hop=arc(frac((t+.5)/2)),spring=smooth(4.08,4.54,t)*(1-smooth(10.06,10.75,t));
   const lip=1.279-.037*smooth(5.5,7.5,t)+.013*smooth(7.5,9.5,t);
   const emerge=1-smooth(4,4.23,t);
   ruby.position.y=lerp(ruby.position.y,lip+.25*hop,spring)-.16*emerge;
   ruby.position.z+=.14*(1-smooth(4.15,4.5,t))+spring*(.08+.21*smooth(0,.48,hop))
     +.25*smooth(10.28,10.91,t)*(1-smooth(11.23,11.62,t))-.23*emerge;
  }
  // Give the sheet room to turn edge-on, before the ball drops into the receiving folder.
  ruby.position.y+=.26*smooth(28.69,28.98,t)*(1-smooth(29.12,29.35,t))
    +.049*smooth(29.2,29.36,t)*(1-smooth(29.43,29.65,t));
  ruby.visible=t>4;
  ruby.scale.setScalar((.86+.1*kick)*(1-smooth(30,31.7,t)));
  copies.forEach((o,j)=>{
   const progress=smooth(13+j*.59,14.75+j*.6,t)*(1-smooth(25+j*.33,27.4+j*.33,t));
   o.visible=progress>.001;
   o.position.set((-2.4+.284*j)*progress,(1.47-.17*j)*progress,-(10-j)*.26-.34);
   o.rotation.z=.039*(8-j)*progress+.013*Math.cos(.8*t-j);
  });
  if(incoming.visible){
   // Carry the five grey rules from the drum wipe into the desk's light.
   // The paper curls above the first sung line, then settles into its folder.
   const p=(1-smooth(-.014,.84,t))**2,match=1-smooth(.02,.52,t);
   const lift=.73*arc(smooth(.04,.50,t));
   incoming.position.set(-3.49*(1-p)+.31*match,.72*(1-p)+.02*match+lift,1.53+4.4*p-.73*smooth(1,1.72,t));
   incoming.scale.setScalar(.79+3.53*p**1.27);
   incoming.rotation.set(.45*arc(p)+.04*match,(-.42+.91*match)*p,-.753*p);
   stock.emissive.setRGB(.362*match,.355*match,.336*match);
   bend(incoming.geometry as T.PlaneGeometry,t*2.3);
  }else if(outgoing.visible){
   const lift=smooth(30.45,32.6,t);
   const depart=smooth(32.52,34.81,t);
   outgoing.position.set(3.54*(1-lift)-depart*4.76,.52+lift*.45+depart*3.62,.7+lift*2.22+depart*5.65);
   outgoing.scale.setScalar(.6+lift*2.3);outgoing.rotation.set(-.8*lift,depart*3.5+lift*.33,lift*.62+depart*2);
   bend(outgoing.geometry as T.PlaneGeometry,t*2.3);
  }
  const settle=1-.83*smooth(0,2,t)*(1-smooth(29.5,32,t));
  desk.position.set(.16*Math.sin(t*.77)*settle,.07*Math.cos(t*.43)*settle-escape*7,-escape*8);
  desk.rotation.set(-.072*Math.cos(t*.44)*settle+escape*1.14,.105*Math.sin(t*.5)*settle,.036*Math.sin(t*.75)*settle-escape*.71);
  let eye:XYZ=[0,0,9.66],atPoint:XYZ=[0,0,.35],roll=0,fov=43.3;
  if(t>=31.5){s.draw(renderer,f);return}
  const blur=.65,rush=kick*.07;
  if(t<12||opening){
   // One steady establishing shot, with an uninterrupted dolly towards the
   // sending folder. Keep the dolly and paper moving as the window opens.
   const z=1-smooth(0,4.4,t),u=smooth(3.5,12,t);
   eye=[.69*z-1.46*u,.38*z+.42*u,9.86-.96*z-.52*u];
   roll=-.087*z+.016*u;atPoint=[-.25*u,.04*u,.35];
  }else{
   const track=smooth(23.22,29.6,t);
   const pull=smooth(29.8,31.5,t);
   eye=lerp3([2.45,1.35,10.92],[-.72,.1,9.19],track);
   eye=lerp3(eye,[0,0,9.74],pull);
   atPoint=[.07,-.16*track*(1-pull),.2];fov=43+track*(1-pull)*1.46;
  }
  s.aim(eye,atPoint,fov,roll,blur,rush);
  if(windowMove)handoff.compose(ruby,windowMove);
  s.draw(renderer,f);
 }
 return {draw,dispose(){handoff.dispose();view.dispose();s.dispose()}}
}
