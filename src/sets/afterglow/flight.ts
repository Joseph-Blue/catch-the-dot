import * as T from 'three';
import {escort} from './escort';
import {passengers} from './riders';
import {A,Atmosphere,V,ease,lerp,rng} from './helpers';
import {planes,streamers} from './planes';

const {sin,cos,pow,exp}=Math;
const total=1380;
const ribbonCount=132;
const detail=32;
export const pickup=228.56;
const frac=(x:number)=>x-Math.floor(x);

type Seed={id:number,a:number,b:number,c:number,d:number,e:number,f:number};
type Place={p:T.Vector3,bank:number,size:number};
type Route=(seed:Seed,t:number,out:Place)=>void;
const place=():Place=>({p:V(),size:1,bank:0});

// A handful of replies first skim the water. The second group curls
// around the little boat, moving upwards on the accelerating snare roll.
const takeoff:Route=({id,a,b,c,d,e,f},t,out)=>{
  if(id<22){
    const head=id===0;
    const x=t-(head?218.765:216.57+a*5.56);
    const v=(head?6.29:3.8+2.7*d);
    const y=head?1.67:1.07+c*1.44;
    const z=head?-1.28:-5.9-21.9*b;
    out.p.set(x*v,y+.45*sin(.94*x+d*A)+x*.081,z+.89*sin(x));
    out.bank=-.09-.3*sin(.72*x+A*d);
    out.size=(head?.47:.149+.428*e)*ease(24,13,Math.abs(x*v));
    return;
  }
  const birth=219.73+pow(a,.53)*7.18;
  const dt=t-birth;
  const rise=ease(222.8,229.33,t);
  const radius=2.91+12.*b+7.*(1-ease(0,3,dt));
  const omega=.34+.44*c;
  const angle=(e-.5)*1.86+dt*omega+rise*.74;
  const slope=.11+.61*rise;
  let y=.37+(d*1.74+.26)*ease(0,2.7,dt);
  y+=Math.max(0,dt)*slope+.74*sin(angle+.24*radius);
  y+=rise*rise*(.43+f*4.39);
  const x=sin(angle)*radius;
  let z=-cos(angle)*radius-1.7;
  // Keep the foreground clear as the hero rises through the formation.
  z-=ease(4.52,.46,Math.abs(x))*ease(-1.,2.23,z)*5.48;
  out.p.set(x,Math.max(.29,y),z);
  out.size=(.072+.24*f*f)*ease(0.,1.3,dt);
  out.bank=.19+.54*f+.18*sin(angle*2.3);
};

const chase:Route=({id,a,b,c,d,e,f},t,out)=>{
  const x=t-229.013;
  if(id===0){
    out.p.set(.39*sin(1.36*x),.144*cos(x*2.15),.153*sin(x*1.19));
    out.bank=-.19-.32*sin(1.39*x)+.21*sin(.71*x);
    out.size=1.17;
    return;
  }
  const twist=ease(234.89,238.9,t);
  const k=frac(a+x*(.029+.032*c));
  const z=12.-k*82.;
  const branch=id%4;
  const angle=(branch*.5+.09)*Math.PI+z*(.041+.053*twist)+.35*x+.94*twist;
  const theta=angle+(b-.5)*(1.16+twist*.47);
  const orbit=2.43+pow(d,1.54)*10.+.051*Math.abs(z);
  const side=2.3*sin(z*.17+x*.82);
  const swell=2.1*cos(z*.128-x*.97);
  const weight=ease(2.,11.,-z);
  const yy=sin(theta)*orbit+.26*sin(z*.63+x*2.89)+weight*swell;
  const xx=cos(theta)*orbit+weight*side;
  out.p.set(xx,yy,z);
  const scale=(.118+.32*e*e)*(.66+.31*twist);
  out.size=scale*ease(-69,-47,z)*ease(10,5.9,z);
  out.bank=.43*cos(theta)+.33*sin(x*1.67+f*A)+.34*twist;
};

