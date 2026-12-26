import * as T from 'three';
import {group,mesh,dome,ring,box,turn,flat,paint,weld,Studio,PI,TAU,sin,cos} from '../vinyl/studio';
import {TypeCase} from '../keys/type';
import {lerp,hash,arc,out,ramp,pop,smooth,frac,clamp} from '../../time';

// An illuminated train-station sign, the three characters all have their own
// axles. The lead in each flip is measured against the actual vocal onset.
export function sign(s:Studio) {
  const root=group(s.world), slab=group(root);
  const sunny=paint('#ffe224',.23,.07), ruby=paint('#dd1731',.21,.15);
  const enamel=paint('#2224a1',.29,.09), neon=flat('#55ffff');
  sunny.emissive.set('#ffcd19');sunny.emissiveIntensity=.68;
  const type=new TypeCase();
  const seats=type.line(root,'原则上',sunny,ruby);
  const lamps=[flat('#fffccf'),flat('#fffccf'),flat('#fffccf')];
  for(let j=0;j<2;j++){
    const side=j===0?1:-1;
    box(slab,s.chrome,[0,side*1.31,-.37],[13.56,.28,.3],.12);
    box(slab,s.lacquer,[0,side*1.31,-.32],[13.24,.092,.29],.031);
    const wings=group(slab,side*5.47,0,-.32);
    for(let k=0;k<3;k++){
      const w=2.24-.44*k;
      box(wings,k===1?s.lacquer:s.gold,[side*w*.5,.72-k*.45,0],[w,.36,.38],.165,3).rotation.z=side*.13;
      box(wings,k===1?s.bright:neon,[side*w*.5,.72-k*.45,.179],[w-.17,.076,.092],.037).rotation.z=side*.13;
    }
    dome(slab,s.gold,[side*6.61,1.3,-.37],.28,24);
    dome(slab,s.gold,[side*6.61,-1.3,-.37],.28,24);
  }
  weld(slab);slab.position.z=-1.42;
  const letters=seats.chars.map((char,i)=>{
    const unit=group(root,(i-1)*4.15,0,0);
    const panel=group(unit);
    box(panel,s.chrome,[0,0,-.14],[4.1,4.73,.71],.29,4);
    box(panel,s.lacquer,[0,0,.11],[4.02,4.61,.67],.26,4);
    box(panel,s.gold,[0,0,.204],[3.82,4.39,.59],.218,4);
    box(panel,enamel,[0,0,.293],[3.72,4.26,.48],.164,4);
    for(const d of [-1,1]){
      for(let k=0;k<10;k++){
        dome(panel,lamps[k%3],[(k-4.5)*.35,1.922*d,.54],.087,10);
      }
      box(panel,s.chrome,[d*1.993,0,.113],[.18,.61,.36],.056,3);
      dome(panel,s.ebony,[d*1.991,0,.28],.048,12);
      box(panel,neon,[d*1.777,0,.537],[.034,3.26,.014],0);
    }
    weld(panel);
    unit.add(char);char.position.set(0,0,.534);char.scale.setScalar(3.10);
    return {unit,char};
  });
  const flashing=[155.826,156.103,156.37];
  return (t:number,b:number)=>{
    root.visible=b>=379.73&&b<387.5;
    if(!root.visible)return root;
    const k=b-380;
    slab.scale.setScalar(.88+.12*pop((b-379.73)*2));
    for(let i=0;i<letters.length;i++){
      const {unit,char}=letters[i];
      const u=ramp(-.096,.162,t-flashing[i]);
      const a=ramp(-.096,.062,t-flashing[i]);
      unit.visible=u>.001;
      unit.rotation.x=-1.68*(1-pop(u))+.096*cos(k*2.3+i)*a;
      // The pullback leaves each successive flap more room above its axle.
      unit.position.y=.13*sin(k*2.53+i*.86)+(1+.7*i)*(1-a);
      unit.position.z=-((i-1)**2)*.47+.22*sin(k*1.9+i);
      unit.rotation.y=(1-i)*.16;
      unit.scale.setScalar(.63+.37*pop(a));
      // Keep the type seated while the flap is edge-on. A short rebound
      // happens once the letter has swung into view.
      char.position.z=.538+.23*arc(a)+.28*out(a)*arc(frac(k*.5-i*.1))**7;
      lamps[i].color.set((Math.floor(k*5)+i)%3===0?'#ff872a':'#fffbdc');
    }
    // Lift the marquee as the reply enters, leaving the strip above the
    // caption for the fly-by. Turn back towards the lens as the ship banks.
    const lift=smooth(381.59,383.38,b);
    root.scale.setScalar(1-.16*lift);
    root.rotation.z=.05*sin(k*1.5)-.026+.059*smooth(384.49,386.4,b);
    const rise=1.51-.21*smooth(383.38,384.94,b);
    root.position.y=lerp(.31,.08,lift)*sin(k*1.9)+rise*lift-14*smooth(386.78,387.66,b);
    // Follow the departing exhaust upward, pivoting on the first axle.
    const enter=(1-ramp(379.73,380.14,b))**2;
    root.position.x=-4.15*enter;
    root.position.y-=3.26*enter;
    root.scale.multiplyScalar(1-enter);
    return root;
  };
}

