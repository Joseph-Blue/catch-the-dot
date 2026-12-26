import * as T from 'three';
import {V,ease,progress} from './helpers';

const {sin,cos,PI,sqrt}=Math;
const bearing=new T.Matrix4(),frame=new T.Matrix4(),spin=new T.Euler();
const pos=V(),toward=V(),right=V(),top=V(),up=V(0,1,0),scale=V();

// Three-quarter views of the neighbouring flights. Each key is a point on
// a quadratic arc in the shot, with its apparent span. The projection makes
// the nearer birds follow real 3D curves towards the lens as they bank.
type Key=[x:number,y:number,span:number];
type Arc=[from:Key,through:Key,to:Key];
const turns=[229.013,232.3122,235.5656,237.1916,238.818];

// The camera and the six escort planes share one bank into the side view,
// one rise over the wings and one descent. Neighbouring legs overlap only
// while the actors are turning, so the steady parts keep their timing.
export function formation(t:number){
  const side=ease(231.52,233.13,t);
  const rise=ease(234.62,236.21,t);
  const descend=ease(236.52,237.96,t);
  const p=turns.slice(1).map((end,i)=>progress(turns[i],end,t));
  const mix=(a:number,b:number,c:number,d:number)=>
    a*(1-side)+b*(side-rise)+c*(rise-descend)+d*descend;
  return {p,mix};
}
const passes:Arc[][]=[
  [
    [[.086,.563,.122],[.189,.54,.308],[.088,.312,.148]],
    [[.846,.169,.093],[.787,.629,.247],[.902,.574,.208]],
    [[.327,.178,.061],[.163,.064,.111],[.021,.089,.081]],
    [[1.025,.329,.144],[.917,.211,.146],[.776,.084,.082]],
  ],
  [
    [[.084,.243,.151],[.186,.782,.265],[.186,.335,.125]],
    [[.905,.537,.174],[.917,.332,.173],[.831,.505,.217]],
    [[.034,.088,.078],[.127,.316,.096],[.151,.099,.082]],
    [[.825,.129,.092],[.8,.182,.131],[.885,.105,.095]],
  ],
  [
    [[.174,.484,.19],[.209,.252,.223],[.327,.116,.09]],
    [[.819,.564,.166],[.791,.385,.254],[.679,.16,.155]],
    [[.033,.238,.083],[.031,.66,.116],[.169,.452,.166]],
    [[.979,.2,.123],[.873,.08,.09],[.933,.231,.084]],
  ],
  [
    [[.315,.189,.115],[.193,.038,.179],[-.154,.251,.265]],
    [[.731,.21,.179],[.908,.092,.235],[1.186,.421,.361]],
    [[.172,.479,.174],[.238,.677,.239],[.095,.334,.124]],
    [[.932,.534,.094],[.695,.673,.211],[.767,.325,.126]],
  ],
];
const between=(k:number,a:number,b:number,c:number)=>a*(1-k)*(1-k)+2*b*k*(1-k)+c*k*k;

