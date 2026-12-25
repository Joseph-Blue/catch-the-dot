import * as T from 'three';
import {A,Atmosphere,params,rng} from './helpers';

const starVS=`
${params}
attribute vec4 seeds;
attribute float kind;
varying vec3 light;
varying float sparkle,bokeh;
void main(){
  float seed=seeds.x,phase=seeds.y*TAU,rad=seeds.z,size=seeds.w;
  float id=kind;
  float bright=1.;
  float radius=1.;
  vec3 p=position;
  vec3 colour=mix(vec3(1.,.54,.22),vec3(1.,.907,.705),seed);
  float flutter=.61+.39*sin(phase+epoch*(1.32+1.81*rad));
  sparkle=step(.86,size);
  bokeh=.0;
  if(id<.5){
    p+=cameraPosition;
    float al=abs(position.y)/410.;
    bright=smoothstep(.046,.29,al)*mix(.084,1.12,dusk*.71+flight*.27);
    bright*=.38+size*size*1.15;
    colour=mix(vec3(.53,.82,1.31),vec3(1.23,.919,.88),seed);
    radius=1.36+pow(size,12.)*5.17;
    if(cameraPosition.y<.0&&flight<.1)bright*=.23;
  }else if(id<1.5){
    float run=.139*epoch+phase;
    p.x+=.77*sin(run)+.46*cos(phase+run*2.4);
    p.y+=.25*sin(run*1.9)+.19*epoch/52.;
    p.z+=.54*cos(run*1.29);
    p.y=abs(p.y)+.011;
    vec3 v=cameraPosition-p;
    float d=length(v);
    float wave=.5+.5*sin(phase*3.7-epoch*1.16+.09*v.x);
    bright=(.27+.81*wave)*(.667+.55*dusk)*smoothstep(.32,1.4,d);
    bright*=1.-smoothstep(14.,23.,d);
    bright*=1.-flight;
    radius=(.024+pow(size,3.3)*.085)*760./max(.11,d);
    bokeh=(1.-smoothstep(.82,2.37,d))*.88;
    bright*=1.-bokeh*.82;
    if(seed<.235)colour=vec3(.339,.784,1.2);
  }else if(id<2.5){
    float d=length(cameraPosition-p);
    float flash=pow(max(.0,sin(epoch*2.61+phase*13.5+p.x*.89)),11.);
    float small=exp2(-max(0.,d-16.)*.059);
    bright=(.22+flash*1.7)*(.94+.55*dusk)*small;
    bright*=1.-flight;
    radius=(.024+pow(size,.61)*.079)*800./max(1.,d);
    colour=mix(vec3(.325,.579,1.14),vec3(1.19,.784,.47),seed);
    sparkle=1.;
  }else if(id<3.5){
    p.xz+=cameraPosition.xz;
    float intensity=.55+.34*rad+.5*flutter;
    bright=(.33+dusk*.77)*intensity*(1.-flight);
    radius=1.77+pow(size,3.)*4.72;
    sparkle=0.;
  }else if(id<4.5){
    // The musical pickup blooms into two small volleys of three lights.
    float start=position.x;
    float x=epoch-start;
    float h=clamp(x*.66,0.,1.);
    float power=sin(h*PI);
    float amp=position.z;
    p=jewel+vec3((position.y*1.47-.77)*(h+.21),heart+.15+.84*power+h*.64,-.17-.69*h);
    p.x+=.076*sin(phase*2.+x*4.);
    p.y+=.12*cos(phase+x*5.);
    float d=length(cameraPosition-p);
    bright=power*2.37;
    radius=10.+13.*amp;
    sparkle=1.;
    colour=mix(vec3(1.76,.57,.18),vec3(.4,1.,1.49),step(.41,rad));
  }else{
    // A glittering wake fans out from the two soft piano notes.
    float start=mix(7.44,10.502,step(.5,seed));
    float x=epoch-start;
    float angle=phase;
    float h=x/2.62;
    float span=(x-.17*size)*mix(1.72,2.91,step(.5,seed));
    float a=smoothstep(.0,.47,x)*(1.-smoothstep(.23,1.,h));
    p=vec3(-.64,0.,.1)+vec3(cos(angle),.0,sin(angle))*span;
    p.y=.031+.17*rad*sin(3.*phase+epoch*2.9)*a;
    float d=length(cameraPosition-p);
    bright=a*1.68;
    radius=(.018+.089*pow(size,5.))*760./max(1.,d);
    colour=mix(vec3(1.17,.66,.39),vec3(.44,.79,1.17),step(.5,seed));
  }
  float minPx=1.3;
  radius*=viewSize.y/720.;
  bright*=min(1.,radius/minPx);
  gl_PointSize=clamp(radius,minPx,88.);
  light=colour*max(0.,bright)*(.39+flutter*.82);
  gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
  if(bright<.002)gl_Position=vec4(2.,2.,2.,1.);
}
`;
const starFS=`
varying vec3 light;
varying float sparkle,bokeh;
void main(){
  vec2 p=abs(gl_PointCoord-.5)*2.;
  float r=length(p);
  float c=exp2(-r*r*13.)+.16*exp2(-r*r*3.);
  float line=.41*exp2(-min(p.x,p.y)*27.)*(1.-smoothstep(.12,1.,max(p.x,p.y)));
  c+=line*sparkle;
  c=mix(c,(.33+.33*r)*(1.-smoothstep(.76,.86,r)),bokeh);
  gl_FragColor=vec4(light*c,1.);
}
`;
export function lights(u:Atmosphere){
  const roll=rng(49071);
  const pos:number[]=[],seeds:number[]=[],type:number[]=[];
  function put(k:number,x:number,y:number,z:number){
    pos.push(x,y,z);seeds.push(roll(),roll(),roll(),roll());type.push(k);
  }
  for(let i=0;i<15800;i++){
    const a=roll()*A,y=roll()*2-1,r=Math.sqrt(1-y*y);
    put(0,410*r*Math.sin(a),410*y,410*r*Math.cos(a));
  }
  for(let i=0;i<460;i++){
    const d=2+14*roll(),a=roll()*A;
    put(1,Math.sin(a)*d,roll()**2*6-.12,Math.cos(a)*d);
  }
  for(let i=0;i<740;i++){
    const d=1.88+24*roll(),a=roll()*A;
    put(2,Math.sin(a)*d,.005,Math.cos(a)*d);
  }
  for(let i=0;i<490;i++){
    const a=roll()*A;
    if(Math.sin(a*17.1)<-.44)continue;
    put(3,Math.sin(a)*92,.08+.42*roll(),Math.cos(a)*92);
  }
  for(const start of [14.55,17.803]){
    for(let i=0;i<3;i++)put(4,start+.173*i,i-.49,1);
  }
  for(let i=0;i<800;i++)put(5,0,0,0);
  const geom=new T.BufferGeometry();
  geom.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  geom.setAttribute('seeds',new T.Float32BufferAttribute(seeds,4));
  geom.setAttribute('kind',new T.Float32BufferAttribute(type,1));
  const mat=new T.ShaderMaterial({vertexShader:starVS,fragmentShader:starFS,uniforms:u,blending:T.AdditiveBlending,depthWrite:false,transparent:true});
  const mesh=new T.Points(geom,mat);
  mesh.frustumCulled=false;
  mesh.renderOrder=40;
  return mesh;
}