// Bake overlapping billows into one continuous outline. Its analytic normal
// stays smooth along the UV seam as the plume curls away from the engine.
function vapour(seed:number){
  const geo=new T.SphereGeometry(1,84,44);
  const {position,normal}=geo.attributes;
  const d=new T.Vector3(),slope=new T.Vector3();
  const lobes=Array.from({length:14},(_,i)=>{
    const a=i*2.39996+seed,z=(i+.5)/7-1,r=Math.sqrt(1-z*z);
    const c=.53+.12*hash(23*seed+i),size=.33+.26*hash(91*seed+i);
    return {offset:new T.Vector3(cos(a)*r,z,sin(a)*r).multiplyScalar(c),delta:size*size-c*c};
  });
  for(let i=0;i<position.count;i++){
    d.fromBufferAttribute(position,i).normalize();
    let radius=.76;
    slope.setScalar(0);
    for(const {offset,delta} of lobes){
      // Intersect this ray with the lobe, then blend into the existing skin.
      const q=d.dot(offset),disc=q*q+delta;
      if(disc<=0)continue;
      const depth=Math.sqrt(disc),edge=q+depth;
      const h=clamp(.5+.5*(edge-radius)/.105);
      radius=lerp(radius,edge,h)+.105*h*(1-h);
      slope.multiplyScalar(1-h).addScaledVector(offset,h*edge/depth);
    }
    position.setXYZ(i,d.x*radius,d.y*radius,d.z*radius);
    slope.negate();
    slope.addScaledVector(d,radius-slope.dot(d)).normalize();
    normal.setXYZ(i,slope.x,slope.y,slope.z);
  }
  return geo;
}

function pressureWave(s:Studio){
  const root=group(s.world);
  root.rotation.y=-.38;
  const heat={value:0},pulse={value:0};
  const vapourMat=new T.ShaderMaterial({
    uniforms:{heat},
    vertexShader:`
      varying vec3 n,p;
      void main(){
        n=transpose(mat3(viewMatrix))*normalMatrix*normal;
        p=(modelMatrix*vec4(position,1.)).xyz;
        gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
      }`,
    fragmentShader:`
      uniform float heat;
      varying vec3 n,p;
      void main(){
        vec3 N=normalize(n);
        float sun=smoothstep(-.38,.95,dot(N,vec3(-.34,.91,.21)));
        float rim=pow(1.-clamp(dot(N,normalize(cameraPosition-p)),0.,1.),3.);
        float hot=heat*(1.-smoothstep(.9,8.4,length(p.xz)));
        float back=smoothstep(-.25,.97,dot(N,normalize(vec3(-p.x,-1.42,-p.z))));
        vec3 cool=mix(vec3(.17,.18,.37),vec3(.94,.89,.79),sun);
        vec3 warm=mix(vec3(.67,.085,.045),vec3(1.,.76,.48),sun);
        vec3 shade=mix(cool,warm,hot*.76);
        shade+=hot*back*vec3(.91,.41,.045)+rim*vec3(.19,.17,.125);
        gl_FragColor=vec4(shade,1.);
        #include <colorspace_fragment>
      }`
  });
  // Layer four rolling fronts through each side vent, keeping a clear
  // channel down the middle for the plume at liftoff.
  const shapes=[vapour(1),vapour(2),vapour(3)];
  const vents=Array.from({length:48},(_,i)=>{
    const cloud=mesh(root,shapes[i%3],vapourMat);
    cloud.castShadow=cloud.receiveShadow=false;
    const side=i%2?1:-1,row=Math.floor(i/12),lane=Math.floor(i/2)%6;
    const start=365.04+.225*row+.067*hash(i)+(lane%2)*.073;
    const spread=(lane-2.97)*.38+.12*hash(i+31);
    const size=(.89+.59*hash(i+14))*(1+.15*row)*(lane%2?.77:1);
    return {cloud,side,start,spread,size,row};
  });
  const shock=mesh(root,new T.RingGeometry(.08,1,128).rotateX(-PI/2),
    new T.ShaderMaterial({
      transparent:true,side:T.DoubleSide,depthWrite:false,uniforms:{pulse},
      vertexShader:`
        varying float r;
        void main(){
          r=length(position.xz);
          gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
        }`,
      fragmentShader:`
        varying float r;
        uniform float pulse;
        void main(){
          float f=1.-smoothstep(.012,.041,abs(r-.95));
          float a=exp(-8.*abs(r-.934));
          gl_FragColor=vec4(mix(vec3(1.,.22,.01),vec3(1.,.95,.52),f),pulse*(.63*a+.31*f));
          #include <colorspace_fragment>
        }`
    }));
  shock.castShadow=shock.receiveShadow=false;
  return (b:number,y:number)=>{
    root.visible=b>365&&b<368;
    if(!root.visible)return;
    heat.value=smooth(365,365.49,b)*(1-smooth(366.12,367.41,b));
    const wave=ramp(365.45,366.29,b);
    shock.visible=wave>0&&wave<1;
    pulse.value=smooth(0,.16,wave)*(1-smooth(.64,1,wave));
    shock.position.y=y+.17+1.32*wave;
    shock.scale.setScalar(1+11*wave);
    const lift=smooth(365.86,367.64,b);
    for(const [i,{cloud,side,start,spread,size,row}] of vents.entries()){
      const u=ramp(start,367.89,b);
      cloud.visible=u>0&&u<1;
      if(!cloud.visible)continue;
      const kick=smooth(start,366.42+row*.13,b);
      const r=.81+(.74+.34*hash(i+9))*(7.52*u+2.21*kick);
      const growth=smooth(0,.32,u)**.58*(1-smooth(.74,1,u));
      const h=growth*size;
      cloud.position.set(r*cos(spread)*side,y+15*lift*(.53-.055*row)+(.51+.21*sin(5*u+i))*h,r*sin(spread));
      cloud.scale.set(h*(1.15+.71*(1-growth)),h*(.55+.48*growth),h);
      cloud.rotation.set(i*1.19,spread,-side*(i+.32+u*4.42),'YZX');
    }
  };
}

