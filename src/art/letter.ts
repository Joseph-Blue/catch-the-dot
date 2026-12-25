import {arc,clamp,hash,lerp,out,pop,ramp,smooth,TAU} from '../time';
import {at,blue,bone,Ctx,font,ink,red,yellow,white,spark,dot,line,box,plain,ellipse} from './draw';

export type Lettering={
 size:number;text:string;x:number;y:number;
 angle?:number;skew?:number;spacing?:number;curve?:number;
 front?:string|string[];back?:string;edge?:string;depth?:number;stroke?:number;
 span?:number;wave?:number;strength?:number;
 instant?:boolean;mini?:boolean;flat?:boolean;serif?:boolean;
 age?:number;pace?:number;paceByLetter?:number[];
 bounce?:number[];markup?:'stamp'|'leap'|'normal'|'type';last?:number;alternating?:number;
};
type Letter={char:string;size:number;x:number;y:number;sx:number;sy:number;angle:number;fill:string};
const position=(c:Ctx,l:Letter)=>{at(c,l.x,l.y,l.angle,l.sx,l.sy);c.font=font(l.size)};
export function letters(c:Ctx,options:Lettering){
 const {size,text,x,y,angle=0,skew=-.125,spacing=.979,curve=0,front=bone,back=red,edge=ink,depth=.066,stroke=.075,
 span=1,wave=0,strength=.024,instant=false,flat=false,serif=false,age=9,pace=.04,paceByLetter,bounce,markup='normal',alternating=0}=options;
 const list:Letter[]=[];
 for(let i=0;i<text.length;i++){
  const off=i-(text.length-1)*.5;
  const age1=instant?1:age-(paceByLetter?.[i]??i*pace);
  if(age1<0)continue;
  const u=ramp(0,.235,age1),b=pop(u),thud=bounce?.[i]??0;
  const q=off/Math.max(1,text.length*.5);
  const start=markup==='stamp'?1.65:markup==='type'?.8:markup==='leap'?.52:.33;
  const ss=lerp(start,1,b);
  const dy=markup==='stamp'?0:markup==='leap'?size*.72:markup==='type'?size*.04:size*.36;
  const width=1+(markup==='stamp'?-.06:.042)*arc(u);
  const vibrato=wave?strength*Math.sin(wave+off*1.32):0;
  const italic=alternating*(i%2?1:-1);
  list.push({char:text[i],size,x:off*size*spacing,y:curve*q*q+size*(vibrato-thud*.075)+dy*(1-b),sx:ss*width*(1+thud*.026),sy:ss*(1+thud*.12-vibrato),angle:.18*(1-b)*(i%2?1:-1)+italic+curve*2*q/(size*Math.max(1,text.length*.5)),fill:typeof front==='string'?front:front[i%front.length]})
 }
 at(c,x,y,angle,span,1);c.transform(1,0,skew,1,0,0);c.lineJoin='round';c.lineCap='round';c.textAlign='center';c.textBaseline='alphabetic';
 if(!flat){
  const base=Math.ceil(size*depth),outline=size*stroke;
  for(const pass of [0,1,2]){
   for(const l of list){
    position(c,l);if(serif)c.font=font(size,'Page');
    const baseline=size*.374;
    if(pass===0){c.lineWidth=outline*1.92;c.strokeStyle=edge;c.strokeText(l.char,-base*.47,baseline+base)}
    if(pass===1){c.lineWidth=outline*1.67;c.strokeStyle=edge;c.strokeText(l.char,0,baseline)}
    if(pass===2&&base>0){c.lineWidth=Math.max(1,outline*.6);c.strokeStyle=back;c.strokeText(l.char,-base*.42,baseline+base*.9);c.fillStyle=back;c.fillText(l.char,-base*.42,baseline+base*.9)}
    c.restore()
   }
  }
 }
 for(const l of list){position(c,l);if(serif)c.font=font(size,'Page');c.fillStyle=l.fill;
  if(!flat){c.lineWidth=Math.max(2,size*stroke*.55);c.strokeStyle=edge;c.strokeText(l.char,0,size*.374)}
  c.fillText(l.char,0,size*.374);
  c.restore()}
 c.restore()
}
export function seal(c:Ctx,label:string,x:number,y:number,r:number,angle:number,bg=yellow,fg=ink){
 at(c,x,y,angle);spark(c,-4,10,r,ink,0,23,.885);spark(c,0,0,r,ink,0,23,.885);spark(c,0,0,r*.963,bg,0,23,.885);
 ellipse(c,0,0,r*.768,r*.768,0,fg,r*.017);ellipse(c,0,0,r*.811,r*.811,0,fg,r*.007);
 plain(c,label,0,-1,r*(label.length===1?1:label.length===2?.61:.45),fg);c.restore()
}
export function strip(c:Ctx,x:number,y:number,w:number,h:number,a:number,label:string,bg=ink,color=bone){
 at(c,x,y,a);box(c,0,0,w,h,h*.12,bg);plain(c,label,0,-h*.025,Math.min(h*.64,w*.85/label.length),color);
 c.restore()
}
export function echo(c:Ctx,text:string,size:number,color:string,width:number,spacing=.965){
 c.lineJoin='round';c.strokeStyle=color;c.lineWidth=width;c.textAlign='center';c.textBaseline='alphabetic';c.font=font(size);
 for(let i=0;i<text.length;i++)c.strokeText(text[i],(i-(text.length-1)/2)*spacing*size,size*.375);
}
export function catchTitle(c:Ctx,b:number,kick:number){
 const t=b-56,scale=1+.037*kick;
 if(t<-.12||t>8.32)return;
 at(c,960,540,-.105+.01*Math.sin(b),scale*(1+.75*smooth(7.71,8.3,t)));
 c.globalAlpha*=1-smooth(7.72,8.13,t);
 const age=t*.41;
 // The two halves of the title cradle the orbiting period.
 for(let row=0;row<2;row++){
  const dy=row?234:-234,sg=row?1:-1;
  for(let k=0;k<2;k++) {
   const wing=(k-.5)*2;
   for(let r=0;r<3;r++){
    const w=(1-r*.18)*163*pop((t-row*.62-r*.11)/.7);
    if(w<=0)continue;
    line(c,wing*503,dy+sg*r*34,wing*(503+w),dy+sg*(r*52+9),ink,25-r*4);
    line(c,wing*503,dy+sg*r*34,wing*(503+w),dy+sg*(r*52+9),bone,12-r*3);
   }
  }
  letters(c,{x:0,y:dy*1.22,angle:row?.01:-.008,size:288,text:row?'接住你':'稳稳地',front:row?[bone,bone,yellow]:[bone,bone,yellow],back:blue,stroke:.079,depth:.078,spacing:1.036,curve:-90*sg,skew:-.13,age:age-row*.26+.026,pace:.067,wave:b*1.54,strength:.013});
 }
 spark(c,-562,-49,81*pop((age-.36)/.31),bone,b*.184);
 spark(c,613,42,48*pop((age-.55)/.37),yellow,-b*.24);
 c.restore()
}
