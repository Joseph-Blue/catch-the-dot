import * as T from 'three';
import {Atmosphere,params,V} from './helpers';

const paperVS=`
attribute vec3 graphic;
attribute float stamp;
attribute vec3 miniature;
uniform float nest;
varying float print;
varying vec3 world,tint,localN,p;
void main(){
  p=position;print=stamp;
  tint=graphic;
  vec3 placed=position;
  if(nest>0.)placed=mix(position,miniature,nest);
  world=(modelMatrix*vec4(placed,1.)).xyz;
  localN=normalize(mat3(modelMatrix)*normal);
  gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
}
`;
const paperFS=`
${params}
varying vec3 world,tint,localN,p;
varying float print;
float band(float x,float h){
  float aa=max(.0004,fwidth(x)*.63);
  return 1.-smoothstep(h-aa,h+aa,abs(x));
}
float stroke(vec2 p,vec2 a,vec2 b){
  vec2 d=b-a;
  return length(p-a-d*clamp(dot(p-a,d)/dot(d,d),0.,1.));
}
void main(){
  vec3 n=normalize(localN);
  if(!gl_FrontFacing)n=-n;
  vec3 eye=normalize(cameraPosition-world);
  vec3 base=tint;
  float side=step(.36,abs(p.z))*step(p.y,.73);
  float margin=abs(p.x)*.265+.43-p.y;
  vec2 ink=vec2(p.x,p.z+2.*p.y)*72.;
  float tooth=.48*gnoise(ink)+.27*gnoise(ink*2.37)+.15*gnoise(ink*5.23)+.10*gnoise(ink*vec2(.49,6.91));
  float line=band(margin-.064,.015)+band(margin-.118,.004);
  vec3 red=vec3(.89,.17,.109);
  vec3 blue=vec3(.075,.095,.291);
  if(print>.5){
    base=mix(base,red,min(1.,line*.98)*smoothstep(-.004,.06,abs(p.x)));
    float printEdge=band(margin-.191,.018)*.61;
    float seq=fract((p.x+p.y*.27)*8.);
    base=mix(base,blue,printEdge*(1.-smoothstep(.38,.45,seq)));
    // The question on the last cell becomes a check when the hull
    // takes the weight of the red dot. Print it before lighting/reflection.
    float contact=smoothstep(491.94,492.17,tempo);
    float throb=sin(PI*smoothstep(491.95,492.81,tempo));
    vec2 pos=vec2((p.x-.99)*sign(p.z),p.y-.329)/(1.+.18*throb);
    float radius=length(pos);
    float seal=band(radius-.157,.010)+band(radius-.13,.004);
    vec2 c=pos-vec2(.0,.041);
    float hook=band(length(c)-.049,.016)*smoothstep(-.05,.01,max(c.y,c.x-.035));
    hook+=band(stroke(pos,vec2(.048,.036),vec2(.0,-.019)),.016);
    hook+=band(stroke(pos,vec2(.0,-.019),vec2(0.,-.033)),.016);
    hook+=band(length(pos-vec2(0.,-.079)),.017);
    float tick=band(min(stroke(pos,vec2(-.092,.001),vec2(-.024,-.061)),
                     stroke(pos,vec2(-.024,-.061),vec2(.088,.079))),.022);
    base=mix(base,red,min(1.,seal+mix(hook,tick,contact))*side);
    base+=throb*vec3(.77,.28,.085)*side*(1.-smoothstep(.084,.29,radius));
    vec2 q=vec2(p.x+.84,p.y-.292);
    float dots=length(vec2(q.x-.129*clamp(round(q.x/.129),-1.,1.),q.y));
    base=mix(base,blue,band(dots,.027)*side);
    float fine=band(p.y-.094,.008)*.79;
    base=mix(base,blue,fine*side);
  }
  float front=max(0.,dot(n,normalize(sun+vec3(.14,.49,.18))));
  float behind=max(0.,dot(-n,sun));
  float daylight=sat(.41+.24*n.y+.32*front+.11*n.x);
  vec3 ambient=mix(vec3(.184,.194,.472),vec3(.56,.568,.81),daylight);
  ambient=mix(ambient,vec3(.234,.274,.586),dusk*.49);
  vec3 direct=vec3(.935,.546,.239)*(.22+front*.56+behind*.375+.062*heat);
  float occlusion=1.-.52*exp2(-abs(p.y)*4.6);
  if(print>.5){
    occlusion*=.959+.14*smoothstep(.21,.6,p.y);
    occlusion*=1.-.092*exp2(-abs(p.x)*11.);
  }else{
    occlusion*=.67+.38*smoothstep(.31,1.16,p.y);
  }
  vec3 col=(ambient+direct)*base*occlusion;
  col+=vec3(.12,.216,.332)*exp2(-sq(p.y-.089)*174.)*smoothstep(.13,.9,n.z);
  if(print>.5)col+=vec3(.24,.107,.014)*exp2(-abs(margin)*24.);
  if(print<.5)col*=.87+.235*n.x+.22*n.y;
  float pale=.5+.5*dot(n,eye);
  float distanceBall=max(.0,length(jewel-world)-heart);
  float light=exp2(-4.39*distanceBall);
  col=col*(1.-light*.32)+vec3(.45,.038,.012)*light;
  col+=vec3(.157,.14,.094)*pow(1.-pale,2.);
  col+=(tooth-.5)*.135*base;
  float crest=smoothstep(.71,1.46,p.y)*.064;
  col+=vec3(1.,.48,.19)*crest;
  gl_FragColor=vec4(col,1.);
}
`;
const ballVS=`
varying vec3 world,worldN;
void main(){
  world=(modelMatrix*vec4(position,1.)).xyz;
  worldN=normalize(mat3(modelMatrix)*normal);
  gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
}
`;
const ballFS=`
${params}
varying vec3 world,worldN;
void main(){
  vec3 n=normalize(worldN);
  vec3 eye=normalize(cameraPosition-world);
  vec3 reflected=reflect(-eye,n);
  float rim=1.-sat(dot(n,eye));
  float v=dot(n,normalize(vec3(-.57,.78,.23)));
  vec3 ruby=vec3(.57,.019,.052);
  vec3 lacquer=vec3(1.045,.136,.055);
  float glow=.44+.53*n.y-.18*n.x;
  vec3 col=mix(ruby,lacquer,sat(glow));
  col+=vec3(.18,.089,.032)*max(0.,v);
  col+=vec3(.43,.07,.016)*pow(sat(-.72*n.y+.25),2.);
  col+=vec3(.16,.044,.017)*smoothstep(.045,.16,reflected.y);
  vec3 flare=normalize(vec3(-.64,.64,.47));
  float spec=length(reflected-flare);
  float specSun=length(reflected-sun);
  float bounce=length(reflected-normalize(vec3(.64,.74,-.17)));
  col+=vec3(1.26,.96,.78)*exp2(-spec*spec*42.);
  col+=vec3(.39,.29,.23)*exp2(-spec*spec*5.7);
  col+=vec3(2.59,1.52,.69)*exp2(-specSun*specSun*21.);
  col+=vec3(.84,.259,.09)*exp2(-bounce*bounce*9.);
  float horizon=abs(reflected.y-.085);
  col+=vec3(.85,.28,.075)*exp2(-horizon*13.)*smoothstep(.46,.96,rim);
  col+=(sunset()+vec3(.24,.15,.142))*pow(rim,2.4)*.92;
  float line=abs(reflected.y-.68+.16*reflected.x);
  col+=vec3(1.,.62,.44)*exp2(-line*36.)*(1.-flight*.85)*smoothstep(.19,.33,reflected.x)*(1.-smoothstep(.64,.84,reflected.x));
  float night=flight*smoothstep(32.,37.8,epoch);
  vec3 outer=mix(vec3(.914,.093,.036),vec3(.364,.016,.087),.5-.38*n.y);
  outer+=vec3(.86,.227,.044)*pow(rim,1.53);
  outer+=vec3(1.67,.825,.231)*pow(rim,4.6);
  outer+=vec3(.86,.47,.17)*exp2(-spec*spec*17.);
  outer+=vec3(.27,.116,.203)*exp2(-bounce*bounce*4.6);
  col=mix(col,outer,night*.83);
  col+=vec3(.49,.15,.025)*white;
  gl_FragColor=vec4(col,1.);
}
`;
type Point=[number,number,number];
function hull(){
  const pos:number[]=[],clr:number[]=[],mark:number[]=[];
  const cream:Point=[1.047,.99,.917], ivory:Point=[.982,.925,.905], peach:Point=[1.018,.857,.746];
  const coral:Point=[1.18,.215,.103], marine:Point=[.22,.31,.71], sky:Point=[.658,.81,.977];
  const tri=(a:Point,b:Point,c:Point,c1=cream,c2=c1,c3=c1,printed=0)=>{
    mark.push(printed,printed,printed);
    pos.push(...a,...b,...c);clr.push(...c1,...c2,...c3);
  };
  const box=(a:Point,b:Point,c:Point,d:Point,col=cream,second=col)=>{
    tri(a,b,c,col);tri(a,c,d,second);
  };
  const blend=(v:Point,w:Point,t:number):Point=>[v[0]+(w[0]-v[0])*t,v[1]+(w[1]-v[1])*t,v[2]+(w[2]-v[2])*t];
  for(const side of [-1,1]){
    const center:Point=[0,.43,.721*side];
    const floor:Point=[0,-.09,.5*side];
    for(const dir of [-1,1]){
      const bow:Point=[2.34*dir,1.05,0];
      const keel:Point=[1.31*dir,-.047,.372*side];
      const inner:Point=[0,.32,.595*side];
      const base:Point=[0,.029,0];
      const mid:Point=[1.49*dir,.15,0];
      const lip=blend(bow,inner,.89);
      const tail:Point=[.41*dir,.3,.19*side];
      tri(bow,center,keel,cream,cream,ivory,1);
      tri(keel,center,floor,ivory,cream,peach,1);
      tri(floor,keel,base,marine);
      tri(base,keel,mid,peach);
      tri(bow,keel,mid,ivory);
      tri(center,inner,bow,peach);
      tri(lip,inner,center,coral);
      tri(inner,mid,bow,sky);
      tri(inner,mid,tail,ivory);
      tri(tail,base,mid,peach);
      tri(center,inner,floor,peach);
      tri(inner,floor,base,ivory);
      tri(inner,base,tail,peach);
      tri(inner,base,mid,sky);
      const top=blend(bow,center,.98);
      box(bow,top,blend(top,inner,.12),blend(bow,inner,.012),coral,coral);
    }
  }
  // Two folded triangular leaves form the raised central ridge of the boat.
  const ridgeStart=pos.length;
  const tip:Point=[.51,1.52,-.098];
  const stern:Point=[1.64,.243,0];
  const foremost:Point=[-.43,.243,-.027];
  for(const s of [-1,1]){
    const ridge:Point=[.51,.26,.455*s-.04];
    const rear:Point=[.78,.33,.394*s-.045];
    tri(tip,foremost,ridge,ivory,peach,ivory);
    tri(tip,ridge,stern,cream,ivory,cream);
    tri(ridge,rear,stern,sky);
    const a=blend(ridge,foremost,.035),b=blend(ridge,stern,.018);
    a[2]+=.007*s;b[2]+=.007*s;
    tri(tip,a,b,peach,marine,marine);
    const redTip:Point=[tip[0],tip[1]+.006,tip[2]+.001*s];
    const left=blend(tip,foremost,.205);
    const middle=blend(tip,ridge,.205);
    const right=blend(tip,stern,.205);
    for(const v of [left,middle,right])v[2]+=.003*s;
    tri(redTip,left,middle,coral);
    tri(redTip,middle,right,coral);
    for(const [a0,b0] of [[foremost,ridge],[ridge,stern]]){
      const a1=blend(tip,a0,.262), a2=blend(tip,a0,.282);
      const b1=blend(tip,b0,.262), b2=blend(tip,b0,.282);
      for (const v of [a1,b1,a2,b2])v[2]+=.005*s;
      box(a1,a2,b2,b1,marine);
    }
  }
  const g=new T.BufferGeometry();
  // Fold the hull and mast separately to their landmarks in coda/miniatures.
  // The ink stays on the original paper coordinates as each facet moves.
  const miniature:number[]=[];
  for(let i=0;i<pos.length;i+=3){
    const x=pos[i],y=pos[i+1],z=pos[i+2];
    if(i<ridgeStart)miniature.push(x*1.319/2.34,y*.694/1.05,z*.45/.721);
    else miniature.push(.645+(x-.51)*(x<.51?.492/.94:.367/1.13),
      .161+(y-.243)*.992/1.277+.114*Math.max(0,x-.51)/1.13,(z+.098)*.236/.455-.041);
  }
  g.setAttribute('miniature',new T.Float32BufferAttribute(miniature,3));
  g.setAttribute('stamp',new T.Float32BufferAttribute(mark,1));
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  g.setAttribute('graphic',new T.Float32BufferAttribute(clr,3));
  g.computeVertexNormals();
  return g;
}
export function vessel(u:Atmosphere){
  const nest={value:0};
  const mat=new T.ShaderMaterial({uniforms:{...u,nest},vertexShader:paperVS,fragmentShader:paperFS,side:T.DoubleSide});
  const boat=new T.Mesh(hull(),mat);
  const ruby=new T.Mesh(new T.SphereGeometry(1,96,64),new T.ShaderMaterial({uniforms:u,vertexShader:ballVS,fragmentShader:ballFS}));
  const center=V(-.644,.716,.037);
  return {boat,ruby,center,nest};
}
