import {beatTime,clamp,lerp,smooth} from '../../time';

// One timeline in seconds. The notes mark peak load, not liftoff. Precomputing
// the two free ends of each stroke makes seeking independent of render order.
const radius=.673;
// The camera goes into slow motion with the two big overhead leaps.
const gravity=74;
const clockRate=[1,1,1,1,.593,.62];
const hits=[23.91,24.725,25.764,26.72,27.82,30,32];
const xs=[-1.35,-.718,.05,.786,1.21,-.555,0];
const zs=[.57,.55,.53,.49,.42,-.15,0];
const loads=[.414,.269,.303,.325,.49,.64,.71];
const before=[.042,.054,.046,.047,.059,.07,.081];
const after=[.051,.049,.051,.046,.067,.083,.053];
export const strokes=hits.map((b,j)=>{
 const peak=beatTime(b);
 return {peak,x:xs[j],z:zs[j],start:peak-before[j],end:peak+after[j],depth:loads[j],
   flatten:Math.min(.228,.057+.267*loads[j])};
});
const first=strokes[0],last=strokes.at(-1)!;
const finale=beatTime(36)-last.end;
const up=40.94/finale,arrival=22.6;
const intervals=strokes.slice(1).map((v,j)=>v.start-strokes[j].end);
const flights=intervals.map((d,j)=>gravity*clockRate[j]**2*d*.5);
const incoming=[arrival,...flights],outgoing=[...flights,up];

// The bed/ball behave as two springs in series. Adjust a quarter-sine
// by a cubic with zero derivative at peak load. This preserves the velocity
// of the incoming and outgoing ballistic arcs, including the powered last jump.
function load(j:number,t:number){
 const k=strokes[j];
 if(t<k.start||t>k.end)return 0;
 const down=t<k.peak;
 const u=down?(t-k.start)/before[j]:(k.end-t)/after[j];
 const v=(down?incoming[j]*before[j]:outgoing[j]*after[j])/(k.depth+radius*k.flatten);
 return Math.sin(u*Math.PI*.5)+(v-Math.PI*.5)*u*(1-u)*(1-u);
}
function side(j:number,t:number,points:number[]){
 const i=Math.min(points.length-2,Math.max(0,j));
 return lerp(points[i],points[i+1],(t-strokes[i].peak)/(strokes[i+1].peak-strokes[i].peak));
}
export function stroke(t:number) {
 const k=strokes.findIndex(a=>t<=a.end&&t>=a.start);
 let x=0,z=0,y=radius,stretch=1,sink=0,lift=0;
 const j=strokes.findLastIndex(a=>t>=a.peak);
 if(k>=0){
  const a=strokes[k],p=load(k,t);
  const phase=smooth(a.start,a.end,t);
  x=lerp(side(k-1,t,xs),k===6?0:side(k,t,xs),phase);
  z=lerp(side(k-1,t,zs),k===6?0:side(k,t,zs),phase);
  stretch=1-a.flatten*p;
  sink=a.depth*p;
  y=radius*stretch-sink;
 }else if(t<first.start){
  const d=first.start-t;
  x=side(0,t,xs);z=side(0,t,zs);
  y+=arrival*d-.5*gravity*d*d;
  stretch+=.114*smooth(0,.043,d);
 }else if(t>last.end){
  const u=clamp((t-last.end)/finale);
  lift=u*(40.94-20.94*u);y+=lift;
  stretch+=.132*smooth(0,.054,u)*(1-smooth(.083,.72,u));
 }else{
  const dt=t-strokes[j].end;
  x=side(j,t,xs);z=side(j,t,zs);
  const u=dt/intervals[j];
  y+=dt*(flights[j]-.5*gravity*clockRate[j]**2*dt);
  stretch+=Math.min(.12,flights[j]*.011)*Math.abs(1-2*u)**1.5*
   smooth(0,.030,dt)*smooth(0,.026,intervals[j]-dt);
 }
 return {x,z,y,k,stretch,sink,lift};
}

// Each departing stroke leaves a damped radial wave fixed to the release
// point. Only the loaded patch tracks the marble. Radial propagation and a
// phase-inverted return from the bindings die out before the next accent.
export function cloth(t:number,state:ReturnType<typeof stroke>){
 const waves=strokes.filter(a=>t>a.end&&t-a.end<.64);
 const {x,z,sink}=state;
 const pressure=(r2:number)=>1/(1+.41*r2);
 function amplitude(X:number,Z:number){
  let h=-sink*pressure((X-x)**2+(Z-z)**2);
  for(const a of waves){
   const r=Math.hypot(X-a.x,Z-a.z);
   const age=t-a.end;
   const d=age-.018*r;
   const q=age-.018*(6.18-r);
   const pulse=(w:number)=>w<=0?0:Math.sin(48*w)*Math.exp(-12.6*w);
   h+=a.depth*.32*pressure(r*r)*(pulse(d)-.42*pulse(q))*(1-smooth(.36,.64,age));
  }
  return h;
 }
 // Residual tension cannot push fabric through the bottom hemisphere.
 const atLoad=amplitude(x,z)+sink;
 const influence=state.k>=0?1:smooth(.16,0,Math.max(0,state.y-radius));
 const height=(X:number,Z:number)=>{
  let h=amplitude(X,Z);
  if(influence>0){
   const rr=(X-x)**2+(Z-z)**2;
   h-=atLoad*influence*Math.exp(-2.8*rr);
   if(rr<.52){
    const bottom=state.y-radius*state.stretch*Math.sqrt(Math.max(0,1-rr*state.stretch/(radius*radius)));
    h=Math.min(h,bottom+.001);
   }
  }
  return h;
 };
 const edge=(a:number):[number,number]=>{
  const u=Math.sin(a),v=Math.cos(a),r=3.09;
  // Tangential pull on the seam also lengthens each individual steel coil.
  const ratio=sink*pressure((r*u-x)**2+(r*v-z)**2);
  const dim=r-Math.min(.129,.64*ratio+.052*sink);
  return [dim,height(dim*u,dim*v)];
 };
 return {height,edge};
}
