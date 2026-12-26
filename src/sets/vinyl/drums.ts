import * as T from 'three';
import type {FrameState} from '../../types';
import {hornIn} from './relay';
import {drumLight} from './drumLight';
import {drumFill,fillClock,fillView} from './fill';
import {opera} from './opera';
import {glints} from './accents';
import {
  Studio,type XYZ,PI,TAU,sin,cos,exp,abs,pow,max,min,sat,frac,floor,mix,range,smooth,ease,lerp3,
  ink,blue,red,milk,yellow,mint,seed,group,mesh,box,ring,dome,cylinder,circle,tube,turn,weld,
  paint,print,texture,paper,annulus,flat,
} from './studio';

const count=10, step=TAU/count, radius=4.41;
// Round off the two ends of the crane move. The pan keeps travelling
// as the boom lifts, and the low dolly starts before the boom settles.
function hinge(d:number){
  return d<=-1?0:d>=1?d:.25*(1+d)**2;
}

function followDrums(s:Studio,b:number,hit:number,lift:number,amount:number,dot:XYZ){
  const pan=(b-192-hinge(b-196))/4,dolly=hinge(b-200)/4;
  const turn=smooth(range(b,195,201)),over=sin(PI*turn);
  const angle=-.944+1.646*pan;
  const eye=lerp3([5.38*sin(angle),2.15+1.496*pan,radius+5.38*cos(angle)],
    [-3.12+.431*dolly,.934+1.978*dolly,6.24],turn);
  eye[1]+=4.25*over;
  const handoff=1-smooth(range(b,192.03,193.54));
  // The aim follows the rhythm, not every bump in the drum skin.
  const rise=mix(lift,.55+.78*sin(PI*b)**2,amount);
  const at:XYZ=[mix(.875*handoff,.15,turn),
    mix(.284+.11*rise*amount,.741+.13*rise,turn)+.22*over,
    radius-.209*(1-turn)-.52*over];
  const fov=mix(43-1.34*hit*(1-amount),49+3*sin(dolly*PI),turn)+4.6*over;
  s.aim(eye,at,fov,mix(.337-.596*pan,-.193+.429*dolly,turn),
    mix(1.56,2.03,turn),mix(.118,.114,turn)*hit*(1-amount),lerp3(at,dot,amount));
}

function band(a:string,b:string){
  const map=texture(1536,c=>{
    paper(c,a);
    for(let i=0;i<20;i++){
      c.fillStyle=i%2===0?b:milk;
      c.beginPath();
      c.moveTo(i*50,128); c.lineTo(i*50+50,128); c.lineTo(i*50+25,465);
      c.closePath(); c.fill();
      c.beginPath();
      c.moveTo(i*50,872); c.lineTo(i*50+50,872); c.lineTo(i*50+25,535);
      c.closePath(); c.fill();
    }
    c.fillStyle=ink;
    c.fillRect(0,100,1000,33); c.fillRect(0,872,1000,33);
    c.fillStyle=b;
    c.fillRect(0,475,1000,50);
  },384);
  return print(map,'#ffffff',.24);
}

function skin(){
  const inked=texture(768,c=>{
    paper(c,milk);
    annulus(c,ink,483,6);
    annulus(c,ink,460,4);
    annulus(c,red,375,32);
    annulus(c,ink,345,5);
    annulus(c,blue,234,7);
    c.fillStyle=yellow;
    c.beginPath();c.arc(500,500,156,0,TAU);c.fill();
    annulus(c,ink,148,11);
    c.save(); c.translate(500,500);
    for(let i=0;i<40;i++){
      c.fillStyle=i%5===0?ink:blue;
      c.fillRect(-5,-440,10,i%5===0?34:17);
      c.rotate(TAU/40);
    }
    c.restore();
  });
  return print(inked,'#ffffff',.67);
}

