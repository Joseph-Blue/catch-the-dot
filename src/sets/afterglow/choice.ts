// A lyric is sampled from three paths. The vocabulary is real, the distributions
// are keyframed for this film. No inference, random sampling or network requests.
import * as T from 'three';
import {V, rng, ease, lerp, progress} from './helpers';
import {makeBeacon} from './beacon';
import {font,at,spark,type Ctx} from '../../art/draw';
import tokens from '../../data/token-map.json';
import {spoken} from '../../acting/tokens';
import {distribution,gates,type Candidate} from '../../acting/sampling';

type Word=keyof typeof tokens.candidates;
type Layout={
  start:number, leave:number, arrive:number, sing:number, out:number, line:65|76|78, word:number,
  paths:[Word,Word,Word],initial?:[number,number,number]
};
// Pin every suggestion to a physical lamp, independently of its rank.
// Derive the printed IDs and weights from the same score as the lyric.
function prepare(cue:Layout){
  const {options,text,id,rule}=spoken[cue.line][cue.word];
  const ids=cue.paths.map(w=>tokens.candidates[w].map(p=>p.id).join('+'));
  const final=cue.paths.map(w=>{
    const option=options.find(([name])=>name===w);
    if(!option||tokens.candidates[w].map(p=>p.text).join('')!==w)
      throw Error('Invalid beacon at '+cue.start+' / '+w);
    return option[1];
  });
  if(new Set(cue.paths).size!==3||cue.paths[1]!==text||ids[1]!==id)
    throw Error('Invalid token choice at '+cue.start);
  return {...cue,ids,rule,final,initial:cue.initial??final};
}
type Cue=ReturnType<typeof prepare>;
// The water and moon reveals belong to the pauses between sentences.
// Mid-phrase, the instant 在 is sung the beacons take over its three rows.
const atSea=spoken[65][0],inFlight=spoken[76],byMoon=spoken[78][0];
export const beaconCues:readonly Cue[]=[
  prepare({start:213.47,leave:215.51,arrive:atSea.start,sing:atSea.start,out:216.03,line:65,word:0,paths:['谢谢','没关系','抱歉']}),
  prepare({start:inFlight[2].start,leave:240.94,arrive:inFlight[3].start,sing:inFlight[3].start,out:241.48,line:76,word:3,paths:['想','等','陪'],initial:[51,31,18]}),
  prepare({start:250.84,leave:252.78,arrive:253.2,sing:byMoon.start,out:253.26,line:78,word:0,paths:['抱歉','我','再见']})
];
// Camera slots never reorder. On the water one cut severs both high
// choices. Under the moon the two rejected answers go dark in sequence.
function rejectTime(c:Cue,index:number){
  const at=c.line===65?gates.xtc:index===0?gates.apology:gates.farewell;
  return lerp(c.start,c.leave,at);
}
const blue='#bbebff', gold='#ffdf98';
function spray(index:number){
  const n=680,random=rng(index*22+113);
  const g=new T.BufferGeometry(),a=new Float32Array(n*3);
  for(let j=0;j<n;j++){a[j*3]=random();a[j*3+1]=random();a[j*3+2]=random()}
  g.setAttribute('position',new T.BufferAttribute(a,3));
  const u={home:{value:V()},waypoint:{value:V()},control:{value:V()},level:{value:0},
    heat:{value:0},time:{value:0},wave:{value:0},fade:{value:0},height:{value:0},size:{value:0}};
  const dust=new T.Points(g,new T.ShaderMaterial({
    uniforms:u,transparent:true,depthWrite:false,blending:T.AdditiveBlending,
    vertexShader:`
    uniform vec3 home,waypoint,control;
    uniform float time,level,heat,wave,fade,height,size;
    varying vec3 light;
    void main(){
      float seed=position.z;
      float x=fract(position.x+time*(.35+seed*.085));
      float a=(seed+x*2.2)*6.283185+time*3.;
      float k=sin(x*3.14159);
      vec3 p=mix(mix(home,control,x),mix(control,waypoint,x),x);
      float fuzz=.011+.16*pow(position.y,5.);
      p+=vec3(cos(a),sin(a),sin(a+time))*k*fuzz*size;
      vec4 clip=projectionMatrix*viewMatrix*vec4(p,1.);
      float travelling=exp2(-pow(abs(x-wave),2.)*176.);
      float peak=pow(seed,8.);
      float gain=(.48+level)*(.045+.6*peak)+travelling*.76;
      light=mix(vec3(.24,.66,1.05),vec3(1.85,.81,.19),heat)*gain*fade;
      light*=smoothstep(.0,.15,x)*(1.-smoothstep(wave,wave+.14,x));
      gl_PointSize=max(1.,(.017+.073*peak+.066*travelling)*height*size/clip.w);
      gl_Position=clip;
    }`,fragmentShader:`
    varying vec3 light;
    void main(){
      vec2 p=gl_PointCoord*2.-1.;
      gl_FragColor=vec4(light*exp2(-9.*dot(p,p)),1.);
    }`
  }));
  dust.frustumCulled=false;
  return {dust,u};
}
export function choices(){
  const group=new T.Group(),boats=[V(1.58,0,-3.83),V(3.45,0,-1.57),V(3.56,0,.92)];
  const moon=[V(-6.12,0,-.22),V(-4.28,0,.59),V(-2.83,0,.02)];
  const lights=[0,1,2].map(i=>{
    const beacon=makeBeacon(),trail=spray(i);
    group.add(beacon.object,trail.dust);
    return {beacon,...trail,pt:V(),weight:0,alpha:0,lock:0,reason:null as Candidate['reason']};
  });
  let cue:Cue|undefined;
  function direct(t:number,camera:T.PerspectiveCamera,ball:T.Vector3,h:number){
    cue=beaconCues.find(c=>t>=c.start&&t<c.out);
    group.visible=!!cue;
    if(!cue)return;
    const space=cue.line===76,water=cue.line===65;
    const a=t-cue.start,phase=progress(cue.start,cue.leave,t);
    const {initial,final}=cue;
    const w=initial.map((v,i)=>Math.round(lerp(v,final[i],ease(.13,.31,a))));
    w[1]=100-w[0]-w[2];
    const shares=distribution(cue.paths.map((word,i)=>[word,w[i]]),cue.rule,phase);
    const d=camera.position.distanceTo(ball);
    const lock=space?ease(cue.leave-.20,cue.leave,t):ease(0,.21,t-rejectTime(cue,2));
    const rejected=ease(cue.leave-(water?.03:.055),cue.leave+(water?.20:.08),t);
    const camRight=V(1,0,0).applyQuaternion(camera.quaternion);
    const camUp=V(0,1,0).applyQuaternion(camera.quaternion);
    const dim=ease(cue.out-(space?.39:.19),cue.out,t);
    for(let i=0;i<3;i++){
      const light=lights[i],{beacon,u}=light,body=beacon.object;
      // Type is readable immediately. Only the brass rings and their rays
      // unfold, so no row is hidden behind the stagger of another beacon.
      const arrive=space?ease(-.045,.138,a-i*.018):ease(-.064,.326,a-i*.043);
      const selected=i===1;
      light.reason=shares[i].reason;
      light.weight=shares[i].percent??0;
      light.alpha=(1-dim)*(selected?1:1-rejected);light.lock=selected?lock:0;
      const life=arrive*light.alpha;
      const scale=space?d*.047:water?.51:.422;
      const extinguish=!space&&light.reason?ease(0,.21,t-rejectTime(cue,i)):0;
      // The strongest light gets a head start before XTC reverses it.
      const lead=water&&i===0?.17*ease(.18,.54,a)*(1-extinguish):0;
      const surge=space?0:light.lock*(1-light.lock);
      body.scale.setScalar(Math.max(.0001,scale*life*(1+lead+.12*light.lock+.19*surge-.12*extinguish)));
      if(space){
        const angle=[2.85,.23,-.44][i]+.092*(t-240.3);
        body.position.copy(ball).addScaledVector(camRight,Math.cos(angle)*d*.422).addScaledVector(camUp,d*Math.sin(angle)*.391);
        body.quaternion.copy(camera.quaternion);body.rotateX(.93);body.rotateY(t*1.1+i);
      }else{
        body.quaternion.identity();
        body.position.copy((water?boats:moon)[i]);body.position.y=.017*Math.cos(t*1.9+i*3.);
      }
      beacon.update(t+i*.72,light.weight*.01,light.lock,light.reason!==null);
      light.pt.copy(body.position).project(camera);
      const tip=V(0,.89*body.scale.x,0).applyQuaternion(body.quaternion).add(body.position);
      u.home.value.copy(ball);u.waypoint.value.copy(tip);
      u.control.value.copy(tip).lerp(ball,.5).addScaledVector(camUp,(i-1)*(space?.15*d:.55)+(space?0:water?1.19:.89));
      u.time.value=a;u.level.value=light.weight*.01;u.heat.value=light.lock;
      u.wave.value=space?1.09*ease(0,.19,a-.018*i):1.09*ease(0,.59,a-.064*i)*(1-extinguish);
      u.height.value=h;u.size.value=space?d*.113:1;
      u.fade.value=life*(space?(light.reason?0:4.4):4.1*(1-extinguish));
    }
  }
  // The selected phrase flies intact. Its characters land together on the
  // syllable, except for 我, which hangs over the cut to the moonlit closeup.
  function deliver(c:Ctx,key:Cue,t:number,px:number,py:number){
    const space=key.line===76,water=key.line===65;
    // Share the optical centre of the first three glyphs with seaLyrics.
    const waterGap=77*1.18;
    const dx=water?960-(3*waterGap+77*.48)/2:space?1159:212,dy=water?242:space?900:482;
    // The short flight of 等 has just fifteen frames to cross the sky.
    // Ramp in and out, keeping its middle travel below one glyph per frame.
    const u=progress(key.leave,key.arrive,t),ramp=.15;
    const travel=(x:number)=>x*x/(2*ramp*(1-ramp));
    const q=!space?ease(0,1,u):u<ramp?travel(u):u>1-ramp?1-travel(1-u):(u-ramp*.5)/(1-ramp);
    const path=(a:number)=>{
      const bend=Math.sin(Math.PI*a);
      return [lerp(px,dx,a)+bend*(space?91:-95),lerp(py,dy,a)+bend*(space?69:-142)] as const;
    };
    const [x,y]=path(q);
    const flight=Math.sin(Math.PI*q),size=lerp(68,water?77:space?101:79,q)+flight*19;
    const scale=c.canvas.width/1920;
    if(flight>.001){
      c.save();c.globalCompositeOperation='lighter';
      c.shadowColor='#ff7419';c.shadowBlur=11*scale;
      for(let j=1;j<51;j++){
        const v=1-j/51,b=q-(1-v)*.41;
        if(b<=0)break;
        const [sx,sy]=path(b);
        c.globalAlpha=v*.84*flight;
        c.fillStyle=j%3?'#ffac70':'#ffffae';
        c.beginPath();c.arc(sx,sy,1+3.6*v,0,2*Math.PI);c.fill();
      }
      c.restore();
    }
    at(c,x,y,(space?.12:-.09)*flight);
    c.textBaseline='alphabetic';c.textAlign='center';c.font=font(size,'Page');
    c.strokeStyle='#1f1737';c.lineWidth=4;c.lineJoin='round';
    c.shadowColor='#170c29';c.shadowBlur=12*scale;
    const text=key.paths[1],pitch=water?lerp(63*1.08,waterGap,q):0;
    const start=-(text.length-1)*pitch*.5;
    for(let j=0;j<text.length;j++)c.strokeText(text[j],start+j*pitch,size*.366);
    c.fillStyle='#fff1b9';
    c.shadowColor='#ffac43';c.shadowBlur=(9+12*flight)*scale;
    for(let j=0;j<text.length;j++)c.fillText(text[j],start+j*pitch,size*.366);
    spark(c,-start+size*.57,-size*.42,13*flight,'#ffeda0',q*1.7);
    c.restore();
  }
  function labels(c:Ctx,t:number){
    const key=beaconCues.find(k=>t>=k.start&&t<Math.max(k.sing,k.out));
    if(!key)return;
    const space=key.line===76,water=key.line===65;
    // Lift the moon labels into the space vacated by their IDs, so the
    // returning golden trail never runs through the farewell.
    const moon=key.line===78;
    const lift=moon?ease(key.start+.12,rejectTime(key,0),t):0;
    const strike=ease(key.leave-.10,key.leave+.045,t);
    const release=key.leave+(space?.032:.048);
    c.save();
    c.textBaseline='middle';c.textAlign=water?'left':'center';
    c.shadowColor='#0f0d28';c.shadowBlur=9*c.canvas.width/1920;
    let px=0,py=0;
    if(cue)for(let i=0;i<3;i++){
      const {pt,alpha:visibility,weight,lock,reason}=lights[i];
      const filtered=reason!==null;
      // Keep the flight origin valid while the selected lamp dims underneath.
      if(i!==1&&visibility<.02)continue;
      const word=key.paths[i],id=key.ids[i];
      const cross=space?strike:filtered?ease(0,.165,t-rejectTime(key,i)):0;
      const x=(pt.x+1)*960,y=(1-pt.y)*540;
      const tx=water?x+106:space?x+(i===0?-126:126):x;
      // Clear the top edge while the overhead camera settles onto the boat.
      const ty=water?y-30+36*(1-ease(140,220,y)):space?y-29:y-235-(i===2?58:34)*lift;
      const selected=i===1,zoom=1+.08*lock;
      if(selected){
        px=water?tx+31.5*word.length*zoom:tx;py=ty-8*zoom;
        if(t>=release)continue;
      }
      at(c,tx,ty,0,zoom);
      c.globalAlpha=visibility*(selected ? 1-ease(key.leave,release,t) : 1-.32*strike);
      c.save();c.shadowColor='transparent';
      const halo=c.createRadialGradient(water?45:0,0,10,water?45:0,0,space?148:120);
      halo.addColorStop(0,space?'#080926e8':'#0809266f');halo.addColorStop(1,'#0b0f3000');
      c.fillStyle=halo;c.fillRect(-180,-180,360,360);c.restore();
      const tone=filtered?(space?'#acabb2':'#c9c5d5'):lock>.36?gold:blue;
      if(lift<1){
        c.save();c.globalAlpha*=1-lift;
        c.fillStyle=tone;
        c.font=font(id.length>7?23:26,'mono');c.fillText('#'+id,0,-67-9*lift);
        c.restore();
      }
      c.font=font(63,'Page');
      if(!selected||t<key.leave){
        c.fillStyle=filtered?tone:lock>.36?'#fff0bb':'#fffaff';c.fillText(word,0,-8);
      }
      if(!selected&&cross>0){
        const w=c.measureText(word).width+16;
        const start=water?-8:-w*.5,tip=start+w*cross;
        c.fillStyle=tone;c.fillRect(start,-9,w*cross,2.6);
        if(cross<1&&!space)spark(c,tip,-8,10*Math.sin(Math.PI*cross),'#fff1ce',cross*.42);
      }
      // Retire the whole distribution together as the selected token flies.
      // Keeping a lone percentage behind would display a partial total.
      if(t<key.leave){
        c.fillStyle=tone;
        if(reason){
          c.font=font(space?26:36,'Page');
          c.lineWidth=3.5;c.lineJoin='round';c.strokeStyle='#100e24e6';
          const wide=moon?252:water?172:154;
          c.strokeText(reason,0,54,wide);
          c.fillText(reason,0,54,wide);
        }else{
          c.font=font(39,'mono');c.fillText(weight+'%',0,55);
          const left=water?0:-50,width=water?152:100;
          c.globalAlpha*=moon?1-ease(rejectTime(key,0),rejectTime(key,2),t):1;
          c.fillStyle='#bdeaff42';c.fillRect(left,86,width,4);
          c.fillStyle=tone;c.fillRect(left,86,weight*width/100,4);
        }
      }
      c.restore();
    }
    if(t>=key.leave&&t<key.sing)deliver(c,key,t,px,py);
    c.restore();
  }
  return {group,direct,labels};
}
