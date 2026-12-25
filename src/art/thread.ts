import {clamp,frac,smooth,TAU} from '../time';

// A thread leaves the insertion point, then levels out at the candidate.
// Sample by arc length so the returning light moves evenly even on steep forks.
export function thread(c:CanvasRenderingContext2D,x:number,y:number,u:number,v:number,
 q:number,progress:number,picked:number,alpha:number,t:number,filtered:boolean){
 const p=clamp(progress),k=clamp(picked),a=clamp(alpha)*c.globalAlpha;
 const dx=u-x,dy=v-y,d=Math.hypot(dx,dy);
 if(p<=0||a<=.001||d<1)return;
 const w=Math.sqrt(clamp(q));
 const fork=.74*Math.exp(-Math.abs(dy)/134),bend=.44+.34*smooth(24,190,Math.abs(dy));
 const ripple=filtered?0:Math.min(3.5,d*.031)*Math.sin(t*2.35+dy*.019)*(1-k);
 const nodes=[{x,y,s:0}];
 for(let j=1;j<=32;j++){
  const f=j/32,g=1-f,z=f*f*(3-2*f);
  const xx=x+z*dx+3*dx*f*g*(g*fork-f*bend);
  const yy=y+z*dy+16*f*f*g*g*ripple;
  const prev=nodes[j-1];
  nodes.push({x:xx,y:yy,s:prev.s+Math.hypot(xx-prev.x,yy-prev.y)});
 }
 const total=nodes[32].s;
 const point=(f:number)=>{
  const s=clamp(f)*total;
  let i=1;
  while(i<32&&nodes[i].s<s)i++;
  const l=nodes[i-1],r=nodes[i],h=(s-l.s)/(r.s-l.s||1);
  return [l.x+(r.x-l.x)*h,l.y+(r.y-l.y)*h] as const;
 };
 c.save();
 c.shadowColor='transparent';c.lineCap='round';c.lineJoin='round';
 c.setLineDash([]);
 const ink=(k:number)=>'#'+[128+127*k,219-18*k,255-156*k].map(v=>Math.round(v).toString(16)).join('');
 const color=ink(smooth(0,.38,k));
 const path=new Path2D();
 path.moveTo(x,y);
 for(const n of nodes)if(n.s<p*total)path.lineTo(n.x,n.y);
 path.lineTo(...point(p));
 if(filtered){
  // Preserve the branch in the map without sending a pulse down it.
  c.setLineDash([4,6]);c.globalAlpha=a*.62;
  c.strokeStyle='#19183194';c.lineWidth=3;c.stroke(path);
  c.strokeStyle='#adadb6';c.lineWidth=1.5;c.stroke(path);
  c.restore();return;
 }
 const width=.87+1.69*w+.45*k;
 c.strokeStyle=color;
 for(const [scale,opacity] of [[6,.034],[2.7,.081],[1,.36+.23*w+.19*k]]){
  c.lineWidth=width*scale;c.globalAlpha=a*opacity;c.stroke(path);
 }
 function light(x:number,y:number,r:number,opacity:number,hue:string){
  const circle=new Path2D();circle.arc(x,y,r,0,TAU);
  c.fillStyle=hue;c.globalAlpha=a*opacity;c.fill(circle);
 }
 function spark(f:number,r:number,gain:number,hue:string){
  const [xx,yy]=point(f);
  const halo=c.createRadialGradient(xx,yy,0,xx,yy,4.6*r);
  halo.addColorStop(0,hue);halo.addColorStop(.4,hue+'43');halo.addColorStop(1,hue+'00');
  c.globalAlpha=a*gain*.55;c.fillStyle=halo;
  c.fillRect(xx-r*4.6,yy-r*4.6,r*9.2,r*9.2);
  light(xx,yy,r,.89*gain,hue);
  light(xx,yy,r*.56,gain,'#fffce8');
 }
 // Fine outward drift, a brighter moving tip while the branch is forming.
 const count=Math.min(11,Math.ceil(total/26));
 for(let i=0;i<count;i++){
  const f=frac((i+.28)/count+t*(.35+.13*w)+.03*Math.sin(i*4.33));
  if(f>=p)continue;
  const [xx,yy]=point(f);
  const strength=Math.sin(Math.PI*f)*(.68+.31*Math.sin(5.4*t+i*2.9));
  const spread=(.85+3.8*(i%3)/2)*strength;
  light(xx+spread*Math.cos(i*2.3+t),yy+spread*Math.sin(i*3.83+t),
   .93+.98*strength,(1-.59*k)*strength,'#c3f0ff');
 }
 spark(p,1.71+1.35*w,(1-.68*smooth(.78,1,p))*(1-k),color);
 if(k>0){
  const front=p*(1-k),gain=smooth(0,.12,k)*(1-.84*smooth(.87,1,k));
  const tail=Math.min(.41,42/total);
  for(let i=12;i>0;i--){
   const f=i/12,b=front+f*tail;
   if(b<=p)light(...point(b),(.46+.79*(1-f))*width,.52*(1-f)*gain,'#ffcb72');
  }
  spark(front,3.9+1.74*w,gain,'#ffd27b');
 }
 c.restore();
}