function snare(s:Studio,skinMat:T.Material,sideMat:T.Material){
  const drum=new T.Group();
  const body=group(drum);
  const {chrome,steel,ebony,gold,ivory}=s;
  cylinder(body,sideMat,[0,-.673,0],1.068,1.173,76);
  for(const y of [.001,-1.285]){
    const hoop=group(body,0,y,0);
    if(y<0)hoop.rotation.x=PI;
    turn(hoop,chrome,0,0,[[1.131,-.171],[1.152,-.134],[1.152,-.019],[1.118,.052],[1.107,.076],[1.062,.086],[1.046,.064],[1.046,-.049]],82);
    ring(hoop,ebony,[0,-.147,0],1.112,.037,76,8);
    ring(hoop,steel,[0,.072,0],1.078,.022,76,8);
  }
  for(let i=0;i<10;i++){
    const lug=group(body);
    lug.rotation.y=i*TAU/10;
    cylinder(lug,steel,[0,-.655,1.154],.033,1.252,10);
    cylinder(lug,chrome,[0,-.655,1.154],.068,.548,12);
    for(const y of [-.04,-1.26]){
      cylinder(lug,chrome,[0,y,1.157],.078,.157,14);
      cylinder(lug,gold,[0,y+.09,1.157],.062,.028,6);
    }
    box(lug,ebony,[0,-.65,1.064],[.166,.57,.083],.037,1);
    for(const y of [-.421,-.86]){
      cylinder(lug,chrome,[0,y,1.138],.086,.186,12).rotation.x=PI*.5;
    }
  }
  cylinder(body,ebony,[0,-1.301,0],1.084,.094,64);
  cylinder(body,chrome,[0,-1.425,0],.482,.192,48);
  cylinder(body,ebony,[0,-1.645,0],.341,.34,40);
  cylinder(body,chrome,[0,-2.162,0],.216,.837,36);
  for(let i=0;i<6;i++)ring(body,steel,[0,-1.846-.083*i,0],.239,.027,32,7);
  weld(body);
  circle(drum,skinMat,[0,.01,0],1.061);
  return drum;
}

function dancer(s:Studio){
  const arm=new T.Group();
  cylinder(arm,s.gold,[0,0,.868],.047,1.795,16).rotation.x=PI*.5;
  cylinder(arm,s.chrome,[0,0,.312],.071,.638,20).rotation.x=PI*.5;
  cylinder(arm,s.lacquer,[0,0,1.438],.061,.251,20).rotation.x=PI*.5;
  dome(arm,s.ivory,[0,0,1.77],.172,26);
  cylinder(arm,s.chrome,[0,0,0],.245,.323,34).rotation.z=PI*.5;
  cylinder(arm,s.ebony,[0,0,0],.173,.367,34).rotation.z=PI*.5;
  cylinder(arm,s.gold,[0,0,0],.093,.393,6).rotation.z=PI*.5;
  return weld(arm);
}

function cymbal(s:Studio){
  const wheel=new T.Group(), body=group(wheel);
  const {gold,ebony,chrome}=s;
  const sheet=turn(body,gold,0,0,[
    [.128,.389],[.288,.35],[.471,.19],[.651,.107],[1.261,.061],[1.782,.0],
    [1.79,.026],[1.742,.068],[1.268,.126],[.657,.172],[.51,.249],[.316,.389],[.148,.438],[.128,.389]
  ],110);
  const sheen=gold.clone();
  sheen.roughness=.21;
  sheen.onBeforeCompile=shader=>{
    shader.vertexShader='varying vec2 lathe;\n'+shader.vertexShader.replace('#include <project_vertex>',`
      #include <project_vertex>
      lathe=position.xz;`);
    shader.fragmentShader='varying vec2 lathe;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
      float d=length(lathe);
      float grooves=(.68+.32*sin(d*331.0))*(1.-smoothstep(.011,.022,fwidth(d)));
      float fan=pow(abs(cos(atan(lathe.x,lathe.y)+.42)),19.);
      outgoingLight=outgoingLight*(.72+.43*grooves)+fan*vec3(.41,.302,.08);
      #include <opaque_fragment>`);
  };
  sheen.customProgramCacheKey=()=>'cymbal';
  sheet.material=sheen;
  ring(body,s.brass,[0,.026,0],1.775,.024,112,8);
  ring(body,s.brass,[0,.127,0],1.21,.013,100,8);
  cylinder(body,ebony,[0,.44,0],.18,.136,36);
  cylinder(body,chrome,[0,.512,0],.217,.052,32);
  cylinder(body,s.lacquer,[0,.582,0],.081,.153,24);
  box(body,chrome,[0,.669,0],[.362,.086,.096],.033,2);
  weld(body);
  return wheel;
}