const launch:Route=({id,a,b,c,d,e,f},t,out)=>{
  const x=t-238.818;
  const wind=ease(238.81,241.6673,t);
  if(id===0){
    const dive=ease(238.818,240.4,t);
    // Clear the lower third in depth before banking out of the shot.
    out.p.set(.39*sin(1.36*(t-229.013))-6.61*ease(238.92,240.14,t),
      -.25-4.93*ease(239.31,240.40,t),.04-3.42*ease(238.818,239.518,t));
    out.bank=-.27-1.41*dive;
    out.size=1.17;
    return;
  }
  const angle=a*A+x*(.63+.352*b)+wind*.65;
  const radius=lerp(3.15+pow(c,.71)*15.,.46+4.31*c,wind);
  const height=lerp(15.,4.9,wind)*(d-.5)*2.+.39*sin(4.*angle);
  const z=-1.24-b*5.69+sin(angle)*radius*.58;
  out.p.set(cos(angle)*radius,height,z);
  out.size=(.109+.29*f*f)*(.73+.34*e)*ease(2.4,1.4,wind);
  out.bank=.88*wind+.21*sin(.64*x+f*A)+.27;
};

const burst:Route=({id,a,b,c,d,e,f},t,out)=>{
  const x=Math.max(0,t-241.6673);
  const expand=1-exp(-2.64*x);
  const float=ease(242.78,246.11,t);
  const leave=ease(245.997,248.1,t);
  const group=id%7;
  const outer=group>=5;
  const wing=group<2;
  let phi=a*A+x*(.511+.064*e)+.43*expand;
  if(outer)phi=(group===5?.79:3.9316)+(a-.5)*2.16-x*.377;
  let radial=3.44+.16*b+.25*sin(3.*phi-x*.43);
  if(wing)radial=5.9+(d-.5)*1.62+1.12*cos(phi*2.-.47*x);
  if(outer)radial=7.9+pow(b,.69)*8.7;
  if(group===4)radial=1.99+.43*d+.65*float;
  const twist=.71*float+.31*x;
  let y=sin(phi)*radial;
  let z0=(c-.5)*1.24;
  if(wing)z0=sin(2.*phi+.57)*1.8+(c-.5)*2.;
  if(outer)z0=(f-.5)*14.;
  const orbitAngle=(wing?-.36:.24)*sin(twist)+.12*(group-3);
  const loss=leave*(.69+e*.7);
  const width=expand*(1.+loss*.91)+.13;
  const xx=width*(cos(phi)*radial+(d-.5)*.4)+loss*(d-.5)*23.;
  const yy=width*(y*cos(orbitAngle)-z0*sin(orbitAngle))+loss*(e-.34)*17.;
  const z=width*(y*sin(orbitAngle)+z0*cos(orbitAngle))-.72+loss*(f-.6)*12.;
  out.p.set(xx,yy,z);
  out.bank=.39+.83*sin(phi+.8*x)+.37*sin(x*1.54+f*A)+.46*leave;
  out.size=(.052+.174*f*f)*(outer?1.63:1.)*(wing?1.14:1.)*(.27+.73*expand)*(1.-.74*leave);
};

const returnFlight:Route=({id,a,b,c,d},t,out)=>{
  const x=t-249.36;
  const solo=id===0;
  const dist=solo?0:b*8.;
  const delay=solo?0:.49+d*1.41;
  out.p.set((x-delay)*(solo?3.89:3.47),2.67+.75*sin(x*1.16+1.63)+(solo?0:a*.94),-4.16-.44*x-dist);
  out.bank=-.16-.43*sin(x*.81+c);
  out.size=(solo?.35:.094+.047*c)*ease(9.,6.7,Math.abs(out.p.x));
};

