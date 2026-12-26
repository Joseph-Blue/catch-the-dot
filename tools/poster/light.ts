import {params,quad,type Atmosphere} from '../../src/sets/afterglow/helpers';
import type * as T from 'three';
import {wide,type Layout} from './layout';

// Hold focus on the lead glider while the distant flight twists round
// its vanishing point. All distances here are fractions of frame height.
export function gate(u:Atmosphere,sky:T.Texture,layout:Layout){
 const {heroX,heroY,zoom,height}=layout;
 const focal=wide.height*zoom;
 const cx=(heroX+46.08*zoom)/1920,cy=1-(heroY-19.44*zoom)/height;
 return quad(`
  ${params}
  uniform sampler2D scene;
  uniform vec2 center,lens;
  varying vec2 vUv;
  float rim(float d){
    float line=abs(d);
    return exp2(-580.*line)+.34*exp2(-105.*line)+.093*exp2(-24.*line);
  }
  void main(){
   vec2 p=(vUv-center)*lens;
   float r=length(p),a=atan(p.y,p.x);
   vec3 raw=texture2D(scene,vUv).rgb;
   vec3 tail=vec3(0.);
   for(int i=0;i<24;i++){
     float k=(float(i)+.5)/24.;
     vec2 uv=center+turn(p,-k*.046)*(1.-k*.023)/lens;
     tail+=texture2D(scene,uv).rgb;
   }
   vec3 col=mix(raw,tail/24.,.61);
   float light=smoothstep(.17,.66,r);
   vec3 ink=vec3(.04,.042,.208);
   vec3 flame=vec3(1.25,.46,.092);
   vec3 ice=vec3(.16,.67,1.55);
   float bands=.43*gnoise(vec2(a*34.,r*3.42))+.35*gnoise(vec2(a*173.,r))+.22*gnoise(vec2(a*549.,r*2.));
   col*=mix(vec3(.77,.657,.561),vec3(.23,.38,.86),light);
   col*=.78+.29*bands;
   col+=mix(flame,ice,light)*(.127*sq(bands)+.883*pow(bands,7.));
   float wash=1.-smoothstep(.118,.67,vUv.x);
   col=mix(ink,col,1.-.94*wash);
   float focus=exp2(-sq((vUv.x-.225)*3.43)-sq((vUv.y-.53)*3.18));
   col=mix(col,vec3(.03,.038,.166),.93*focus);

   vec2 q=turn(p,.645)*vec2(1.11,.827);
   float h=length(q),phi=atan(q.y,q.x);
   float flank=smoothstep(-.91,.036,p.x);
   float arc=.58+.42*sin(phi*3.+.3);
   col+=ice*flank*(.099+.62*arc)*(rim(h-.447)+.34*rim(h-.462)+.43*rim(h-.58));
   col+=vec3(1.84,1.,.566)*arc*(rim(h-.325)+.51*rim(h-.334));
   col+=flame*(.4+.38*cos(phi*2.3))*rim(h-.299);
   float halo=abs(sq(h)-.105);
   col+=vec3(.264,.085,.35)*exp2(-halo*22.);
   // Hot slivers of the gate carried out into the corners of the image.
   float lane=a+.126*r;
   vec2 bin=vec2(floor(lane*87.),2.43);
   float streak=gnoise(bin);
   float start=.174+.92*gnoise(bin+15.62);
   float cut=smoothstep(.0,.065,r-start)*(1.-smoothstep(.065,.284,r-start));
   float line=(fract(lane*87.)-.5)*r;
   float shine=exp2(-abs(line)*8.);
   col+=mix(ice,flame,step(.53,gnoise(bin*3.)))*cut*shine*pow(streak,3.1)*flank;
   gl_FragColor=vec4(col,1.);
  }
 `,{...u,scene:{value:sky},center:{value:[cx,cy]},lens:{value:[1920/focal,height/focal]}});
}

// One long strip light and a pair of silver cards reflect in the red enamel.
export const enamel=`
 varying vec3 world,worldN;
 void main(){
   vec3 n=normalize(worldN),eye=normalize(cameraPosition-world);
   vec3 reflected=reflect(-eye,n);
   float edge=1.-max(.0,dot(n,eye));
   float y=dot(n,normalize(vec3(-.53,.87,.46)));
   vec3 col=mix(vec3(.668,.016,.127),vec3(1.12,.133,.044),smoothstep(-.89,.93,y));
   col+=vec3(.11,.058,.018)*max(0.,y);
   col+=vec3(.021,.095,.106)*smoothstep(.24,.80,reflected.y);
   col+=vec3(.28,.14,.045)*exp2(-pow(abs(n.y+.69-.2*n.x),2.)*51.);
   col+=vec3(.727,.168,.034)*pow(edge,1.65);
   col+=vec3(1.53,1.221,.822)*pow(edge,5.7);
   float soft=length(reflected-normalize(vec3(-.52,.75,.095)));
   float sheen=length(reflected-normalize(vec3(.82,.43,-.53)));
   vec2 card=vec2(dot(reflected,normalize(vec3(.63,.64,-.39))),reflected.z);
   col+=vec3(.486,.315,.241)*exp2(-soft*soft*5.);
   col+=vec3(1.53,1.28,.95)*exp2(-soft*soft*156.);
   col+=vec3(.116,.479,.946)*exp2(-sheen*sheen*13.);
   float lamp=pow(abs(card.x*2.4),4.)+pow(abs(card.y*7.),4.);
   col+=vec3(.35,.29,.24)*exp2(-lamp*1.4)*smoothstep(.45,.6,n.y);
   col+=vec3(.61,.19,.096)*exp2(-length(reflected-normalize(vec3(.522,-.707,.514)))*8.1);
   float ground=abs(reflected.y+.844-.155*reflected.x);
   col+=vec3(.711,.37,.282)*exp2(-ground*22.)*smoothstep(.27,.64,reflected.x)*smoothstep(.32,.47,reflected.z);
   col+=vec3(.961,.787,.77)*exp2(-56.*length(reflected-normalize(vec3(.633,-.689,.352))));
   float sky=abs(reflected.y-.031-.06*reflected.x);
   col+=vec3(.55,.157,.043)*exp2(-sky*36.)*smoothstep(.118,.41,edge);
   gl_FragColor=vec4(col,1.);
 }`;