function baseplate(s:Studio,carousel:T.Group){
  const body=group(carousel);
  turn(body,s.ultramarine,0,0,[[5.919,-3.45],[5.984,-3.379],[5.984,-2.71],[5.91,-2.617],[.01,-2.617]],128);
  ring(body,s.chrome,[0,-2.72,0],5.96,.064,142);
  ring(body,s.chrome,[0,-3.37,0],5.96,.064,142);
  for(let i=0;i<count;i++){
    const support=group(body);
    support.rotation.y=i*step;
    cylinder(support,s.gold,[0,-2.532,radius],.46,.234,36);
    cylinder(support,s.chrome,[0,-1.212,2.399],.092,2.846,28);
    cylinder(support,s.ebony,[0,-1.793,2.399],.213,1.107,24);
    ring(support,s.gold,[0,-1.257,2.399],.214,.025,28);
    ring(support,s.gold,[0,-2.339,2.399],.214,.025,28);
    for(let j=0;j<5;j++){
      const pivot=group(support);
      pivot.rotation.y=j*step/5;
      box(pivot,j===0?s.lacquer:s.ivory,[0,-3.05,5.984],[.254,.231,.043],.013,1).rotation.z=.56;
    }
    const cable=group(support);
    cable.rotation.y=.21;
    tube(cable,s.lacquer,[[0,-2.639,5.241],[.276,-1.917,5.064],[.42,-1.832,3.98],[.215,-2.151,3.17],[0,-2.092,2.185],[0,-1.197,1.449],[0,-1.23,.668]],.074,42,10);
  }
  cylinder(body,s.gold,[0,-2.357,0],1.38,.532,76);
  cylinder(body,s.ebony,[0,-1.828,0],.75,.74,58);
  cylinder(body,s.chrome,[0,-.39,0],.161,3.102,44);
  for(let i=0;i<7;i++)ring(body,i%2?s.gold:s.lacquer,[0,-1.418+.144*i,0],.276,.059,52);
  weld(body);
}