const warm=V(1.47,.724,.229), cool=V(.309,.724,1.23),pearl=V(1.,.875,.616);
export function migration(u:Atmosphere){
  const roll=rng(53416);
  const birds=Array.from({length:total},(_,id):Seed=>({id,a:roll(),b:roll(),c:roll(),d:roll(),e:roll(),f:roll()}));
  const flock=planes(u,total,birds.map(b=>b.b));
  const trails=streamers(u,ribbonCount,detail);
  const cluster=new T.Group();
  const crew=passengers(u,flock);
  cluster.add(flock,trails.mesh,crew);
  const locale=place(),next=place(),point=place();
  const front=V(),up=V(0,1,0),right=V(),top=V(),dir=V();
  const orientation=new T.Matrix4();
  const leadMatrix=new T.Matrix4();
  const bank=new T.Matrix4();
  const peel=new T.Euler();
  const departure=new T.Quaternion(),dive=new T.Quaternion();
  const cruising=place(),ahead=place();
  const scale=V();
  function draw(t:number,fleetTime:number){
    cluster.visible=t>=215.86&&t<253.29;
    if(!cluster.visible)return;
    let path:Route=takeoff,n=276,drift=0,segments=42,trail=.69;
    if(t>=247.89){path=returnFlight;n=4;segments=4;trail=1.27}
    else if(t>=241.6673){path=burst;n=total;segments=ribbonCount;trail=.92}
    else if(t>=238.818){path=launch;n=498;segments=72;trail=.46}
    else if(t>=pickup){path=chase;n=651;drift=9.7;segments=98;trail=1.28}
    flock.count=crew.count=n;
    crew.visible=t>=pickup;
    // The outer flights recede before the lead switches reference frames.
    const spread=path===takeoff?1-ease(228.24,pickup,t)
      :path===chase?ease(pickup,229.16,t)*(1-ease(238.43,238.818,t))
      :path===launch?ease(238.818,239.18,t)*(1-ease(241.42,241.6673,t))
      :path===burst?ease(241.6673,241.81,t)*(1-ease(247.49,247.89,t)):ease(247.89,248.47,t);
    const step=.00284;
    for(let i=0;i<n;i++){
      const seed=birds[i];
      const at=i===0?t:fleetTime;
      path(seed,at,locale);
      path(seed,at+step,next);
      const leaving=i===0&&path===launch&&t<239.22;
      if(leaving){
        chase(seed,t,cruising);
        chase(seed,t+step,ahead);
      }
      front.copy(leaving?cruising.p:locale.p).sub(leaving?ahead.p:next.p);
      front.z+=step*(leaving?9.7:drift);
      if(front.lengthSq()<.000000007)front.set(0,0,1);
      front.normalize();
      right.crossVectors(up,front).normalize();
      top.crossVectors(front,right).normalize();
      if(i!==0||path===burst||path===returnFlight)locale.size*=spread;
      const sz=Math.max(.00004,locale.size);
      orientation.makeBasis(right,top,front).multiply(bank.makeRotationZ(leaving?cruising.bank:locale.bank));
      // The crew leans into the climb, keeping the pilot above the near fold.
      if(path===chase&&i===0&&t<229.43)orientation.multiply(bank.makeRotationX(.63*(1-ease(228.93,229.43,t))));
      if(path===launch&&i===0){
        dive.setFromEuler(peel.set(-.26,-.48,locale.bank));
        if(leaving){
          const q=ease(238.818,239.22,t);
          departure.setFromRotationMatrix(orientation).slerp(dive,q);
          orientation.makeRotationFromQuaternion(departure);
          locale.p.lerp(cruising.p,1-q);
        }else orientation.makeRotationFromQuaternion(dive);
      }
      orientation.scale(scale.setScalar(sz));
      orientation.setPosition(locale.p);
      flock.setMatrixAt(i,orientation);
      if(i===0)leadMatrix.copy(orientation);
      if(i>=segments)continue;
      const intensity=Math.min(1.,locale.size*6.)*(i===0?.84:.123+.287*seed.c);
      const length=trail*(i===0?1.17:.38+.77*seed.a);
      const hue=i===0?warm:seed.b>.69?cool:seed.a>.54?pearl:warm;
      for(let j=0;j<=detail;j++){
        const age=length*j/detail;
        path(seed,at-age,point);
        dir.copy(point.p);
        dir.z+=age*drift;
        trails.plot(i,j,dir,hue,intensity);
      }
    }
    flock.instanceMatrix.needsUpdate=true;
    trails.send(segments);
  }
  function renderEscort(cam:T.PerspectiveCamera,t:number){
    if(t>=229.013&&t<241.6673)escort(flock,cam,t);
  }
  return {cluster,draw,leadMatrix,renderEscort};
}
