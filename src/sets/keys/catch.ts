import {suspension} from './suspension';
import {stroke,cloth} from './elastic';
import {perform} from '../../acting';
import {stadium} from './props';
import * as T from 'three';
import {fanfare} from '../vinyl/change';
import type {FrameState} from '../../types';
import {TAU,cue,beatAt,hash,ramp,smooth,pop,arc,lerp,frac} from '../../time';
import {Studio,group,mesh,box,ring,dome,cylinder,turn,weld,paint,print,texture,paper,annulus,flat,blue,red,milk,yellow,ink} from '../vinyl/studio';
import {backdrop,glints} from '../vinyl/accents';
import type {TypeCase} from './type';

const {sin,cos,PI,abs}=Math;
function target(){
  return texture(1024,c=>{
    paper(c,milk);
    annulus(c,red,440,111);annulus(c,ink,371,13);annulus(c,blue,335,29);
    annulus(c,blue,190,51);annulus(c,yellow,42,84);annulus(c,yellow,272,60);
    // Fine double weave and concentric stitching stay attached to the print.
    c.fillStyle='#08134616';
    for(let k=0;k<1000;k+=5){c.fillRect(k,0,1,1000);c.fillRect(0,k,1000,1)}
    c.setLineDash([5,4]);annulus(c,'#fcf3c5',466,2);annulus(c,'#33295480',388,2);
    c.setLineDash([]);c.translate(500,500);
    for(let i=0;i<96;i++){
      c.fillStyle=milk;c.fillRect(-4,-485,8,i%4===0?73:30);
      if(i%8===0){
        c.fillStyle=blue;c.beginPath();c.moveTo(-27,-293);c.lineTo(27,-293);c.lineTo(0,-251);c.fill();
      }
      c.rotate(TAU/96);
    }
  });
}

function trampoline(s:Studio,parent:T.Group){
  const base=group(parent), body=group(base);
  const {ultramarine:enamel,chrome,lacquer,ivory,ebony,canary,gold}=s;
  turn(body,enamel,0,0,[[3.65,-.87],[4.23,-.87],[4.45,-.38],[4.45,-.14],[4.36,-.03],[4.07,-.03],[4.07,-.87]],128);
  ring(body,chrome,[0,-.86,0],4.24,.09,128);
  ring(body,gold,[0,-.12,0],4.43,.07,128);
  ring(body,lacquer,[0,-.08,0],4.21,.204,144,18);
  ring(body,chrome,[0,-.021,0],4.03,.072,128);
  ring(body,ebony,[0,-.61,0],4.36,.079,128);
  weld(body);
  const rim=suspension(s,base);
  // Polar grid follows the 192 attachment samples of the webbing. UVs
  // stay with the fabric and the rings stretch under the same local load.
  const rings=46,radials=192;
  const plane=new T.BufferGeometry();
  const p=new T.BufferAttribute(new Float32Array((1+rings*radials)*3),3).setUsage(T.DynamicDrawUsage);
  const uv=[.5,.5],tri:number[]=[];
  const spokes=Array.from({length:radials},(_,k)=>[sin(k*TAU/radials),cos(k*TAU/radials)]);
  for(let j=0;j<rings;j++)for(let k=0;k<radials;k++){
   const [sx,sz]=spokes[k];
   uv.push(.5+.5*sx*(j+1)/rings,.5-.5*sz*(j+1)/rings);
   const i=1+j*radials+k,next=1+j*radials+(k+1)%radials;
   if(!j)tri.push(0,i,next);
   else tri.push(i-radials,i,next,next,next-radials,i-radials);
  }
  plane.setAttribute('position',p);plane.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  plane.setIndex(tri);
  const mat=print(target(),'#ffffff',.71);mat.side=T.DoubleSide;
  const shades=new T.BufferAttribute(new Float32Array((1+rings*radials)*3),3).setUsage(T.DynamicDrawUsage);
  plane.setAttribute('color',shades);mat.vertexColors=true;
  const skin=mesh(base,plane,mat);skin.frustumCulled=false;
  return (t:number,state:ReturnType<typeof stroke>)=>{
    const bed=cloth(t,state);
    rim(t,bed.edge);
    const contact=Math.exp(-Math.max(0,state.y-.673)*3.5);
    const vertex=(i:number,x:number,z:number)=>{
      const y=bed.height(x,z);
      const r2=(x-state.x)**2+(z-state.z)**2;
      const occlusion=contact*(.48*Math.exp(-2.63*r2)+.16*Math.exp(-r2*.48));
      const shade=1-.39*Math.max(0,-y)-occlusion;
      shades.setXYZ(i,shade,shade,Math.min(1.08,shade+.092*contact));
      p.setXYZ(i,x,y,z);
    };
    vertex(0,0,0);
    for(let k=0;k<radials;k++){
      const [sx,sz]=spokes[k],r=bed.edge(k*TAU/radials)[0];
      for(let j=0;j<rings;j++){
        const w=(j+1)/rings;
        const length=w*(3.09+(r-3.09)*w*w);
        const x=sx*length,z=sz*length;
        vertex(1+j*radials+k,x,z);
      }
    }
    shades.needsUpdate=true;p.needsUpdate=true;plane.computeVertexNormals();
  };
}