export function makeDrums(s:Studio){
  const base=group(s.world);
  base.visible=false;
  const background=opera(s,base,false);
  const sparkle=glints(base,count+1);
  const flarePosition=new T.Vector3();
  const carousel=group(base);
  baseplate(s,carousel);
  const heads=skin(),bare=paint(milk,.72,.01);
  const shellA=snare(s,heads,band(red,yellow)),shellB=snare(s,heads,band(blue,mint));
  const armProto=dancer(s);
  const percussion=Array.from({length:count},(_,i)=>{
    const mount=group(carousel);
    mount.rotation.y=i*step;
    const drum=(i%2?shellB:shellA).clone();
    mount.add(drum);
    drum.position.z=radius;
    const arm=armProto.clone();
    mount.add(arm);
    arm.position.set(0,.19,2.399);
    const mat=flat(i%2?blue:red);
    mat.depthWrite=false; mat.transparent=true;
    const wave=ring(mount,mat,[0,.096,radius],1,.041,72,6);
    wave.castShadow=false;
    return {drum,arm,wave,mat};
  });
  const drumsFx=drumLight(base,percussion);
  const brass=cymbal(s);
  carousel.add(brass);
  brass.position.y=.994;
  const dot=dome(base,s.dotPaint,[0,.469,radius],.427,62);
  const rings=Array.from({length:3},(_,i)=>{
    const m=flat(i===0?yellow:milk);m.transparent=true;m.depthWrite=false;
    const o=ring(base,m,[0,1.27,0],1,.013,80,6);
    o.castShadow=false;
    return {m,o};
  });
  function draw(f:FrameState,shot:string,u:number){
    const end=shot==='paper';
    const b=f.beat,solo=b>=191&&b<204;
    drumsFx(b);
    // Brake the carousel as the paper drum moves into position.
    // Match both position and speed as the receiver stops at beat 231.
    const fill=b>225.82&&b<231.1?drumFill(b):null;
    const clock=end||fill?fillClock(b):b;
    const rolled=clock>641&&clock<644?641+(clock-641)*2:clock;
    const p=frac(rolled),a=step*p;
    const hit=exp(-8*p), vibrato=sin(p*18)*exp(-6*p);
    // The drum starts yielding just before the downbeat. Both sides
    // of the beat use the same stroke, including the ball's compression.
    const amount=solo?smooth(range(b,191.12,191.66)):
      b>223.53&&b<231?smooth(range(b,223.53,223.8)):0;
    const load=1-smooth(range(min(p,1-p),0,.2));
    const pressure=mix(hit,load,amount);
    const rebound=mix(.192*vibrato,.035*sin(PI*range(p,0,.28))**2,amount);
    background(b,shot==='snap'&&b<204?22*smooth(range(b,hornIn,203.99)):0);
    carousel.rotation.y=-rolled*step;
    for(let i=0;i<count;i++){
      const {drum,arm,wave,mat}=percussion[i]!;
      const active=floor(rolled)%count===i;
      const clear=end&&i===1;
      const tick=active?p:frac(rolled*.5+i*.5);
      const strike=mix(active?hit:exp(-tick*17),(Math.round(rolled)+i)%2?0:load,amount);
      drum.position.y=-strike*.157+(active?rebound:0);
      drum.rotation.x=.078*strike;
      if(fill&&fill.weight>0){
        const pulse=fill.hits[(i+2)%count];
        const skin=pulse?.skin??.018*fill.kick;
        drum.position.y=mix(drum.position.y,skin,fill.weight);
        drum.rotation.x*=1-fill.weight;
      }
      (drum.children[1] as T.Mesh).material=clear?bare:heads;
      const turn=frac((rolled-i)/count)*count;
      const safe=clear?0:smooth(range(min(turn,count-turn),.49,1.19));
      arm.rotation.x=mix(-.972-.751*(fill?.side??0),.062-.942*sin(PI*frac(rolled*.5+i*.5)),safe);
      wave.visible=active&&!clear&&p<.54&&(!fill||fill.weight<.999);
      if(wave.visible){
        wave.scale.setScalar(.216+.949*ease(range(p,0,.535)));
        wave.position.y=drum.position.y+.14;
        mat.opacity=.84*(1-smooth(range(p,.1,.54)))*(1-(fill?.weight??0));
      }
      flarePosition.set(.69,.109,.898);
      drum.localToWorld(flarePosition);
      sparkle(i,flarePosition,b,.824);
    }
    // The wheel keeps the struck drum nearest the lens. The ball travels on a chord
    // between neighbouring drum centres in the wheel's rotating coordinate system.
    const height=(1.21+.34*cos(floor(rolled)*1.79))*4*p*(1-p);
    // Round the start and end of each arc so the ball and skin share
    // the same vertical velocity at contact.
    const arc=4*p*(1-p);
    const lift=height*mix(1,1.19*arc/(arc+.27),amount);
    const x=radius*mix(-sin(a),sin(step-a),p);
    const z=radius*mix(cos(a),cos(step-a),p);
    const y=.437+lift-.244*pressure+rebound;
    dot.position.set(x,y,z);
    dot.scale.set(1+.126*pressure,1-.211*pressure,1+.126*pressure);
    const clang=.178*sin(p*23)*exp(-p*4)+.11*f.high;
    brass.rotation.set(.122+clang,0,.072*cos(b*2.872)+clang);
    flarePosition.set(-1.596,.09,.787);
    brass.localToWorld(flarePosition);
    sparkle(count,flarePosition,b,1.281);
    for(let i=0;i<rings.length;i++){
      const {o,m}=rings[i]!;
      const v=frac(rolled-i*.144);
      o.scale.setScalar(1.62+v*.838);
      o.position.y=1.17+v*.64;
      m.opacity=(1-v)**2*.9;
    }
    if(solo&&amount>0){
      followDrums(s,b,hit,lift,amount,[x,y,z]);
    }else if(shot==='run'){
      const rot=-.944+1.646*u;
      const handoff=1-smooth(range(b,192.03,193.54));
      s.aim([5.38*sin(rot),2.15+1.496*u,radius+5.38*cos(rot)],[.875*handoff,.284,radius-.209],43-1.34*hit,.337-.596*u,1.56,.118*hit);
    }else if(shot==='snap'){
      const h=.934+1.978*u;
      s.aim([-3.12+.431*u,h,6.24],[.15,.741+.13*lift,radius],49+3*sin(u*PI),-.193+u*.429,2.03,.114*hit);
    }else if(shot==='clash'){
      const r=3.252+.415*sin(u*PI);
      const ang=u*2.192-1.117;
      s.aim([r*sin(ang),1.92+2.49*u,r*cos(ang)],[0,1.174,0],43+1.876*hit,-.283+.441*u,1.52,.188*hit);
    }else if((shot==='bird'||end)&&b>=224&&b<232){
      // Follow the struck drum across both shots, staying on one side of vertical.
      const track=smooth(range(b,224,228.9));
      const crane=smooth(range(b,228.35,231));
      const punch=pow(range(b,230.776,232),2);
      const start=.38*sin(PI*range(b,224,224.45))**2;
      const target=mix(.317,radius,track);
      const gap=mix(.157,.003,track)+1.68*(track-crane);
      const h=mix(13.718,5.6,track)+.522*crane-4.901*punch;
      const eye:XYZ=[.012*(1-track),h,target-gap],at:XYZ=[0,mix(.212,.6,track)*(1-crane),target];
      const exit=fill?.exit??(b>=231?1:0);
      if(fill){
        // Keep the actual lower pole on the moving membrane during squash.
        const {weight,stretch,drift,bounce}=fill;
        const width=1/Math.sqrt(stretch);
        dot.scale.lerp(new T.Vector3(width,stretch,width),weight);
        dot.position.y=mix(y,.01+.427*stretch+bounce+fill.lift,weight);
        dot.position.x+=weight*drift;
      }
      dot.position.x+=exit*4.45;
      dot.position.y+=exit*.74;
      dot.visible=exit<.995;
      const roll=fill?fillView(b,fill.side,fill.kick,eye,at):0;
      const lens=mix(50-9*track+1.432*start,39-1.25*(fill?.kick??0),fill?.side??0);
      s.aim(eye,at,lens,.188*(1-track)+roll,.692+.428*track,.34*punch+.124*start+.15*(fill?.kick??0));
    }else if(shot==='crane'&&f.section==='overture'){
      // Rise above the moving drum. Its centre becomes the seal on the envelope.
      const rise=smooth(u),rot=.702*(1-rise);
      const reach=mix(5.38,.61,rise);
      s.aim([reach*sin(rot),mix(3.646,10.22,rise),radius+reach*cos(rot)],
        [0,.284,radius-.209*(1-rise)],43+3*rise,-.04+.08*u,1.19-.45*rise,0,[x,y,z]);
    }else if(shot==='bird'){
      s.aim([.012,13.718+1.242*sin(u*PI),.16],[0,.212,.317],50+1.432*hit,.188-.322*u,.692,.124*hit);
    }else{
      const lift=smooth(u);
      s.aim(lerp3([5.38*sin(.702),3.646,radius+5.38*cos(.702)],[.11,14.433,.88],lift),[0,.284-.171*lift,(radius-.209)*(1-lift)],43+7*u,1.11*u-.259,1.56-.69*u,.211*hit);
    }
    if(!end)dot.visible=shot!=='clash'||(b>=196&&b<200);
  }
  return {base,draw,dot};
}
