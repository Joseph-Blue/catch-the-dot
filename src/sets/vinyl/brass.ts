import * as T from 'three';
import type {FrameState} from '../../types';
import {opera} from './opera';
import {glints} from './accents';
import {Studio,type XYZ,type XY,PI,TAU,sin,cos,exp,abs,pow,max,min,sat,frac,floor,mix,range,smooth,ease,lerp3,ink,blue,red,milk,yellow,seed,group,mesh,box,ring,dome,cylinder,circle,tube,turn,weld,paint,print,texture,paper,annulus,text,flat} from './studio';

function gramophone(s:Studio,parent:T.Object3D,lacquer:T.Material,great=false){
  const bell=group(parent);
  const assembly=group(bell);
  const inner=s.gold.clone();
  inner.vertexColors=true;
  inner.roughness=.166;
  inner.envMapIntensity=1.32;
  inner.onBeforeCompile=shader=>{
    shader.vertexShader='varying float throat;\n'+shader.vertexShader.replace('#include <project_vertex>',`
      #include <project_vertex>
      throat=position.y;`);
    shader.fragmentShader='varying float throat;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
      outgoingLight*=.025+1.08*smoothstep(.52,1.46,throat);
      #include <opaque_fragment>`);
  };
  inner.customProgramCacheKey=()=>'bell';
  // The bell tapers into an occluded, near-black throat. A turned-over rim
  // and a separate polished bead preserve the silhouette in grazing views.
  const flare=(t:number)=>.111+.117*t+.16*t**3+.612*t**8;
  const inside:XY[]=[],outside:XY[]=[];
  const lines=40;
  for(let i=0;i<=lines;i++){
    const t=1-i/lines;
    inside.push([flare(t),t*1.562]);
    outside.unshift([flare(t)+.028,t*1.562-.027]);
  }
  const innerBell=turn(bell,inner,0,0,inside,great?120:64);
  const geometry=innerBell.geometry;
  const ao=[];
  for(let i=0;i<geometry.attributes.position.count;i++){
    const t=1-i%(lines+1)/lines;
    const x=smooth(range(t,.112,.98));
    ao.push(x**1.35,x**2,x**2.2);
  }
  geometry.setAttribute('color',new T.Float32BufferAttribute(ao,3));
  turn(assembly,s.gold,0,0,outside,great?120:64);
  circle(assembly,s.ebony,[0,.01,0],.122);
  ring(assembly,s.gold,[0,1.552,0],1.01,.043,great?128:80,14);
  ring(assembly,lacquer,[0,1.493,0],.899,.027,86,9);
  ring(assembly,s.brass,[0,1.446,0],.752,.022,80);
  mesh(assembly,new T.CylinderGeometry(.184,.184,.338,40,1,true),lacquer,0,.185,0);
  circle(assembly,s.ebony,[0,.353,0],.166,44);
  for(const y of [.036,.38,.437])ring(assembly,s.chrome,[0,y,0],.188,.023,40);
  weld(assembly);
  return bell;
}

function radialDisc(){
  return texture(2048,c=>{
    paper(c,blue);
    c.save(); c.translate(500,500);
    for(let i=0;i<48;i++){
      c.fillStyle=i%2===0?'#192ed8':'#263dff';
      c.beginPath(); c.moveTo(0,0); c.lineTo(-34,-510); c.lineTo(34,-510); c.closePath(); c.fill();
      c.rotate(TAU/48);
    }
    c.restore();
    annulus(c,ink,440,91);
    annulus(c,red,455,35);
    annulus(c,milk,480,9);
    annulus(c,milk,393,6);
    c.save(); c.translate(500,500);
    for(let i=0;i<150;i++){
      c.fillStyle=i%5===0?yellow:milk;
      c.fillRect(-2.4,-432,4.8,i%5===0?27:14);
      c.rotate(TAU/150);
    }
    c.restore();
    annulus(c,ink,234,119);annulus(c,milk,291,2);annulus(c,yellow,179,3);
  });
}

