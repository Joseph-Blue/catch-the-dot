import * as T from 'three';
import {makeCanvas} from '../../preview';
import {box, dot, line, plain, type Ctx} from '../../art/draw';
import {offer} from '../defense/copy';

const navy='#131f53',blue='#244784',ruby='#d32b20',paper='#fff3d6';
const title='整理成一张表格';

function seal(c:Ctx,x:number,y:number,rad:number){
  c.save();c.translate(x,y);c.rotate(-.14);
  c.strokeStyle=ruby;
  for(const [r,w] of [[rad,7],[rad-10,2]]){
    c.lineWidth=w;c.beginPath();c.arc(0,0,r,0,Math.PI*2);c.stroke();
  }
  plain(c,'?',0,-1,rad*1.5,ruby,'mono');
  c.restore();
}

// The head of the paper train. Its reverse is the full last offer, printed
// across the long dimension so it passes under the ball at the high angle.
export function reverseInk(c:Ctx){
  c.save();
  c.translate(500,500);c.scale(1,2.22/3.45);c.rotate(-Math.PI/2);
  c.fillStyle=paper;c.fillRect(-681,-360,1362,720);
  const x=-613;
  plain(c,'14',x+74,-236,90,ruby,'mono');
  plain(c,title,0,-245,89,navy);
  seal(c,546,-239,74);
  line(c,x,-147,613,-147,navy,5);
  const slices=offer.split(/(?<=表格，|证实、|推断，)/u);
  slices.forEach((s,i)=>plain(c,s,x,-70+81*i,53,blue,'Block','left'));
  line(c,x,288,613,288,ruby,4);
  c.restore();
}

// This is a UV ink layer, laid on the uncreased stock. It follows all four
// hinges and the final valley fold. Its margins expose the original tape.
export function manifestInk(){
  const page=makeCanvas();
  page.width=2080;page.height=1200;
  const c=page.getContext('2d')!;
  c.scale(1.2,1.2);
  const mid=page.width/2/1.2;
  c.translate(mid,0);
  plain(c,title,0,184,100,navy);
  for(const dir of [-1,1]){
    for(let i=0;i<3;i++){
      const x=(408+61*i)*dir;
      line(c,x,178,x+26*dir,178,ruby,9);
    }
    line(c,386*dir,198,648*dir,198,blue,3.5);
    line(c,588*dir,177,648*dir,177,blue,9);
  }
  const cells=[
    ['已经证实','你掉下去了',blue],
    ['合理推断','我想接住你',navy],
    ['尚待证实','我接住了你',ruby]
  ];
  const col=476;
  for(let i=0;i<3;i++){
    const [head,phrase,paint]=cells[i],x=(i-1)*col;
    box(c,x,352,col-7,143,8,paint);
    plain(c,head,x,345,84,paper);
    plain(c,phrase,x,514,78,navy);
    if(i<2){
      c.save();c.setLineDash([15,11]);line(c,x+col/2,431,x+col/2,818,navy,4);c.restore();
    }
  }
  line(c,-706,610,706,610,blue,3);
  // Read from left to right: a falling marble, a projected arc and a blank
  // inspection stamp. This red ring lands on the starboard side of the boat.
  c.lineCap='round';
  const fallen=(x:number,y:number)=>{
    dot(c,x,y,30,ruby);dot(c,x-12,y-8,5,paper);dot(c,x+11,y-8,5,paper);
  };
  for(const i of [-1,0,1])line(c,-col+i*26,646,-col+i*26,i===0?689:677,ruby,7);
  fallen(-col,736);
  line(c,-col-81,796,-col+81,796,blue,8);
  for(const d of [-1,1])line(c,-col+d*56,770,-col+d*72,748,ruby,6);
  fallen(-93,720);
  for(let i=0;i<9;i++){
    const k=i/8;
    dot(c,k*118-52,690-41*Math.sin(k*Math.PI)+42*k*k,6,blue);
  }
  c.beginPath();c.arc(73,737,57,.13,Math.PI-.13);c.strokeStyle=ruby;c.lineWidth=12;c.stroke();
  seal(c,col,718,77);
  c.lineCap='butt';line(c,-710,839,710,839,blue,6);
  c.save();c.setLineDash([10,10]);line(c,-710,854,710,854,blue,3);c.restore();
  const map=new T.CanvasTexture(page);
  map.anisotropy=8;map.colorSpace=T.SRGBColorSpace;
  return map;
}
