import * as T from 'three';
import {smooth} from '../time';
import type {Studio} from './vinyl/studio';

// The same curved sheet flies across the orbital lens and off the press.
// Keep its size in frame heights, at a safe depth in front of the ball.
export function orbitalMail(s:Studio,parent:T.Object3D){
 const seal=postage(400);
 const page=new T.PlaneGeometry(2.5,1.7,32,16);
 const p=page.attributes.position;
 for(let i=0;i<p.count;i++){
   const x=p.getX(i),y=p.getY(i);
   p.setZ(i,.044*Math.sin(x*2.95-y*.76)+.055*x*y);
 }
 const sheet=new T.Mesh(page,seal.material);
 parent.add(sheet);
 return (b:number)=>{
   const t=b-400;
   sheet.visible=t>-.92&&t<.68;
   if(!sheet.visible)return;
   const phase=t+.72*Math.max(t,0)**2;
   const lens=s.camera,depth=1.1,height=depth*2*Math.tan(lens.fov*Math.PI/360);
   sheet.scale.setScalar(height);
   sheet.quaternion.copy(lens.quaternion);
   sheet.rotateZ(.24+.23*(phase+.213));
   sheet.position.set(-2.25*phase*height,(1.44*phase+.055)*height,-depth)
     .applyQuaternion(lens.quaternion).add(lens.position);
   seal.update(400+phase);
   const clear=smooth(.02,.55,t);
   s.uniforms.blur.value*=t>0?clear:1-smooth(-.58,-.06,t);
   s.uniforms.rush.value*=1-smooth(-.75,-.1,t);
 };
}

// The orbital stamp bends with its sheet. On the next, differently sized
// pieces of stock the ink shares the lens projection across the cut.
export function postage(at:400|440){
 const offset={value:0};
 const material=new T.ShaderMaterial({
  uniforms:{phase:offset,station:{value:at===400},stock:{value:new T.Color('#fff4d6')}},
  vertexShader:`
   varying vec4 clip;
   varying vec2 paperUV;
   void main(){
     clip=projectionMatrix*modelViewMatrix*vec4(position,1.);
     paperUV=uv;
     gl_Position=clip;
   }`,
  fragmentShader:`
   uniform float phase;
   uniform bool station;
   uniform vec3 stock;
   varying vec4 clip;
   varying vec2 paperUV;
   mat2 turn(float a){return mat2(cos(a),sin(a),-sin(a),cos(a));}
   float line(float x,float w){return 1.-smoothstep(w-.003,w+.003,abs(x));}
   float segment(vec2 p,vec2 a,vec2 b,float w){
     vec2 d=b-a;
     return line(length(p-a-clamp(dot(p-a,d)/dot(d,d),0.,1.)*d),w);
   }
   float halfPlane(vec2 p,vec2 a,vec2 b){
     vec2 u=b-a;
     return smoothstep(-.003,.003,((p.x-a.x)*u.y-(p.y-a.y)*u.x)/length(u));
   }
   float wing(vec2 p,vec2 a,vec2 b,vec2 c){
     return halfPlane(p,a,b)*halfPlane(p,b,c)*halfPlane(p,c,a);
   }
   float grit(vec2 p){
     vec3 h=fract(p.xyx*vec3(.1221,.1371,.1057));
     h+=dot(h,h.zxy+13.92);
     return fract((h.x+h.y)*h.z);
   }
   void main(){
     if(phase>1.2){gl_FragColor=vec4(stock,1.);return;}
     vec2 uv=clip.xy/clip.w*vec2(.88888889,.5);
     float t=phase-.115;
     vec2 centre=vec2(1.87*t+.045,2.28*t);
     vec2 p=station?(paperUV-.5)*vec2(2.5,1.7)+vec2(.38,-.32):turn(.22+.29*t)*(uv-centre);
     float zoom=station?.271:.239+.052*t;
     vec2 q=p/max(.10,zoom);
     float ridge=p.x+.46*p.y-.30;
     q.x+=.09*max(0.,ridge);
     vec3 red=vec3(.76,.044,.018),blue=vec3(.018,.068,.50);
     vec3 ink=station?red:blue;
     float fibre=grit(floor(p*vec2(640.,1180.)));
     float crease=exp(-abs(ridge)*14.);
     float light=.974-.11*crease+.093*sign(ridge)*crease-.049*p.y+.035*(fibre-.5);
     vec3 paper=stock*light;
     // Cross the letterpress ridges with two bands of diagonal airmail tape.
     float edge=abs(p.y)-.374;
     float bar=fract((p.x+.72*p.y)*6.);
     float band=(1.-smoothstep(.026,.028,abs(edge)))*step(.08,fract(bar*2.));
     vec3 stripe=mix(blue,red,step(.5,bar));
     paper=mix(paper,stripe,.80*band);
     paper=mix(paper,ink,.72*(1.-smoothstep(.001,.0025,abs(edge+.043))));
     if(station){
       float hem=min((1.-paperUV.x)*2.5,paperUV.y*1.7);
       paper=mix(paper,stripe,.64*line(hem-.048,.012)*step(.1,fract(bar*2.)));
       paper*=1.-.15*exp(-hem*48.);
     }
     float r=length(q),an=atan(q.y,q.x);
     float paint=max(line(r-.975,.019),line(r-.781,.012));
     paint+=line(r-.918,.005);
     paint+=line(r-.850,.048)*step(.53,cos(48.*an));
     float wave=q.y+.098*sin(q.x*3.48);
     float marks=line(mod(wave+.097,.194)-.097,.012)*step(abs(wave),.50);
     paint+=marks*smoothstep(1.025,1.082,r)*.81;
     if(station){
       vec2 z=turn(-.21)*q;
       float ring=length(z*vec2(1.,3.36));
       float globe=length(z);
       float planet=(1.-smoothstep(.396,.402,globe))*(1.-line(z.y-.047,.015));
       float rim=line(ring-.615,.057);
       planet*=1.-line(ring-.615,.117)*step(z.y,0.);
       paint+=max(planet,rim*max(step(z.y,0.),step(.40,globe)));
       for(int i=0;i<3;i++){
         vec2 pt=i==0?vec2(.48,.29):i==1?vec2(-.36,.464):vec2(-.48,-.36);
         vec2 st=abs(q-pt);
         paint+=1.-smoothstep(.0018,.0022,(st.x+.016)*(st.y+.016));
       }
     }else{
       vec2 nose=vec2(.57,.36),left=vec2(-.58,.066),fold=vec2(-.194,-.115);
       paint+=wing(q,left,nose,fold);
       paint+=wing(q,vec2(-.118,-.144),nose,vec2(.20,-.485));
       paint+=wing(q,vec2(-.157,-.187),vec2(-.019,-.28),vec2(-.23,-.427));
       for(int i=0;i<3;i++){
         vec2 base=vec2(-.592,-.10-.10*float(i));
         paint+=segment(q,base,base+vec2(.235-.029*float(i),.031),.015);
       }
     }
     // Dry ink leaves a trace of the warm tooth of the paper.
     float coverage=(.77+.18*fibre)*clamp(paint,0.,1.);
     vec3 col=mix(paper,ink,coverage);
     gl_FragColor=vec4(col,1.);
   }`
 });
 return {material,update:(beat:number)=>{offset.value=beat-at}};
}