function halo(s:Studio,parent:T.Object3D){
  const base=group(parent);
  const {chrome,gold,brass,ultramarine,ebony,lacquer,ivory}=s;
  const blank=group(base);
  turn(blank,lacquer,0,0,[[7.72,-1.15],[7.72,-.29],[7.68,-.14],[7.6,-.1],[.01,-.1]],152);
  for(const [y,r] of [[-.15,7.62],[-.88,7.69],[-1.014,7.69]])ring(blank,chrome,[0,y!,0],r!,.056,162);
  turn(blank,ebony,0,0,[[1.901,-.1],[1.901,.34],[1.83,.39],[.01,.39]],104);
  ring(blank,gold,[0,.353,0],1.884,.052,104);
  ring(blank,chrome,[0,.046,0],2.22,.052,104);
  ring(blank,chrome,[0,.046,0],4.409,.052,152);
  ring(blank,gold,[0,.046,0],5.963,.069,152);
  for(let i=0;i<8;i++){
    const socket=group(blank);
    socket.rotation.y=i*TAU/8;
    turn(socket,brass,0,3.34,[[.60,-.12],[.60,.176],[.53,.201],[.478,.235],[.478,.36],[.44,.38],[0,.38]],44);
    ring(socket,chrome,[0,.19,3.34],.551,.041,44);
    cylinder(socket,ebony,[0,.401,3.34],.382,.133,44);
    tube(socket,gold,[[0,.439,3.34],[0,1.27,3.34],[.29,1.54,3.21],[.691,1.41,2.951],[.791,.96,2.841],[.876,.629,2.711],[1.161,.689,2.333],[1.207,1.31,2.251],[.826,1.419,1.681],[.248,.627,1.02],[.248,.27,1.02]],.127,49,13);
    tube(socket,chrome,[[.726,-.11,2.669],[.824,.745,2.499],[1.07,1.278,2.043],[1.178,1.618,1.73],[.779,1.98,1.431],[.346,1.85,.928],[0,1.686,.179]],.062,38,10);
    cylinder(socket,brass,[.248,.44,1.02],.183,.11,32);
    ring(socket,chrome,[.248,.50,1.02],.16,.02,28);
    for(let k=0;k<3;k++){
      const amp=group(socket,(k-1)*.417,0,4.931-.084*abs(k-1));
      cylinder(amp,ebony,[0,.079,0],.178,.239,24);
      cylinder(amp,gold,[0,.37,0],.107,.51,24);
      cylinder(amp,ivory,[0,.654,0],.176,.112,24);
      ring(amp,chrome,[0,.623,0],.167,.021,24,6);
    }
    const bolt=group(socket);
    bolt.rotation.y=PI/8;
    for(const z of [1.67,3.61,5.78]){
      cylinder(bolt,chrome,[0,z>2?.014:.421,z],.118,.08,6);
      cylinder(bolt,ebony,[0,z>2?.055:.462,z],.046,.008,6);
    }
  }
  weld(blank);
  const disc=circle(base,print(radialDisc()),[0,-.087,0],7.565,192);
  return {base,disc};
}

function popper(s:Studio){
  const valve=group(s.world);
  const fixed=group(valve);
  cylinder(fixed,s.ebony,[0,.096,0],.441,.25,48);
  turn(fixed,s.brass,0,0,[[.357,.2],[.356,.29],[.273,.316],[.271,.929],[.313,.96],[.31,1.01],[.122,1.01]],44);
  ring(fixed,s.chrome,[0,.261,0],.361,.032,40);
  ring(fixed,s.chrome,[0,.991,0],.304,.035,40);
  ring(fixed,s.gold,[0,.848,0],.277,.024,40);
  weld(fixed);
  const plunger=group(valve);
  cylinder(plunger,s.chrome,[0,-.369,0],.114,.706,36);
  turn(plunger,s.chrome,0,0,[[.123,-.177],[.172,-.086],[.328,-.071],[.376,-.027],[.378,.08],[.341,.119],[0,.119]],56);
  cylinder(plunger,s.ivory,[0,.118,0],.312,.046,48);
  ring(plunger,s.gold,[0,.127,0],.307,.022,44);
  weld(plunger);
  s.world.remove(valve);
  return valve;
}

