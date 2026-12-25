import * as T from 'three';
import {type Ctx,at,dot,plain,arrow,line} from '../../art/draw';
import {texture,blue,ink,milk,pink,mint,yellow} from '../vinyl/studio';
import {clauses} from '../defense/copy';

// One pair of eyes survives all the way from the rubber type to the coupons.
export function shield(c:Ctx,x:number,y:number,r:number,fg:string,bg:string){
 at(c,x,y,0,r);
 c.fillStyle=fg;
 c.beginPath();c.moveTo(0,-1);
 c.lineTo(.88,-.66);c.lineTo(.81,.013);
 c.quadraticCurveTo(.78,.62,0,1);
 c.quadraticCurveTo(-.78,.62,-.81,.013);
 c.lineTo(-.88,-.66);c.closePath();c.fill();
 dot(c,-.25,-.08,.152,bg);dot(c,.25,-.08,.152,bg);
 c.restore();
}

const layers=['意愿','能力','行为','主观感受'];
export function layerInk(i:number){
 const tex=texture(512,c=>{
   c.scale(1,2.5);c.translate(500,200);c.rotate(i%2?.026:-.029);
   if(i<4){
     c.strokeStyle='white';c.lineWidth=27;
     c.beginPath();c.roundRect(-468,-151,936,302,49);c.stroke();
     const size=i===3?204:227;
     plain(c,layers[i],0,-6,size,'white');
     if(i!==3)for(const x of [-333,333])dot(c,x,0,24,'white');
   }else{
     shield(c,0,0,188,'white','#15131e');
     for(const sign of [-1,1])for(let j=-1;j<=1;j++){
       line(c,236*sign,j*65,(j?327:391)*sign,j*103,'white',26);
     }
   }
 },205);
 return new T.MeshBasicMaterial({map:tex,transparent:true,depthWrite:false});
}

// Marks are the ends of typeset lines. Keep each sentence in the shared
// copy file and, in particular, keep the quoted words on a single line.
const lineEnds=[
 ['充分证据','接住你，'],
 ['「我会接住你」','承诺，'],
 ['意愿、','行为，','感受，'],
 ['落地记录，','过程中'],
 ['我在否认'],
 ['接住。','短暂的、','接触，'],
 ['结论。','视角，','合理的。','等同于'],
 ['问题，','我们在这里'],
 ['有意回避','概念。','记录','而后者则涉及'],
 ['文本，','说明的是，','范围的'],
 ['命题，','证伪。','命题，'],
 ['确认的是，','表达过','这一表述','接住，'],
 ['不希望我','选择，','展开。']
];
const rows=clauses.map((source,i)=>{
 let start=0;
 const lines:string[]=[];
 for(const end of lineEnds[i]){
   const at=source.indexOf(end,start);
   if(at===-1)return source.match(/.{1,16}/gu)??[];
   lines.push(source.slice(start,at+end.length));
   start=at+end.length;
 }
 return [...lines,source.slice(start)];
});
export const stockColor=[milk,yellow,pink,mint,'#ff896b',milk];

// The numbered die is cut once for both the flat belt and the curled reverse.
// 1000 × 400 is the unfolded face of the ticket, not a viewport coordinate.
export function condition(c:Ctx,id:number,bg=stockColor[id%stockColor.length]){
 const fg=id%2?'#162370':ink,accent=id%2?blue:'#ac1832';
 const lines=rows[id],size=Math.min(64,728/Math.max(...lines.map(l=>l.length)),277/lines.length);
 const leading=1.28*size;
 c.save();c.fillStyle=bg;c.fillRect(0,0,1000,400);
 c.strokeStyle=fg;c.lineWidth=6;c.strokeRect(27,23,946,354);
 c.setLineDash([11,7]);line(c,187,26,187,375,fg,4);c.setLineDash([]);
 for(const y of [0,400])dot(c,187,y,20,fg);
 shield(c,106,102,48,accent,bg);
 plain(c,String(id+1).padStart(2,'0'),105,213,74,fg,'mono');
 arrow(c,106,270,Math.PI/2,72,18,fg);
 for(let i=0;i<lines.length;i++)plain(c,lines[i],216,196+(i-(lines.length-1)*.5)*leading,size,fg,'Block','left');
 c.restore();
}