// Start on the same side as the overhead shot. Keep the open ends of
// the hoops with the lens, then meet the original brass shot exactly.
const heading=(u:number)=>(-2.96+2.37*u)*smooth(0,.89,u);

/** Open the front of each gate so the pilot looks through it on the way up. */
function launch(s:Studio,parent:T.Group){
  const base=group(parent);
  const rings=Array.from({length:5},(_,j)=>{
    const tube=group(base,0,0,0);
    const gap=.55;
    const band=group(tube);
    band.rotation.y=gap-PI/2;
    const length=TAU-2*gap;
    ring(band,s.gold,[0,0,0],1.657,.092,84,12,length);
    ring(band,j%2?s.ultramarine:s.lacquer,[0,-.16,0],1.69,.074,84,10,length);
    ring(band,s.chrome,[0,.148,0],1.743,.037,84,10,length);
    for(let i=1;i<12;i++){
      const a=PI/2+gap+length*i/12;
      const tick=group(tube,1.812*cos(a),0,1.812*sin(a));
      tick.rotation.y=-a;
      box(tick,i%3===0?s.canary:s.ivory,[0,0,0],[i%3===0?.29:.21,.088,.156],.036,1);
    }
    for(const sign of [-1,1]){
      const cap=group(tube,sign*1.69*sin(gap),-.009,1.69*cos(gap));
      cylinder(cap,s.chrome,[0,0,0],.134,.426,24);
      cylinder(cap,s.ebony,[0,.198,0],.143,.054,24);
      dome(cap,j%2?s.canary:s.ivory,[0,.236,0],.115,16);
    }
    return weld(tube);
  });
  const flare=group(base);
  const lip=paint('#ffc167',.19,.9);
  lip.side=T.DoubleSide;
  turn(flare,lip,0,0,[[.21,-2.24],[.29,-1.63],[.38,-1.14],[.49,-.83],[.63,-.57],[.83,-.36],[1.06,-.207],[1.34,-.084],[1.58,0]],96);
  ring(flare,s.gold,[0,0,0],1.59,.077,112,12);
  cylinder(flare,s.ebony,[0,-1.51,0],.301,.083);
  cylinder(flare,s.lacquer,[0,-2.255,0],.295,.93);
  for(const y of [-1.8,-2.48,-2.66])ring(flare,s.chrome,[0,y,0],.31,.049);
  weld(flare);
  return (b:number)=>{
    base.visible=b>=31.85;
    const caught=smooth(34.76,35.76,b);
    const retract=smooth(35.43,36,b);
    // Bring the brass bell up from beneath the marble. Expanding it at its
    // final height would draw a small gold ring across the pilot's eyes.
    flare.position.y=lerp(18.36,20.28,caught)-1.25*retract;
    flare.visible=b>34.76;
    flare.scale.setScalar(caught*1.237*(1-retract));
    rings.forEach((m,j)=>{
      const t=b-31.85-j*.39;
      m.position.y=4+j*3.58+caught*(.23*j-1.8)-12.3*smooth(35.18+.026*j,35.92,b);
      const pan=heading(ramp(32,36,b));
      m.rotation.set(.25*sin(j+b*1.02),pan+.13*sin(b*2+j),.15*cos(j+b),'YXZ');
      m.scale.setScalar(pop(ramp(0,.54,t))+.91*smooth(.63,1.64,t));
    });
  };
}