function streamers(s:Studio,parent:T.Object3D){
  const root=group(parent);
  const bursts=Array.from({length:42},(_,i)=>{
    const mat=[s.canary,s.lacquer,s.ultramarine,s.ivory,s.chrome][i%5]!;
    if(i%4===1){
      const pts:XYZ[]=[];
      for(let k=0;k<24;k++){
        const a=k/23*TAU*1.58;
        pts.push([cos(a)*.112,k*.056,sin(a)*.112]);
      }
      return tube(root,mat,pts,.034,24,6);
    }
    return box(root,mat,[0,0,0],[.171,.348,.024],0);
  });
  return (b:number,enabled:boolean,fanfare:boolean)=>{
    root.visible=enabled;
    if(!enabled)return;
    for(let i=0;i<bursts.length;i++){
      // Fire around the back and sides of the bell so the last two
      // jumps stay clear of the foreground ribbons as the lens moves in.
      const start=fanfare?2.23+seed(i+31)*3.8:seed(i+31)*TAU;
      const t=frac(b/4+seed(i)*.68),a=start+t*1.14;
      const r=.924+t*(5.9+3.6*seed(i+16)),h=4.6+t*(1-t)*(5+9*seed(i+5))-3.2*t*t;
      const obj=bursts[i]!;
      obj.position.set(r*cos(a),h,r*sin(a));
      obj.rotation.set(a+t*6,16*t,i+7*t);
      obj.scale.setScalar(.12+.91*sin(PI*t)); obj.castShadow=false;
    }
  };
}

