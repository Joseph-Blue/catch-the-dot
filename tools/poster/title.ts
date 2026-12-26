// The same bevelled type as the little paper theatre, seen from a lower,
// closer camera. The brass edge picks up the gate's light on its way round.
import * as T from 'three';
import {TypeCase} from '../../src/sets/keys/type';
import {overprint} from '../../src/sets/credits/composite';
import {free,rng} from '../../src/sets/afterglow/helpers';
import {spark} from '../../src/art/draw';
import {classic,wide,type Layout} from './layout';

export function title(renderer:T.WebGLRenderer,w:number,h:number,layout:Layout){
 const {height,titleX,titleY}=layout;
 const stage=new T.Scene();
 const camera=new T.PerspectiveCamera(33,w/h,250,4300);
 camera.zoom=wide.height/height;
 camera.position.z=540/Math.tan(camera.fov*Math.PI/360);
 camera.setViewOffset(w,h,(960-titleX)*w/1920,(height/2-titleY)*h/height,w,h);
 const type=new TypeCase(),over=overprint(),slate=new T.Group();
 stage.add(slate);
 slate.rotation.set(-.413,-.159,.123,'ZXY');
 const shaders=[0,1].map(row=>new T.ShaderMaterial({
  uniforms:{row:{value:row}},
  vertexShader:`
    varying vec3 p,n;
    varying float streak;
    void main(){
      p=position;
      n=normalMatrix*normal;
      gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      streak=(gl_Position.x-.51*gl_Position.y)/gl_Position.w;
    }`,
  fragmentShader:`
   uniform float row;
   varying vec3 p,n;
   varying float streak;
   void main(){
     vec3 N=normalize(n);
     float l=dot(N,normalize(vec3(.45,.81,.57)));
     float d=clamp((.156-p.z)/.164,0.,1.);
     float h=clamp(p.y+.50,0.,1.);
     float w=sin(streak*10.13-.6);
     float gloss=pow(.5+.5*w,7.);
     vec3 pearl=mix(vec3(.692,.679,.826),vec3(1.,.988,.907),smoothstep(.02,.53,h));
     vec3 sun=mix(vec3(1.,.295,.006),vec3(1.,.857,.144),smoothstep(.0,.84,h));
     vec3 enamel=mix(pearl,sun,row);
     enamel+=vec3(.186,.133,.114)*smoothstep(.521,.543,h+.169*p.x);
     enamel+=vec3(.38,.21,.13)*gloss*(.36+.51*h);
     vec3 rim=mix(vec3(.447,.143,.036),vec3(1.,.946,.636),.5+.5*l);
     vec3 side=mix(vec3(.025,.054,.479),vec3(.73,.044,.021),row);
     side*=.38+.39*max(l,0.)+.43*sin(d*3.);
     float foil=(1.-smoothstep(.015,.129,d))+.87*smoothstep(.75,.775,d)*(1.-smoothstep(.825,.85,d));
     vec3 prop=mix(side,rim,foil);
     prop+=vec3(.88,.54,.174)*gloss*foil;
     prop+=vec3(.08,.082,.123)*smoothstep(.9,.96,d);
     vec3 col=mix(prop,enamel,1.-smoothstep(.0005,.007,d));
     gl_FragColor=vec4(col,1.);
   }`}));
 ['稳稳地','接住你'].forEach((str,i)=>{
  const {root,chars}=type.line(slate,str,shaders[i],shaders[i]);
  root.scale.setScalar(i?269:249);
  root.position.set(i?18:-16,i?-165:150,0);
  for(const [j,glyph] of chars.entries()){
   glyph.position.x*=1.04;
   glyph.position.y=j===1?-.009:.019;
   glyph.rotation.y=(j-1)*-.068;
  }
 });
 over.draw(renderer,stage,camera,w,h,1);
 over.dispose();
 free(stage);
}

type Ctx=CanvasRenderingContext2D;
function flare(c:Ctx,x:number,y:number,r:number,tone='#fff4d3'){
 c.save();
 c.translate(x,y);
 c.globalCompositeOperation='lighter';
 const core=c.createRadialGradient(0,0,0,0,0,r*1.6);
 core.addColorStop(0,tone+'a2');
 core.addColorStop(.17,tone+'29');core.addColorStop(.42,tone+'0f');
 core.addColorStop(1,tone+'00');
 c.fillStyle=core;c.fillRect(-r*1.6,-r*1.6,r*3.2,r*3.2);
 c.scale(.78,1.04);
 spark(c,0,0,r,tone,0,4,.093);
 c.restore();
}
export function imprint(c:Ctx,layout:Layout){
 const {height,heroX,heroY,zoom,titleX,titleY}=layout;
 const compact=layout===classic;
 const roll=rng(2048);
 c.save(); c.globalCompositeOperation='lighter';
 for(let i=0;i<1324*height/1080;i++){
  const x=roll()*1920,y=roll()*height,r=.25+1.55*roll()**8;
  if(compact?x>827&&x<1835&&y>294&&y<1270:x>895&&x<1811&&y>120&&y<1010)continue;
  c.globalAlpha=.11+.35*roll(); c.fillStyle=roll()<.53?'#89ceff':'#ffbc81';
  c.beginPath();c.arc(x,y,r,0,2*Math.PI);c.fill();
 }
 c.restore();
 c.save();
 c.translate(titleX-23,titleY-369);
 c.rotate(-.119);
 c.transform(1,0,-.12,1,0,0);
 c.font='900 39px Block';
 c.textBaseline='middle';
 c.textAlign='center';
 c.letterSpacing='8px';
 c.fillStyle='#ffedbd';
 c.fillText('CATCH THE DOT',0,0);
 for(const s of [-1,1]){
   c.save();c.scale(s,1);
   spark(c,253,1,12,'#ffcd47',0,4,.38);
   for(let j=0;j<3;j++){
     const y=-7+8*j;
     c.beginPath();
     c.moveTo(271,y-2.6);c.lineTo(364-j*17,y-2.6);c.lineTo(358-j*17,y+2.6);c.lineTo(271,y+2.6);c.fill();
   }
   c.restore();
 }
 c.restore();
 // Keep the four specular glints registered to the eye and wing tips.
 c.save();c.translate(heroX,heroY);c.scale(zoom,zoom);c.translate(-wide.heroX,-wide.heroY);
 flare(c,1130,250,15);
 flare(c,1295,329,32);
 flare(c,1812,658,24);
 flare(c,905,994,35,'#ffce67');
 c.restore();
 flare(c,titleX+28,titleY-260,30);
 flare(c,titleX-355,titleY+61,19,'#ffdd86');
 flare(c,62,319,12,'#beeaff');
 if(compact){
   flare(c,1682,203,21,'#ffeac1');
   flare(c,524,1002,15,'#ffdda1');
   flare(c,1139,1176,15,'#a9dcff');
   flare(c,1403,1308,25,'#a9e8ff');
   return;
 }
 flare(c,1681,94,21,'#ffeac1');
 flare(c,697,936,15,'#ffdda1');
 flare(c,391,61,8,'#c1eaff');
 flare(c,1349,915,15,'#a9dcff');
 flare(c,1484,984,25,'#a9e8ff');
}