export function makeCatch(s:Studio,type:TypeCase){
  const stage=group(s.world), sky=backdrop(stage), flash=glints(stage,9);
  const seats=group(stage),venue=stadium(s,seats);
  const skyBlue=new T.Color('#2337f5'),skyLight=new T.Color('#419dfb');
  const skyRed=new T.Color('#ff431f'),skyGold=new T.Color('#ffac38'),tint=new T.Color();
  const set=trampoline(s,stage), hoops=launch(s,stage);
  const ball=dome(stage,s.dotPaint,[0,0,0],.673,80);
  const line=type.line(stage,'稳稳地接住你',s.ivory,s.ebony);
  const hit=line.chars.map((_,i)=>beatAt(cue(4,i)));
  const lemon=paint('#ffdd16',.29,.071), white=paint('#fff9e7',.25,.06);
  line.chars.forEach((obj,i)=>{obj.material=[i===2?white:i<2?lemon:white,s.ebony]});
  const dots=Array.from({length:58},(_,j)=>{
    const m=[s.ivory,s.canary,s.ultramarine,s.lacquer,s.gold][j%5];
    const obj=j%4===0?dome(stage,m,[0,0,0],.125,12):box(stage,m,[0,0,0],[.112,.289,.033],0);obj.castShadow=false;
    return obj;
  });
  const bgColor=new T.Color(blue);
  const tmp=new T.Vector3();
  function draw(f:FrameState){
    const b=f.beat, impulse=f.kick*.34+.64*(1-frac(b))**3, u=ramp(32,36,b);
    const state=stroke(f.t),{x,y,z,lift,stretch}=state;
    s.key.position.set(-4,10+lift,5);
    s.key.target.position.set(0,lift,0);
    s.world.background=bgColor;
    ball.position.set(x,y,z);
    // The portrait rig applies its own stretch during rendering. Compensate
    // it here to keep the coupled silhouette and the fabric in contact.
    const local=stretch/perform(f.t,b).stretch;
    ball.scale.set(1/Math.sqrt(local),local,1/Math.sqrt(local));
    set(f.t,state);hoops(b);venue(b);
    seats.position.y=-14*smooth(31.24,32,b);
    const liftTitle=smooth(27.77,29.27,b);
    line.root.visible=b<32&&f.captions!==false;
    line.chars.forEach((obj,i)=>{
      const q=ramp(hit[i]-.178,hit[i]+.438,b),v=pop(q),a=(i-2.5)*.38;
      obj.visible=q>0;
      const kick=.16*arc(frac(b*.52-i*.066));
      const leave=smooth(31.44+i*.061,32.06+i*.061,b);
      obj.position.set(lerp((i-2.5)*1.73,4.87*sin(a),liftTitle),
        lerp(3.07+.438*cos(a*1.9),.464,liftTitle)+.754*arc(liftTitle)+kick-2.21*(1-v)-2.0*leave,
        lerp(-.65,-4.98*cos(a),liftTitle)-.855*arc(liftTitle));
      obj.rotation.set(-.289-liftTitle*1.16,-1.291*(1-v),lerp(-a*.174,-a,liftTitle)-.93*leave);
      const size=1.652*v*(1+.05*impulse)*(1-leave);
      obj.scale.set(size,size*(1+.063*sin(i+b*2.5)),size*1.4);
    });
    const angle=heading(u),cx=cos(angle),sx=sin(angle);
    const keepClear=smooth(31.9,32.82,b);
    dots.forEach((obj,i)=>{
      const t=frac(hash(i)+b*.216);
      const a=i*TAU/58+b*.38;
      const r=4.91+2.95*hash(i+427)+1.67*arc(t);
      const px=r*cos(a),py=lift+2+6*(1-2*t);
      const away=(1-smooth(4.65,6.11,abs(px)))*(1-keepClear);
      const pz=lerp(r*sin(a)*.689-2,-6.5,away);
      // Keep the confetti clear of the launch lane as the camera turns.
      const clear=keepClear*(1-smooth(1.3,2.66,abs(px*cx-pz*sx)))*Math.max(0,px*sx+pz*cx+1);
      obj.position.set(px-clear*sx,py,pz-clear*cx);
      obj.rotation.set(a*4,b*2+i,t*16);
      obj.scale.setScalar(arc(t)*(1.156+impulse*.456)*(1-smooth(35.38,35.93,b)));
    });
    for(let i=0;i<9;i++){
      const a=i*TAU/9+.34*b;
      flash(i,tmp.set(4.39*sin(a),.14,4.39*cos(a)),b,1.63);
    }
    const warm=smooth(31.14,32.22,b);
    sky('#'+tint.lerpColors(skyBlue,skyRed,warm).getHexString(),
      '#'+tint.lerpColors(skyLight,skyGold,warm).getHexString(),.03*b*warm,.107*warm,lerp(.035,.114,warm),0,0,smooth(fanfare,35.98,b));
    if(b<27.85){
      // Carry both dolly paths through the cut between impacts.
      // Their tangents match the original shots at the ends of the handoff.
      const cut=25.4, handoff=smooth(cut-1.08,cut+1.08,b);
      const q=Math.max(0,(b-23.784)/(cut-23.784)), r=(b-cut)/(27.85-cut);
      const blend=(a:number,z:number)=>handoff===0?a:handoff===1?z:lerp(a,z,handoff);
      const entry=1-smooth(9.86,10.38,f.t);
      const catchDown=1-smooth(9.88,10.072,f.t);
      s.aim([blend(-4.008+q*3.85,3.56-5.59*r),blend(3.89+q*.92,5.521-.65*r),blend(6.37+q*1.28,8.41+r*.721)],
        [blend(-3.06+1.13*q,0)+1.37*entry-.36*catchDown,blend(2.017,1.92)-.935*catchDown-.32*entry,0],
        blend(43.22-1.328*impulse,44-1.57*impulse),blend(-.158+.255*q,.161-.273*r),blend(1.11,1.174),blend(.21,.084)*impulse);
    }else if(b<31.04){
      const v=smooth(27.85,29.45,b),q=ramp(27.85,32,b);
      const a=.017*sin(q*TAU);
      s.aim([lerp(-2.03,2.15*sin(a),v),lerp(4.871,12.65+.86*q,v)+.215*arc(v),lerp(9.131,.39,v)],[0,1.92-v*1.59+.19*arc(v),-1.04*v-.27*arc(v)],
        44+v*5+1.28*arc(v)-impulse,-.112*(1-v)+.158*sin(q*TAU),.92,.185*arc(v));
    }else{
      // Crane down along an arc around the last landing. An angular blend
      // keeps the lens outside the rim and avoids crossing the vertical.
      const q=ramp(27.85,32,b),drop=smooth(31.04,32.26,b);
      const startX=2.15*sin(.017*sin(q*TAU)),startY=12.65+.86*q-.33;
      const forward=Math.hypot(startX,1.43),dist=5.85+7.72*u;
      const focusY=y-1.793*u+.193*(1-smooth(0,.19,u));
      const h=y+1.11+2.78*sin(PI*u)+3.25*u-focusY;
      const pitch=lerp(Math.atan2(startY,forward),Math.atan2(h,dist),drop);
      const yaw=lerp(Math.atan2(startX,1.43),heading(u),drop);
      const radius=lerp(Math.hypot(startY,forward),Math.hypot(h,dist),drop);
      const d=radius*cos(pitch),cy=lerp(.33,focusY,drop),cz=-1.04*(1-drop);
      s.aim([sin(yaw)*d,cy+radius*sin(pitch),cz+cos(yaw)*d],[0,cy,cz],
        49-(1+.04*drop)*impulse,lerp(.158*sin(q*TAU),.253*sin(TAU*u)-.22*u,drop),
        lerp(.92,1.33,drop),drop*(.126*impulse+.36*arc(u)),[0,lerp(cy,y,drop),cz]);
    }
  }
  return {stage,draw,ball};
}