export function makeBrass(s:Studio){
  const base=group(s.world);
  base.visible=false;
  const {disc}=halo(s,base);
  const background=opera(s,base,true);
  const sparkle=glints(base,10);
  const flarePosition=new T.Vector3();
  const chamber=group(base);
  const big=gramophone(s,chamber,s.lacquer,true);
  const joint=group(chamber);
  cylinder(joint,s.lacquer,[0,1.138,0],.31,1.642);
  for(let i=0;i<8;i++)ring(joint,i%2?s.chrome:s.gold,[0,.521+i*.171,0],.336,.044,56);
  weld(joint);
  const pistons=group(chamber),valvePrototype=popper(s);
  const keys=Array.from({length:16},(_,i)=>{
    const k=valvePrototype.clone();
    pistons.add(k);
    const a=i*TAU/16+PI/16;
    k.position.set(5.51*sin(a),-.061,5.51*cos(a));
    return k.children[1]!;
  });
  const small=gramophone(s,chamber,s.ultramarine);
  chamber.remove(small);
  const flowers=Array.from({length:8},(_,i)=>{
    const mount=group(chamber);
    mount.rotation.y=i*TAU/8;
    const stem=group(mount,0,.41,3.34);
    const slide=cylinder(stem,s.chrome,[0,.507,0],.132,1.071,40);
    const bell=small.clone();
    stem.add(bell);
    bell.position.set(0,.812,0);
    return {stem,bell,slide};
  });
  const dot=dome(base,s.dotPaint,[0,5,0],.544,80);
  const echoes=Array.from({length:3},(_,i)=>{
    const mat=flat(i===2?yellow:milk);
    mat.transparent=true;
    const obj=ring(base,mat,[0,3.1,0],1,.021,108);
    obj.castShadow=false; return {mat,obj};
  });
  const release=streamers(s,base);
  function draw(f:FrameState,shot:string,u:number){
    const b=f.beat, p=frac(b), bend=pow(1-p,4)*.61+f.high*.32+f.kick*.14;
    const all=['fanfare','flourish','rise','out','title','dive'].includes(shot);
    background(b);
    disc.rotation.y=b*.09;
    chamber.rotation.y=.23*sin(b*.437);
    big.scale.setScalar(1.67+.122*bend);
    big.position.y=1.715+.209*bend+.097*sin(.83*b);
    const lip=big.position.y+big.scale.y*1.562;
    for(let i=0;i<keys.length;i++){
      const hit=frac(.5*b-i*.125);
      keys[i]!.position.y=1.62-.447*exp(-hit*6.6);
    }
    for(let i=0;i<flowers.length;i++){
      const {stem,bell,slide}=flowers[i]!;
      const lift=pow(1-frac(b*.5+i*.253),3);
      stem.rotation.x=.181+.169*sin(1.04*b+i*.7)+.143*bend;
      stem.rotation.z=.173*cos(.83*b+i*.65);
      bell.position.y=.661+.372*lift;
      bell.scale.setScalar(.89+.12*lift+.096*bend);
      slide.position.y=bell.position.y*.5;slide.scale.y=bell.position.y;
      flarePosition.set(-.77,1.597,.643);
      bell.localToWorld(flarePosition);
      sparkle(i,flarePosition,b,1.307);
    }
    for(let i=0;i<2;i++){
      flarePosition.set(i===0?-.841:.492,1.593,i===0?.551:-.873);
      big.localToWorld(flarePosition);
      sparkle(i+8,flarePosition,b,1.814);
    }
    const jump=frac(b*.5);
    const fanfare=shot==='fanfare'&&f.section==='overture';
    // Four contacts two beats apart. Duck, smile and leap into the keys.
    const stride=fanfare?(b<38?1:b<40?.77:b<42?1.22:1.41):1;
    const h=.376+1.49*4*jump*(1-jump)*stride;
    dot.position.set(.5*sin(b*.877),lip+h,.373*cos(b*.91));
    dot.scale.setScalar(1+.146*bend);
    echoes.forEach(({mat,obj},i)=>{
      const t=frac((b-i*.208)*.5);
      obj.position.y=lip+.09+t*1.11;
      obj.scale.setScalar(1.41+t*2.23);
      obj.visible=t<.88&&all;
      mat.opacity=.61*pow(1-t,2);
    });
    release(b,all,fanfare);
    if(fanfare){
      // Keep the bell in a single arc. The pistons and the ball take the beat.
      const travel=.48*u+.52*smooth(u),a=-.59+.96*travel;
      const da=12.23-4.54*travel, h=9.71+.84*travel;
      const landing=smooth(range(u,.56,1));
      s.aim([da*sin(a),h,da*cos(a)],[.58*landing,3.28+1.49*travel+1.03*landing,0],47-7*travel,-.04+.08*travel,.85,0,
        [dot.position.x,dot.position.y,dot.position.z]);
    }else if(shot==='fanfare'){
      const a=-.59+1.07*u, h=9.71+2.72*u;
      const da=12.23-2.43*u;
      s.aim([da*sin(a),h,da*cos(a)],[0,3.28,0],49-.94*bend,-.22+.427*u,1.13,.41*exp(-10*u));
    }else if(shot==='flower'){
      s.aim(lerp3([-5.02,5.12,6.55],[4.211,3.739,6.115],smooth(u)),[.271,2.19,2.985],43-4*bend,.193-.39*u,1.94,.085*bend);
    }else if(shot==='petal'){
      const a=.15+3.83*u;
      s.aim([8.3*sin(a),4.109,8.3*cos(a)],[2.74*sin(a),1.477,2.74*cos(a)],46-2.5*bend,.117*sin(PI*u),1.74,.133);
    }else if(shot==='piston'){
      const a=-.94+1.562*u;
      s.aim([7.329*sin(a),2.357,7.329*cos(a)],[5.196*sin(a+.23),1.227,5.196*cos(a+.23)],45-3*bend,.297-.512*u,2.221);
    }else if(shot==='rise'){
      const x=smooth(u);
      s.aim(lerp3([-6.11,3.63,5.48],[-.41,17.681,.14],x),[0,3.26,0],48-1.84*bend,-.42+x*.49,1.14,.169*bend);
    }else if(shot==='title'){
      dot.position.set(0,lip+h,0);
      const lift=15.51+.81*sin(PI*u)+.25*sin(TAU*u*2);
      s.aim([0,lift,.002],[0,lip,0],48-.81*bend,-.67+.988*u,.84);
    }else if(shot==='out'){
      const x=smooth(range(u,.12,.962));
      dot.position.set(0,lip+h+6*x,0);
      const distance=mix(15.51-lip-h,1.304*.544*dot.scale.y,x);
      s.aim([0,dot.position.y+distance,.002],[0,dot.position.y,0],48-8*x,.318+u*.882,.77,.32*x*(1-x));
    }else if(shot==='dive'){
      const x=smooth(range(u,.045,.801));
      dot.position.set(0,lip+h+6*(1-x),0);
      const distance=mix(1.304*.544*dot.scale.y,17.1-lip-h,x);
      s.aim([0,dot.position.y+distance,.002],[0,dot.position.y,0],40+8*x,1.20-1.453*u,.77,.322*x*(1-x));
    }else{
      s.aim([.076,16.8-1.8*sin(u*PI),.13],[0,2.93,0],50-.81*bend,-.94+1.47*u,.78);
    }
  }
  return {base,draw,dot};
}
