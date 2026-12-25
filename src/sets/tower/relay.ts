import * as T from 'three';
import type {FrameState} from '../../types';
import {smooth} from '../../time';
import {makeHolo} from '../defense/holo';
import {box,cylinder,dome,flat,group,ring,weld} from '../vinyl/studio';
import {bar,Paints} from './world';

// The bright sky whites out additive rays. A second, coloured fan gives
// the projection a visible edge even when it passes in front of a cloud.
function daylight(page:ReturnType<typeof makeHolo>,warm:boolean){
 const energy={value:0},seconds={value:0};
 const material=new T.ShaderMaterial({
  uniforms:{energy,seconds,hue:{value:new T.Color(warm?'#ff7322':'#007ffe')}},
  transparent:true,depthWrite:false,
  vertexShader:`varying vec2 st;
   void main(){st=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:`varying vec2 st;
   uniform float energy,seconds; uniform vec3 hue;
   void main(){
    float u=(st.x-.5)/(.024+.445*st.y);
    float rim=1.-smoothstep(.95,1.,abs(u));
    float reed=.5+.5*cos(u*25.13+seconds*.9);
    float pulse=exp(-abs(u-.77*sin(seconds*2.51))*37.);
    float stripe=.38+.22*abs(u)+.19*reed+.20*pulse;
    vec3 tint=mix(hue,vec3(1.),.71*pulse+.38*exp(-st.y*11.));
    gl_FragColor=vec4(tint,energy*rim*stripe);
    #include <colorspace_fragment>
   }`
 });
 const fan=new T.Mesh(new T.PlaneGeometry(1,.095),material);
 fan.position.set(0,-.5*(page.height+.095),-.008);
 fan.renderOrder=1;
 page.root.add(fan);
 return (t:number,open:number)=>{
  fan.scale.x=.02+.98*smooth(0,.44,open);
  seconds.value=t;
  energy.value=smooth(0,.22,open);
 };
}

// Emitters are fixed to the local gravity of each city. The existing 180°
// rollover carries the first out of sight and brings up its counterargument.
function beacon(mount:T.Group,m:Paints,rebuttal:boolean){
 const base=group(mount);
 const shell=group(base);
 const trim=rebuttal?m.canary:m.aqua;
 cylinder(shell,m.black,[0,-.153,0],.323,.133,24);
 cylinder(shell,trim,[0,-.116,0],.329,.054,24);
 cylinder(shell,m.chrome,[0,-.056,0],.283,.084,24);
 ring(shell,m.black,[0,-.027,0],.208,.035,32,8);
 for(const x of [-.36,.36]){
  box(shell,m.steel,[x,-.124,0],[.102,.139,.216],.017,1);
  box(shell,trim,[x,-.045,0],[.098,.036,.164],.015,1);
 }
 weld(shell);
 const light=flat(rebuttal?'#ffcc46':'#48fbff');
 cylinder(base,light,[0,-.075,0],.318,.038,24);
 const lens=dome(base,light,[0,-.019,0],.18,24);
 lens.scale.y=.23;
 const page=makeHolo(base,rebuttal
  ?{lines:['但同样也没有充分证据','表明我不能。'],id:'01',focus:'不能',tone:'amber'}
  :{lines:['目前尚无充分证据表明','我能够稳稳地接住你。'],id:'01',focus:'接住你',tone:'cyan'});
 const width=rebuttal?4.32:6.16;
 page.root.scale.setScalar(width);
 page.root.position.y=width*(page.height*.5+.095);
 page.root.rotation.y=rebuttal?-.315:.32;
 const beam=daylight(page,rebuttal);
 return (f:FrameState,open:number)=>{
  light.color.setScalar(.09).lerp(trim.color,open).multiplyScalar(1+open*2.2).addScalar(.48*open);
  beam(f.t,open);
  page.update(f,open);
 };
}

export function cityRelay(blue:T.Group,crane:T.Group,m:Paints){
 // The green villa to the left is one street behind the action. Its mast
 // extends by three nested strokes and keeps the beam clear of the rooftops.
 const mast=group(blue,-5.61,-.946,-3.97);
 const head=group(mast);
 const arm=group(head);
 cylinder(arm,m.navy,[0,-.357,0],.223,.211,20);
 box(arm,m.chrome,[0,-.29,.499],[.274,.151,1.248],.041,1);
 box(arm,m.canary,[0,-.258,.555],[.296,.069,1.191],.022,1);
 bar(arm,m.navy,[0,-.464,.091],[0,-.308,.833],.064);
 weld(arm);
 const sleeves=[m.cobalt,m.steel,m.aqua].map((paint,i)=>{
  const rod=cylinder(mast,paint,[0,0,0],.19-.039*i,1,16);
  const collar=cylinder(mast,i===0?m.canary:m.navy,[0,0,0],.215-.039*i,.086,16);
  return {rod,collar};
 });
 const claim=beacon(group(head,0,0,1.07),m,false);

 // The second source is bolted to the orange crane's forward upright. The
 // stay and projector both leave with the retracting crane, never the camera.
 const bracket=group(crane,5.14,2.31,1.23);
 const stay=group(bracket);
 box(stay,m.black,[.12,-.521,-.8],[.26,.748,.203],.025,1);
 box(stay,m.orange,[.052,-.25,-.39],[.409,.152,1.133],.046,1);
 box(stay,m.canary,[.052,-.235,-.39],[.416,.063,1.107],.021,1);
 bar(stay,m.chrome,[.12,-.812,-.8],[0,-.296,0],.066,12);
 weld(stay);
 const answer=beacon(bracket,m,true);

 return (f:FrameState)=>{
  const b=f.beat;
  const release=smooth(120.04,120.61,b)*(1-smooth(127.73,128.77,b));
  mast.visible=release>0;
  const lift=2.82*smooth(121.56,126,b);
  const height=(.553+lift)*release;
  head.position.y=height;
  head.scale.setScalar(release);
  for(const [i,{rod,collar}] of sleeves.entries()){
   const reach=(height-.315*release)/3;
   rod.position.y=(i+.5)*reach;
   rod.scale.set(release,reach+.013*release,release);
   collar.position.y=(i+1)*reach;
   collar.scale.setScalar(release);
  }
  claim(f,smooth(120.46,121.05,b)*(1-smooth(125.99,126.60,b)));
  answer(f,smooth(129.47,129.91,b)*(1-smooth(133.72,134.21,b)));
 };
}