export function platform(s:Studio){
  const base=group(s.world);
  turn(base,s.ultramarine,0,0,[[1.08,-.91],[2.81,-.7],[3.32,-.46],[3.32,-.16],[3.18,-.053],[1.01,-.053],[1.01,-.91]]);
  ring(base,s.gold,[0,-.075,0],3.19,.094);
  ring(base,s.chrome,[0,-.48,0],3.24,.11);
  ring(base,s.lacquer,[0,-.11,0],1.15,.14);
  ring(base,s.chrome,[0,-.013,0],2.11,.037);
  ring(base,s.chrome,[0,-.013,0],1.45,.033);
  ring(base,s.canary,[0,-.31,0],3.31,.05);
  for(let j=0;j<36;j++){
    const c=group(base);c.rotation.y=j*TAU/36;
    box(c,j%3===0?s.lacquer:s.ivory,[0,-.031,2.65],[.23,.085,.76],.024,1).rotation.y=.31;
    dome(c,s.bright,[0,-.286,3.31],.06,10);
  }
  weld(base);
  const smoke=pressureWave(s);
  return (b:number,y:number)=>{
    base.position.y=-2.53+y;
    base.visible=b<368;
    smoke(b,base.position.y);
  };
}

export function accelerator(s:Studio){
  const base=group(s.world);
  const cyan=flat('#7effff');
  const template=group(base);
  ring(template,s.chrome,[0,0,0],3.24,.195);
  ring(template,s.gold,[0,0,0],2.98,.192);
  ring(template,cyan,[0,.08,0],2.794,.051);
  ring(template,s.lacquer,[0,.12,0],3.22,.099);
  for(let i=0;i<16;i++){
    const o=group(template);o.rotation.y=i*TAU/16;
    box(o,i%4?s.canary:s.ultramarine,[0,0,3.4],[.26,.53,i%4?.33:1.09],.11);
    dome(o,s.bright,[0,.242,3.39],.107,12);
  }
  weld(template);
  // The wider gap after the fourth gate lets the camera travel
  // across the flight path without cutting away from the rocket.
  const crossings=[370,371,372,373.14,375.08,376,376.757,377.514,378.271];
  const hoops=crossings.map((_,i)=>{const o=i?template.clone():template;base.add(o);return o});
  const sparks=Array.from({length:46},(_,i)=>box(base,i%3===0?cyan:i%3===1?s.bright:s.canary,[0,0,0],[.079,.12,.069],0));
  return (b:number)=>{
    base.visible=b>=368.33&&b<379.73;
    if(!base.visible)return 0;
    let nearest=100;
    for(const [i,o] of hoops.entries()){
      const dt=b-crossings[i];
      if(Math.abs(dt)<Math.abs(nearest))nearest=dt;
      o.position.y=-dt*(i<5?9.95:12.9);
      o.rotation.y=dt*.82+2.6*i;
      o.rotation.z=.07*sin(dt*1.3);
      const bow=i<4?1+1.5*(1-smooth(-.78,.2,dt)):1;
      // The last iris opens behind the ship as the lens arcs outside
      // the tunnel. The near rail clears the camera throughout the turn.
      const exit=i===hoops.length-1?1+1.28*smooth(-.78,.3,dt):1;
      o.scale.setScalar((1+.33*smooth(-.38,.33,dt))*bow*exit);
      // Leave room for the crane to enter above the falling launch pad.
      o.visible=(i>=4||dt>(i===0?-1.67:-.88))&&Math.abs(o.position.y)<58;
    }
    const progress=clamp((nearest+.16)*1.88);
    for(const [j,o] of sparks.entries()){
      const a=j*2.3998;
      const r=2.33+progress*(.8+hash(j)*3.8);
      o.position.set(r*cos(a),1.58-progress*4+hash(j+25)*1.74,r*sin(a));
      o.scale.setScalar(.001+arc(progress));o.scale.y*=7;
      o.rotation.z=.67*sin(a*13.4);
    }
    return 1-smooth(.014,.38,Math.abs(nearest));
  };
}
