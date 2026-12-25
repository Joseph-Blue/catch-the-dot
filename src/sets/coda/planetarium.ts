import * as T from 'three';
import {Studio} from '../vinyl/studio';

// The celestial theatre is painted at infinity, behind every moving part.
// The far canopy turns with the crane; the closer proscenium stays aligned
// with the frame. Distances are in half-frame heights, not output pixels.
export function planetarium(s:Studio){
 const phase={value:0},view={value:new T.Vector3()};
 const backdrop=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
  uniforms:{phase,view},depthTest:true,depthFunc:T.AlwaysDepth,depthWrite:true,
  // Keep this pass between the listening room and the moving clockwork.
  // Its iris reveals the incoming room without affecting foreground depth.
  blending:T.CustomBlending,blendSrc:T.SrcAlphaFactor,blendDst:T.OneMinusSrcAlphaFactor,
  blendSrcAlpha:T.OneFactor,blendDstAlpha:T.OneMinusSrcAlphaFactor,
  vertexShader:'varying vec2 v;void main(){v=position.xy;gl_Position=vec4(position.xy,1.,1.);}',
  fragmentShader:`
   varying vec2 v;
   uniform float phase;
   uniform vec3 view;
   const float TAU=6.2831853;
   float hash2(vec2 p){
     vec3 h=fract(p.xyx*vec3(.1031,.1030,.0973));
     h+=dot(h,h.yzx+33.33);
     return fract((h.x+h.y)*h.z);
   }
   mat2 rotate(float a){return mat2(cos(a),-sin(a),sin(a),cos(a));}
   float bell(float x,float radius){float d=x/radius;return exp(-d*d);}
   vec3 canopy(vec2 v,float p){
     vec3 sky=vec3(0.);
     // A narrow twinkling star field behind the soft lamps. No repeating
     // zoom: each polar layer keeps its scale and its own angular velocity.
     for(int i=0;i<2;i++){
       float n=float(i);
       vec2 uv=rotate(p*(.027+.011*n)+view.x*.023)*v*(8.+7.*n);
       vec2 k=floor(uv);
       float h=hash2(k);
       vec2 f=fract(uv)-.28-.44*vec2(h,hash2(k+1.73));
       float dist=length(f);
       float pulse=.51+.48*sin(h*124.+p*(.68+2.*h));
       float spot=bell(dist,.026+.033*h)+.124*bell(dist,.125);
       sky+=vec3(.75,.913,1.)*spot*pulse*smoothstep(.42,.88,h);
     }
     return sky;
   }
   // An elliptical star train. The circular phase difference is continuous
   // through the -pi/pi seam, including the baked glow behind the bright head.
   vec3 train(vec2 q,float p,float angle,float flatness,float r,float t,float w){
     vec2 uv=rotate(angle)*q;
     uv.y/=flatness;
     float d=length(uv)-r;
     float a=atan(uv.y,uv.x);
     float trail=mod(t-a+TAU,TAU);
     float head=length(vec2(r*sin(t-a),d));
     float front=smoothstep(.35,.88,cos(t-a));
     float life=.66+.21*cos(a*2.+p*.24);
     vec3 col=vec3(.986,.615,.235)*life*(.21*bell(d,w)+.035*bell(d,w*4.));
     col+=vec3(1.,.699,.36)*exp(-4.*trail)*(.94*bell(d,1.5*w)+.182*bell(d,5.*w));
     col+=vec3(1.,.869,.612)*front*(2.2*bell(head,3.7*w)+.415*bell(head,13.*w));
     return col;
   }
   // Golden calibration scales echo the ball's armillary and record label.
   vec3 chart(vec2 q,float p,float rise,float reveal){
     vec2 uv=rotate(.13*sin(.414*p)+.061*view.x)*q;
     uv.y/=mix(.832,1.,rise);
     float r=length(uv),a=atan(uv.y,uv.x);
     float radius=1.326+.125*(1.-reveal)+.067*sin(.46*p);
     float d=r-radius;
     float turn=a/TAU-.006*p;
     float marks=abs(fract(turn*112.+.5)-.5);
     float major=abs(fract(turn*16.+.5)-.5);
     float index=(1.-smoothstep(.051,.128,marks))*bell(d,.028);
     index+=(1.-smoothstep(.015,.036,major))*bell(d,.056);
     float etch=bell(abs(d)-.07,.0042)+.55*bell(d-.091,.0028);
     etch+=.4*bell(d+.196,.003);
     float pin=bell(length(vec2(major*.54,d-.093)),.018);
     return vec3(1.,.76,.48)*(.27*index+.316*etch+.813*pin);
   }
   // Theatre wings with soft, directional fold highlights. Two strands
   // of incandescent bulbs hang on independently curved brass rails.
   vec3 wings(vec3 sky,vec2 q,float p,float pink,float rise){
     float side=sign(q.x);
     float x=abs(q.x),y=q.y;
     float bend=.299*pow(y+.245,2.);
     float wave=.05*sin(.273*p+side*1.36);
     float rail=x+bend+wave-.052*side*view.x+.03*view.y;
     float edge=1.641+.084*rise+.091*sin(.22*p+.74);
     float d=rail-edge;
     float t=rail*21.+y*.94+side*.26;
     float fold=.5+.5*cos(t+sin(t*1.97)*.24);
     vec3 velvet=mix(vec3(.058,.023,.168),vec3(.449,.009,.069),pink);
     velvet*=.212+1.083*pow(fold,2.);
     velvet+=vec3(.224,.071,.133)*pow(fold,8.)*(.67+.39*y);
     sky=mix(sky,velvet,smoothstep(-.019,.031,d));
     vec3 warm=vec3(1.,.553,.162);
     sky+=warm*(.306*bell(d,.014)+.192*bell(d-.096,.01));
     float cord=rail-edge+.246+.101*sin(.121*p)-.182*y+.105*y*y;
     sky+=warm*.187*bell(cord,.008);
     float u=y*5.622+.817*y*y*y+side*.59+.204*sin(p*.231);
     float v=y*7.522+.948*y*y*y+side*.41+.207*cos(p*.261);
     float l0=length(vec2((fract(u+.5)-.5)/5.62,d-.048));
     float l1=length(vec2((fract(v+.5)-.5)/7.52,cord));
     float gain=.832+.117*sin(y*9.8-p*1.157+side);
     sky+=warm*(.364*bell(l0,.099)+.126*bell(l1,.067));
     sky+=vec3(1.,.793,.443)*gain*(1.263*bell(l0,.037)+.78*bell(l1,.019));
     return sky;
   }
   void main(){
     vec2 q=v*vec2(1.77778,1.);
     float d=length(q),a=atan(q.y,q.x),p=phase;
     float lift=smoothstep(6.,12.,p),pink=smoothstep(13.,17.,p);
     float exitRamp=smoothstep(20.,25.,p);
     float top=smoothstep(12.,16.,p)*(1.-smoothstep(19.66,20.81,p));
     float middle=smoothstep(.24,1.76,d);
     float reveal=smoothstep(9.,13.3,p);
     vec3 sky=mix(vec3(.043,.117,.392),vec3(.006,.009,.063),middle);
     sky=mix(sky,mix(vec3(.088,.486,.971),vec3(.019,.053,.271),middle),lift);
     sky=mix(sky,mix(vec3(1.,.332,.317),vec3(.36,.011,.098),middle),pink);
     // Diffuse lights cross behind the moving stage in the distant dome.
     vec2 at=q+vec2(view.x*.085,-.086*view.y+.147*sin(.381*p));
     float haze=at.y+.14*sin(2.43*at.x+p*.32)-.34;
     sky+=vec3(.058,.052,.196)*bell(haze,.267)*(1.-pink*.736);
     float cone=abs(abs(at.x)-.34*(at.y+1.32)-.521-.134*sin(p*.281));
     sky+=vec3(.089,.106,.181)*bell(cone,.287)*smoothstep(-1.,1.,at.y);
     sky+=canopy(at,p);
     sky+=train(at,p,-.52+.16*top,.676+.236*top,1.56,.23*p+.34,.0075);
     sky+=train(at,p,.401+.1*top,.753-.211*top,1.417,-.187*p-.39,.0051)*.82;
     sky+=chart(at,p,top,reveal)*(.076+.691*reveal);
     sky=wings(sky,q,p,pink,top);
     // The orrery folds away into a brass-rimmed aperture. The room comes
     // into view inside this aperture, avoiding a background cut on the toss.
     sky=mix(sky,sky*vec3(.89,.87,.57)+vec3(.071,.018,.01),exitRamp);
     float aperture=smoothstep(24.05,27.4,p);
     float edge=length(q-vec2(0.,-.472*(1.-aperture)))-(2.684*aperture-.292);
     if(edge<-.239)discard;
     float light=smoothstep(0.,.156,aperture);
     sky+=vec3(1.,.695,.301)*(.51*bell(edge-.013,.033)+.33*bell(edge-.061,.119))*light;
     gl_FragColor=vec4(sky,smoothstep(-.239,.12,edge));
     #include <colorspace_fragment>
   }`,
 }));
 backdrop.frustumCulled=false;
 backdrop.renderOrder=-1000;
 s.world.add(backdrop);
 return (p:number)=>{
   backdrop.visible=p<27.4;
   phase.value=p;
   s.camera.getWorldDirection(view.value);
 };
}
