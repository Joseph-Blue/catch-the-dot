import * as T from 'three';
import outlines from '../../data/creditpaths.json';

const type=outlines as Record<string,{width:number,path:(string|number)[][]}>;
const advance=(ch:string)=>type[ch].width*.001;

// Build each piece of metal only once. The bevel and the interior walls of
// the counters are true geometry, so they catch light as the type turns.
export function lettering(){
 const cast=new Map<string,T.ExtrudeGeometry>();
 function glyph(ch:string){
  const found=cast.get(ch);
  if(found)return found;
  const path=new T.ShapePath();
  const x=(v:number)=>v*.001-.5*advance(ch),y=(v:number)=>v*.001-.378;
  for(const op of type[ch].path){
   const n=op.slice(1) as number[];
   if(op[0]==='M')path.moveTo(x(n[0]),y(n[1]));
   else if(op[0]==='L')path.lineTo(x(n[0]),y(n[1]));
   else if(op[0]==='C'&&n.length===6)path.bezierCurveTo(
    x(n[0]),y(n[1]),x(n[2]),y(n[3]),x(n[4]),y(n[5]));
   else path.currentPath?.closePath();
  }
  const g=new T.ExtrudeGeometry(path.toShapes(),{depth:.186,bevelSize:.007,bevelThickness:.012,
    bevelSegments:3,steps:1,curveSegments:7});
  g.translate(0,0,-.198);
  cast.set(ch,g);
  return g;
 }
 return function line(parent:T.Group,str:string,material:T.Material,em:number,space:number,curve:number){
  const chars=Array.from(str);
  const width=em*(chars.reduce((sum,c)=>sum+advance(c),0)+space*(chars.length-1));
  const pieces:{letter:T.Mesh,x:number,y:number,u:number}[]=[];
  let pen=-.5*width;
  for(const ch of chars){
   const w=em*advance(ch),x=pen+.5*w,u=x/width+.5;
   if(ch!==' '){
    const y=curve*4*x*x/(width*width);
    const letter=new T.Mesh(glyph(ch),material);
    letter.position.set(x,y,0);
    letter.scale.setScalar(em);
    letter.rotation.z=Math.atan(8*curve*x/(width*width));
    parent.add(letter);
    pieces.push({letter,x,y,u});
   }
   pen+=w+space*em;
  }
  return {width,pieces};
 };
}

// Warm enamel on the faces, polished brass on the bevel, and a deeper
// lacquer in the recesses. The moving key is shared across all the letters.
export function finish(flash:{value:number},enamel:string,foot:string,side:string){
 return new T.ShaderMaterial({
  uniforms:{flash,top:{value:new T.Color(enamel)},foot:{value:new T.Color(foot)},side:{value:new T.Color(side)}},
  vertexShader:`
   varying vec3 localP,viewN;
   varying float glintAt;
   void main(){
    localP=position;
    viewN=normalMatrix*normal;
    gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
    glintAt=gl_Position.x/gl_Position.w-.21*gl_Position.y/gl_Position.w;
   }`,
  fragmentShader:`
   varying vec3 localP,viewN;
   varying float glintAt;
   uniform vec3 top,foot,side;
   uniform float flash;
   void main(){
    vec3 n=normalize(viewN);
    float l=dot(n,normalize(vec3(-.28,.81,.68)));
    float h=localP.y+.42;
    vec3 face=mix(foot,top,smoothstep(.0,.68,h));
    float depth=-localP.z;
    vec3 gold=mix(vec3(.31,.068,.008),vec3(1.,.71,.16),.5+.5*l);
    vec3 edge=side*(.45+.88*max(0.,l));
    edge=mix(edge,gold,(1.-smoothstep(.018,.049,depth))+.6*smoothstep(.142,.153,depth)*(1.-smoothstep(.168,.18,depth)));
    vec3 col=mix(edge,face*(.81+.29*max(0.,l)),1.-smoothstep(.0004,.006,depth));
    float hit=glintAt-flash;
    float strip=exp(-hit*hit*295.)+.62*exp(-hit*hit*4350.);
    col+=strip*vec3(.71,.59,.35)*(.36+.54*max(.0,n.z));
    col+=vec3(.75,.62,.35)*pow(max(0.,dot(n,normalize(vec3(.4,.55,.85)))),22.);
    gl_FragColor=vec4(col,1.);
   }`
 });
}