export function escort(flock:T.InstancedMesh,cam:T.PerspectiveCamera,t:number):void{
  if(t<turns[0]||t>=241.6673||flock.count<140)return;
  const chase=t<turns[4];
  // During the sweep to the starboard wing the camera cuts through the
  // flock. Move untrailed visitors down their view ray, behind the pilots.
  // They keep their image trajectory and their passengers move with them.
  const projection=cam.projectionMatrix.elements;
  flock.getMatrixAt(0,frame);
  const safe=3.82-pos.setFromMatrixPosition(frame).applyMatrix4(cam.matrixWorldInverse).z;
  const last=flock.count-(chase?6:0);
  for(let i=1;i<last;i++){
    const trailed=i<132;
    flock.getMatrixAt(i,frame);
    pos.setFromMatrixPosition(frame).applyMatrix4(cam.matrixWorldInverse);
    const depth=-pos.z;
    if(depth<=.01)continue;
    const x=.5*(1-projection[8]+pos.x*projection[0]/depth);
    const y=.5*(1+projection[9]-pos.y*projection[5]/depth);
    if(x<-.35||x>1.35||y<-.48||y>1.48)continue;
    let distance=depth;
    if(chase&&!trailed&&depth<safe+2){
      // Smooth maximum over a two-unit shoulder.
      distance=Math.max(depth,safe)+Math.max(0,2-Math.abs(depth-safe))**2/8;
      pos.multiplyScalar(distance/depth);
      frame.setPosition(pos.applyMatrix4(cam.matrixWorld));
    }
    // Keep the lower lyric and probability dock readable. Only broad
    // silhouettes respond to the soft span limit, leaving small ones alone.
    const span=1.5*projection[0]*scale.setFromMatrixScale(frame).x/distance;
    const dock=ease(.49,.747,y)*ease(.06,chase?.20:.285,x);
    const cap=(chase?.098:.26)*(1-dock)+.007*dock;
    const ratio=span/cap;
    const damp=(chase&&!trailed?ease(.36,1.67,depth):1)/sqrt(sqrt(1+ratio**4));
    // One ribbon turns in front of both groups while the camera cranes
    // over. Keep its tip in the distance through the turn.
    const turn=i===18?ease(234.75,235.18,t)*(1-ease(236.26,236.88,t)):0;
    if(distance===depth&&damp>.99998&&turn===0)continue;
    frame.scale(scale.setScalar(damp*(1-.965*turn)));
    flock.setMatrixAt(i,frame);
  }
  flock.instanceMatrix.needsUpdate=true;
  if(!chase)return;
  const {p,mix}=formation(t);
  const dt=t-turns[0];
  const approach=ease(turns[0],229.42,t)*(1-ease(238.36,turns[4],t));
  function place(i:number,x:number,y:number,span:number,yaw:number,dip:number,roll:number){
    const dx=(2*x-1+projection[8])/projection[0],dy=(1-2*y+projection[9])/projection[5];
    const physical=(i<2?.69:i<4?.47:.34)*mix(1,.8,1,1);
    const depth=1.50*physical*projection[0]*sqrt(1+dx*dx)/span;
    pos.set(dx*depth,dy*depth,-depth);
    // Build the bank about the plane's longitudinal axis, with the upper
    // surface facing the lens even near the frame edges.
    toward.copy(pos).negate().normalize();
    right.crossVectors(up,toward).normalize();
    top.crossVectors(toward,right);
    bearing.makeRotationFromEuler(spin.set(dip,yaw,roll,'XYZ'));
    frame.makeBasis(right,top,toward).multiply(bearing).scale(scale.setScalar(physical*Math.max(.0001,approach)));
    frame.setPosition(pos).premultiply(cam.matrixWorld);
    flock.setMatrixAt(last+i,frame);
  }
  const bank=mix(cos(PI*p[0]),cos(PI*p[1]),cos(PI*p[2]),cos(PI*p[3]));
  for(let i=0;i<4;i++){
    const phase=dt*1.51+i*2.17,d=i%2===0?1:-1;
    const path=(j:number)=>{
      const at=(k:number)=>{
        const [a,b,c]=passes[k][i];
        return between(p[k],a[j],b[j],c[j]);
      };
      return mix(at(0),at(1),at(2),at(3));
    };
    const heading=mix(.43-.63*p[0],-1.06+.27*p[1],-.33+.57*p[2],d*.47*p[3]);
    const pitch=mix(.8,.8,1.31,.8)+.16*cos(phase);
    place(i,path(0),path(1)+.023*sin(phase),path(2),heading-.26*d*bank+.1*sin(phase),pitch,.34*sin(phase+.5)+.14*d*bank);
  }
  // Two small flights skim the higher air, staggered above the near pair.
  const side=mix(1,-1,1,1);
  const high=(j:number,x:number,y:number)=>{
    const phase=.93*dt+2.81*j;
    place(j,x,y+.014*sin(phase),.037+.012*sin(phase),.31*side,.82+.13*sin(phase),.31*cos(phase));
  };
  high(4,.431-.098*sin(dt*.72),.060);
  high(5,.59+.048*cos(dt*.77),.068);
}
