import { TAU,hash,lerp,clamp,frac } from '../time';
export type Ctx=CanvasRenderingContext2D;
export const W=1920,H=1080;
export const blue='#263dff',ink='#15131e',bone='#fff5d9',red='#ff3c24',yellow='#ffdb36',mint='#51ebc7',peach='#ffafcb',plum='#351670',white='#fffdf4',sky='#6dcaff',dim='#251f36';
let fontsLoaded:Promise<void>|null=null;
export function loadFonts(base:string){
 return fontsLoaded??=Promise.all([['Block','900'],['Page','600']].map(async([name,weight])=>{
 const font=new FontFace(name,'url("'+base+'fonts/'+name+'.woff2")',{weight,display:'block'});
 const fonts=typeof document==='undefined'?(globalThis as unknown as {fonts:FontFaceSet}).fonts:document.fonts;
 fonts.add(await font.load());
 })).then(()=>{});
}
export const font=(size:number,kind='Block')=>kind==='mono'?'bold '+size+'px "Source Code Pro","Liberation Mono",monospace':kind==='Page'?'600 '+size+'px Page,"Noto Serif CJK SC",serif':'900 '+size+'px Block,"Noto Sans CJK SC",sans-serif';
export const fill=(c:Ctx,color:string)=>{c.fillStyle=color;c.fillRect(-2,-2,W+4,H+4)};
export function at(c:Ctx,x:number,y:number,angle=0,sx=1,sy=sx){c.save();c.translate(x,y);c.rotate(angle);c.scale(sx,sy)}
export function dot(c:Ctx,x:number,y:number,r:number,color:string|CanvasGradient){
 if(r<.01)return;c.fillStyle=color;c.beginPath();c.arc(x,y,r,0,TAU);c.fill();
}
export function box(c:Ctx,x:number,y:number,w:number,h:number,r:number,bg:string,stroke?:string,sw=2){
 c.fillStyle=bg;c.beginPath();c.roundRect(x-w/2,y-h/2,w,h,r);c.fill();if(stroke){c.strokeStyle=stroke;c.lineWidth=sw;c.stroke()}
}
export function line(c:Ctx,x:number,y:number,u:number,v:number,color:string,w=3){c.strokeStyle=color;c.lineWidth=w;c.beginPath();c.moveTo(x,y);c.lineTo(u,v);c.stroke()}
export function plain(c:Ctx,text:string,x:number,y:number,size:number,color=ink,face='Block',align:CanvasTextAlign='center'){
 c.textAlign=align;c.textBaseline='alphabetic';c.font=font(size,face);c.fillStyle=color;c.fillText(text,x,y+size*(face==='mono'?.32:.366));
}
export function spark(c:Ctx,x:number,y:number,r:number,color:string,a=0,spikes=4,notch=.23){
 if(r<.1)return;at(c,x,y,a);c.fillStyle=color;c.beginPath();
 for(let j=0;j<spikes;j++){
  const point=(i:number,s=1)=>[Math.cos(i*TAU/spikes)*r*s,Math.sin(i*TAU/spikes)*r*s] as const;
  if(!j)c.moveTo(...point(j));
  if(spikes===4)c.bezierCurveTo(...point(j,notch),...point(j+1,notch),...point(j+1));
  else {c.lineTo(...point(j+.5,notch));c.lineTo(...point(j+1))}
 }
 c.closePath();c.fill();c.restore()
}
export function ellipse(c:Ctx,x:number,y:number,rx:number,ry:number,angle:number,color:string,width=4,from=0,to=TAU){
 c.strokeStyle=color;c.lineWidth=width;c.beginPath();c.ellipse(x,y,rx,ry,angle,from,to);c.stroke()
}
export function arrow(c:Ctx,x:number,y:number,angle:number,len:number,w:number,col:string) {
 at(c,x,y,angle);c.fillStyle=col;c.beginPath();c.moveTo(0,-w/2);c.lineTo(len-1.95*w,-w/2);c.lineTo(len-1.95*w,-w*1.6);c.lineTo(len,0);c.lineTo(len-1.95*w,w*1.6);c.lineTo(len-1.95*w,w/2);c.lineTo(0,w/2);c.closePath();c.fill();c.restore()
}
export function pointer(c:Ctx,x:number,y:number,size:number,color=bone,angle=0) {
 at(c,x,y,angle,size/100);c.lineJoin='round';
 for(let j=1;j>=0;j--){at(c,j*3,j*7);c.fillStyle=j?ink:color;c.strokeStyle=ink;c.lineWidth=6;c.beginPath();
 c.moveTo(0,0);c.lineTo(8,89);c.lineTo(28,68);c.lineTo(49,106);c.lineTo(68,96);c.lineTo(47,58);c.lineTo(79,53);c.closePath();c.fill();c.stroke();c.restore()}c.restore()
}
export function orb(c:Ctx,x:number,y:number,r:number,mode=0){
 if(r<.1)return;
 const g=c.createRadialGradient(x-r*.38,y-r*.46,0,x,y,r);
 const colors=[[bone,'#ff8c60','#ff4521','#f92c18','#b00313','#ec524b'],[white,'#acecfb','#5d9cff','#184fff','#0815ae','#9b8ffc'],[white,'#fff391','#ffdd2f','#ffbe0a','#de5806','#ffd551']][mode];
 [0,.16,.45,.76,.939,1].forEach((s,i)=>g.addColorStop(s,colors[i]));
 dot(c,x,y,r,g);at(c,x,y,-.69);const h=c.createLinearGradient(0,-r,0,-r*.4);h.addColorStop(0,'#ffffffff');h.addColorStop(1,'#ffffff0a');
 c.fillStyle=h;c.beginPath();c.ellipse(0,-.66*r,.397*r,.154*r,0,0,TAU);c.fill();
 dot(c,-r*.47,-r*.49,r*.072,'#fff9dbb0');c.restore()
}
export function dots(c:Ctx,x:number,y:number,w:number,h:number,r:number,stride:number,color:string,off=0) {
 c.fillStyle=color;c.beginPath();for(let j=0;j*stride<h;j++)for(let i=0;i*stride<w;i++){
 const a=x+(i+(j%2)*.5)*stride+off,b=y+j*stride;c.moveTo(a+r,b);c.arc(a,b,r,0,TAU)
 }c.fill()
}
export function confetti(c:Ctx,time:number,intensity:number,colors:string[],count=56,ox=960,oy=540) {
 for(let i=1;i<=count;i++){const f=frac(hash(i)*2+time*(.25+.5*hash(i+10))),a=hash(i*7)*TAU,d=(1-(1-f)**2)*lerp(420,1280,hash(227+i)),s=clamp(Math.sin(f*Math.PI)*2)*intensity;
  if(s<.05)continue;
  at(c,ox+Math.cos(a)*d,oy+Math.sin(a)*d*.67+f*f*165,a+f*11,s*Math.cos(a+f*8),s);
  const col=colors[i%colors.length];if(i%3===0)spark(c,0,0,11+i%17,col);else box(c,0,0,8+i%7,17+i%32,1,col);c.restore()
 }
}
