import * as T from 'three';
import {Studio,group,flat,dome,seed,TAU,PI,cos,sin,ring,paint,texture,weld} from '../vinyl/studio';

// A hollow enamel planetarium. These stars stay behind both the overhead
// camera and the spring launcher's low camera, which share this set.
export function nightSky(s:Studio,base:T.Group){
 const sphere=group(base);
 const map=texture(3072,c=>{
  const dusk=c.createLinearGradient(0,0,0,1000);
  dusk.addColorStop(0,'#1a2261');dusk.addColorStop(.48,'#211349');
  dusk.addColorStop(.87,'#091547');dusk.addColorStop(1,'#15115b');
  c.fillStyle=dusk;c.fillRect(0,0,1000,1000);
  c.globalCompositeOperation='lighter';
  // A moving equirectangular backdrop needs both halves of each star or
  // cloud that straddles its longitude seam, including its soft outskirts.
  const wrap=(x:number,y:number,w:number,draw:()=>void)=>{
   const at=(u:number)=>{c.save();c.translate(u,y);draw();c.restore()};
   at(x);
   if(x<w)at(x+1000);
   if(x>1000-w)at(x-1000)
  };
  for(let j=0;j<210;j++){
   const x=j*1000/210,y=580+273*sin((x+84)*TAU/500)+117*(seed(j)-.5);
   const r=24+95*seed(j+42);
   wrap(x,y,.54*r,()=>{
    c.scale(.54,1);
    const g=c.createRadialGradient(0,0,0,0,0,r);
    g.addColorStop(0,j%3?'#0e1e5228':'#8c23742d');g.addColorStop(1,'#08011d00');
    c.fillStyle=g;c.fillRect(-r,-r,2*r,2*r)
   })
  }
  for(let j=0;j<5200;j++){
   const x=seed(771+j*2)*1000,y=seed(j*2+330)*955;
   const w=.19+.97*seed(j+50)**9;
   wrap(x,y,7*w,()=>{
    c.scale(.51/Math.max(.3,sin(PI*y/1000)),1);
    c.fillStyle=j%3?'#bae5ff':'#ffe397';
    c.globalAlpha=.17+.72*seed(59+j);
    c.beginPath();c.arc(0,0,w,0,TAU);c.fill();
    if(w>1.08){
     c.fillRect(-w*.22,-w*4,w*.44,w*8);c.fillRect(-w*4,-w*.22,w*8,w*.44)
    }
   })
  }
 },1536);
 map.wrapS=T.RepeatWrapping;
 const fabric=new T.MeshBasicMaterial({side:T.BackSide,map,depthWrite:false});
 const sky=dome(sphere,fabric,[0,0,0],52,96);
 sky.castShadow=sky.receiveShadow=false;
 const satellites=group(base);
 function planet(x:number,y:number,z:number,r:number,teal:boolean){
  const root=group(satellites,x,y,z);
  const matter=paint('#ffffff',.46,.12);
  matter.map=texture(768,c=>{
   const g=c.createLinearGradient(0,0,0,1000);
   const spectrum=teal?['#c8fcff','#52becd','#265abb','#259cdd','#122f82','#1c266d']:
    ['#ffb547','#ff7189','#cd4477','#ff9068','#7c349b','#3e1d77'];
   spectrum.forEach((h,i)=>g.addColorStop(i/5,h));
   c.fillStyle=g;c.fillRect(0,0,1000,1000);
   for(let j=0;j<69;j++){
    const y=seed(j*11)*1000;
    c.strokeStyle=j%4?'#ffefce30':'#11162f3a';c.lineWidth=2+12*seed(j);
    c.beginPath();
    for(let k=0;k<=128;k++)c.lineTo(k*1000/128,y+11*cos(TAU*k/64+j*.028)+4*sin(TAU*k/16+y*.033));
    c.stroke();
   }
  },384);
  const globe=dome(root,matter,[0,0,0],r);
  globe.rotation.x=1.07;globe.castShadow=false;
  for(const [d,w,mat] of [[1.34,.024,s.gold],[1.48,.074,teal?flat('#7bbbe9'):flat('#fac587')],[1.64,.014,s.ivory]] as [number,number,T.Material][]){
   const lane=ring(root,mat,[0,0,0],r*d,r*w);
   lane.rotation.x=1.07;lane.castShadow=false;
  }
  root.rotation.y=teal?-.47:.63;
  return {root,globe}
 }
 const a=planet(-8.89,-1.55,1.08,1.19,true),b=planet(8.88,-1.41,-2.52,1.35,false);
 // Wide bronze orbits pass behind the table. Real parallax keeps the
 // approaching rim and the more distant planets at different speeds.
 const track=group(base);
 for(const r of [7.46,7.62,9.92,10.11,12.35]){
  ring(track,r===7.62||r===10.11?flat('#735090'):s.brass,[0,-3.18,0],r,.019,156,6);
 }
 for(let j=0;j<30;j++){
  const a=j*TAU/30,r=9.92;
  dome(track,j%3?s.gold:flat('#e1b673'),[cos(a)*r,-3.18,sin(a)*r],j%3?.07:.126,10);
 }
 weld(track);track.traverse(o=>o.castShadow=false);
 return (beat:number)=>{
  const t=beat-312;
  sphere.rotation.y=.024*t;
  track.rotation.y=-.036*t;
  a.root.position.z=1.08+.24*t;b.root.position.z=-2.52+.161*t;
  a.globe.rotation.y=.19*t;b.globe.rotation.y=-.14*t;
 }
}
