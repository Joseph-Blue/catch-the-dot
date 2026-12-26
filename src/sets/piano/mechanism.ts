import * as T from 'three';
import {Studio,PI,TAU,group,box,cylinder,ring,dome,paint,flat,weld,mesh} from '../vinyl/studio';
import {smooth} from '../../time';

// The player piano's pinion train is visible under the keyboard through the
// open fascia. Alternate wheels mesh half a tooth apart on a common pitch.
function pinion(s:Studio,m:T.Material){
  const wheel=new T.Group(),teeth=24,pitch=TAU/teeth;
  const brass=new T.Shape();
  for(let j=0;j<teeth;j++){
    for(const [offset,r] of [[-.48,.606],[-.29,.606],[-.17,.707],[.17,.707],[.29,.606]]){
      const a=pitch*(j+offset);
      const x=r*Math.cos(a),y=r*Math.sin(a);
      if(!j&&offset===-.48)brass.moveTo(x,y);
      else brass.lineTo(x,y);
    }
  }
  brass.closePath();
  for(let j=0;j<6;j++){
    const a=TAU*j/6;
    const hole=new T.Path();
    hole.absarc(0,0,.503,a-.43,a+.43,false);
    hole.absarc(0,0,.217,a+.34,a-.34,true);
    hole.closePath();
    brass.holes.push(hole);
  }
  mesh(wheel,new T.ExtrudeGeometry(brass,{depth:.078,bevelEnabled:true,bevelSize:.009,bevelThickness:.011,bevelSegments:1,curveSegments:4}),m);
  ring(wheel,s.gold,[0,0,.084],.554,.016,48,6).rotation.x=PI/2;
  cylinder(wheel,s.brass,[0,0,.117],.149,.12,24).rotation.x=PI/2;
  cylinder(wheel,s.steel,[0,0,.19],.083,.073,6).rotation.x=PI/2;
  box(wheel,s.ebony,[0,0,.228],[.106,.024,.01],.002,1);
  return weld(wheel);
}

export function mechanism(s:Studio,fixed:T.Group,width:number){
  const indigo=paint('#101048',.39,.22),iris=paint('#2c4acf',.37,.29);
  const copper=paint('#d67f39',.27,.74),turquoise=paint('#0e988d',.32,.41);
  const lamp=flat('#ffe593');
  box(fixed,indigo,[0,-2.45,2.74],[38,2.94,.36]);
  box(fixed,s.gold,[0,-1.06,3.12],[38,.055,.076]);
  box(fixed,s.ultramarine,[0,-2.82,3.1],[38,.37,.62],.09);
  box(fixed,s.gold,[0,-2.63,3.32],[38,.05,.08]);
  const gears:T.Group[]=[];
  const pair=[pinion(s,s.brass),pinion(s,copper)];
  for(let i=-10;i<=10;i++){
    const x=1.32*i;
    const gear=pair[Math.abs(i)%2].clone();
    gear.position.set(x,-1.791,3.19);
    s.world.add(gear);
    gears.push(gear);
    cylinder(fixed,s.steel,[x,-1.791,3.026],.096,.393,12).rotation.x=PI/2;
    for(const side of [-1,1]){
      const y=-1.791+.54*side;
      cylinder(fixed,copper,[x+.66,y,3.006],.108,.135,12).rotation.x=PI/2;
      dome(fixed,lamp,[x+.66,y,3.065],.081,10);
    }
  }

  // A second, recessed bank of organ pipes through the open harp frame.
  // Rolled lips, cut mouths and alternating enamel fins catch the moving light.
  box(fixed,indigo,[0,.75,-4.24],[38,6.5,.24]);
  box(fixed,s.brass,[0,4,-4.24],[38,.11,.28]);
  box(fixed,iris,[0,-.15,-3.19],[38,.45,2.05]);
  for(let i=-18;i<=18;i++){
    const x=i*width+.47;
    const top=2.06+.44*Math.sin(i*.54)+.29*Math.cos(i*.89);
    const z=-3.24+.115*Math.cos(i*.54);
    cylinder(fixed,i%4===0?turquoise:iris,[x,top*.5,z],.227,top,16);
    cylinder(fixed,s.brass,[x,top-.061,z],.249,.119,16);
    cylinder(fixed,indigo,[x,top,z],.195,.012,16);
    cylinder(fixed,copper,[x,top-.33,z],.236,.046,16);
    box(fixed,indigo,[x,top-.53,z+.224],[.24,.16,.04],.016,1);
    box(fixed,s.gold,[x,top-.603,z+.248],[.242,.024,.018],.004,1);
    box(fixed,iris,[x-.47,1.57,-3.89],[.13,4.67,.32],.06,1);
    box(fixed,indigo,[x-.47,2.95,-2.72],[.16,.14,1.04],.02,1);
    if(i%2===0){
      cylinder(fixed,copper,[x-.47,2.63,-3.84],.197,.29,16).rotation.x=PI/2;
      ring(fixed,s.gold,[x-.47,2.63,-3.686],.163,.027,18,6).rotation.x=PI/2;
      dome(fixed,lamp,[x-.47,2.63,-3.685],.135,12);
    }
  }
  // The travelling pool is confined to the soundboard, behind the hammers.
  const pool=new T.PointLight(0x52edff,1,3.52,1.8);
  s.world.add(pool);
  return (b:number)=>{
    const pulse=smooth(0,.18,b%1)*(1-smooth(.18,.92,b%1));
    pool.position.set((b-3)*width*2,1.48,-2.67);
    pool.intensity=1.49+1.82*pulse;
    const phase=b*.53+.1*(Math.floor(b)+smooth(0,.39,b%1));
    gears.forEach((gear,i)=>{gear.rotation.z=i%2?-phase+PI/24:phase;});
  };
}

// Deflection propagates from the felt contact up and down the strings.
// Fixing both ends on the bearing bars keeps the tuning pegs still.
export function liveStrings(s:Studio,x:number){
  const wires=[-1,0,1].map(side=>{
    const m=(side?s.gold:s.chrome).clone();
    m.emissive.set('#ffdb56');
    m.emissiveIntensity=0;
    const geo=new T.CylinderGeometry(.023,.023,3.14,8,22);
    const attr=geo.getAttribute('position') as T.BufferAttribute;
    attr.setUsage(T.DynamicDrawUsage);
    mesh(s.world,geo,m,x+side*.112,1.95,-2.19);
    const rest=attr.clone();
    let wasMoving=false;
    return (age:number)=>{
      const hit=age-.11;
      const moving=hit>0&&hit<1;
      if(!moving&&!wasMoving)return;
      wasMoving=moving;
      m.emissiveIntensity=1.4*smooth(0,.076,hit)*(1-smooth(.1,.63,hit));
      for(let j=0;j<attr.count;j++){
        const y=rest.getY(j);
        const t=hit-.14*Math.abs(y),clampEnd=smooth(-1.56,-.17,y)*(1-smooth(.08,.91,y));
        const dx=.113*clampEnd*Math.sin((29+side)*t)*Math.exp(-4.8*t);
        attr.setX(j,rest.getX(j)+(moving&&t>0?dx*(1-smooth(.7,1,hit)):0));
      }
      attr.needsUpdate=true;
    };
  });
  return (age:number)=>{for(const wire of wires)wire(age);};
}
