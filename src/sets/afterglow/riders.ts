import * as T from 'three';
import {type Atmosphere,params} from './helpers';
import {choir,choirPose} from './choir';

// Seats lie on the two folded triangles. Leave room behind the pilot for the
// wing-level tracking shot. Other planes carry a ninth, coloured pilot.
const seats=[
  [-.31,-.83,.187],[-.61,-.27,.181],[-.76,.165,.172],[-1.13,.54,.186],
  [.41,-.76,.197],[.625,-.405,.16],[.699,.703,.156],[1.131,.584,.179],
  [0,.038,.238]
];
export const wingPose=/* glsl */`
float wingScale(mat4 m,float hero) {
  if(hero>.5||flight<.5)return 1.;
  vec3 pivot=m[3].xyz-cameraPosition;
  vec3 toBall=jewel-cameraPosition;
  float depth=dot(pivot,normalize(toBall));
  float off=length(cross(pivot,normalize(toBall)))/max(.1,depth);
  float crossing=(1.-smoothstep(length(toBall)-.36,length(toBall)+.06,depth))*
    (1.-smoothstep(.107,.271,off));
  return max(.001,1.-crossing)*(.002+.998*smoothstep(.46,1.49,depth));
}
float flutter(float x,float z,float id){
  return sq(x*.66)*.084*sin(epoch*3.79+id*TAU+z*.79);
}
`;
// Ambient occlusion under each passenger, in actual wing coordinates.
export const seatShadows=/* glsl */`
${choirPose}
float penumbra(vec2 p,vec3 seat) {
  if(choirMotion.x>0.)seat.x=seatX(seat);
  vec2 d=(p-seat.xy)/seat.z;
  float rr=dot(d,d);
  return .37*exp2(-rr*2.3)+.24*exp2(-rr*.61);
}
float seatContact(vec2 pos,float hero){
  float a=0.;
  ${seats.map(([x,z,r],i)=>
   (i===8?'if(hero<.5)':'')+'a+=penumbra(pos,vec3('+[x,z,r].map(v=>v.toFixed(4)).join(',')+'));'
  ).join('\n  ')}
  return min(.66,a);
}
`;

// Each analytic sphere is bounded by a tangent quad. Its near surface writes
// real depth, including at wing edges and in the water reflection pass.
const varying=/* glsl */`
varying vec2 xy;
varying vec3 tint;
varying vec4 pose;
varying vec3 center;
varying vec3 rightAxis,upAxis;
varying float radius,faceScale,roll;
uniform vec4 choirVoice;
`;
const vs=/* glsl */`
${params}
${wingPose}
${choirPose}
${varying}
attribute vec2 identity;
attribute vec4 seat;
vec3 colour(float v){
  if(v<.5)return vec3(1.31,.523,.019);
  if(v<1.5)return vec3(.058,.91,.535);
  if(v<2.5)return vec3(.95,.127,.454);
  if(v<3.5)return vec3(.231,.191,.98);
  if(v<4.5)return vec3(.052,.583,1.21);
  if(v<5.5)return vec3(.67,.175,.986);
  if(v<6.5)return vec3(1.25,.274,.028);
  if(v<7.5)return vec3(.467,.91,.061);
  return vec3(.997,.735,.552);
}
void main(){
  float id=identity.x,hero=identity.y,n=seat.w;
  float zoom=wingScale(instanceMatrix,hero);
  if(n>7.5&&hero>.5){gl_Position=vec4(-4.,-4.,1.,1.);return;}
  float x=seat.x,z=seat.y;
  float sync=choirMotion.x,sway=rock(z);
  if(sync>0.)x=seatX(seat.xyz);
  float wI=-.86185253*abs(x)+.50529665*z+.87113142;
  float wT=.92620137*abs(x)-.13502708*z-.23278668;
  float flex=wI*flutter(.384,.91,id)+wT*flutter(1.437,.727,id);
  float base=.043+.210507*abs(x)-.00183552*(z+1.724)+flex;
  float seed=fract(id*.871+n*.374);
  float jump=fract(tempo*.5+seed*.52-id*.19);
  float height=.047*pow(max(0.,sin(PI*(jump-.15)*1.69)),2.)*(.83+.34*sin(n*7.));
  float stretch=1.+.064*sin(TAU*jump-1.66)+.016*sin(epoch*6.8+n);
  if(sync>0.){
    // Compress against the paper at each onset, then lengthen into the note.
    height*=1.-sync;
    stretch=mix(stretch,1.+choirMotion.w*(.95+.11*seed),sync);
  }
  float lift=(n>7.5?.054:base)+seat.z*(.023+stretch)+height;
  vec3 local=vec3(x,lift,z)*zoom;
  vec3 p=(instanceMatrix*vec4(local,1.)).xyz;
  radius=length(instanceMatrix[0].xyz)*seat.z*zoom;
  center=(viewMatrix*vec4(p,1.)).xyz;
  vec3 toEye=normalize(-center);
  rightAxis=normalize(cross(vec3(0.,1.,0.),toEye));
  upAxis=cross(toEye,rightAxis);
  float ang=.13*sin(tempo*1.44+seed*TAU)+.12*sin(n*3.+id);
  if(sync>0.)ang=ang*(1.-.79*sync)-.43*sway;
  xy=position.xy*1.017;
  vec2 disp=turn(xy*vec2(inversesqrt(stretch),stretch),ang);
  float spread=1./sqrt(max(.25,1.-sq(radius/length(center))));
  vec3 vertex=center+(rightAxis*disp.x+upAxis*disp.y)*radius*spread;
  gl_Position=projectionMatrix*vec4(vertex,1.);
  faceScale=viewSize.y*radius*projectionMatrix[1][1]/max(.05,-2.*center.z);
  tint=colour(mod(n+floor(id*9.)-3.*hero+9.,9.));
  float blink=abs(fract((epoch+1.33*seed+.15*n)/3.53)-.5)*3.53;
  float smile=1.-smoothstep(.075,.148,abs(fract(tempo*.125+.38*seed+n*.13)-.5));
  float gaze=.141*sin(epoch*2.57+id*8.3+n*.71)-.099*sign(x);
  float look=.092*sin(1.85*epoch+n*.95)+.038;
  pose=vec4(gaze,look,smoothstep(.017,.091,blink),smile);
  if(sync>0.){
    pose.xy=mix(pose.xy,vec2(-.067*sign(seat.x)+.116*sway,.037+.131*choirVoice.x),sync);
    pose.z=mix(pose.z,.94+.1*choirVoice.x,sync);
    float joy=step(.67,seed)+step(.29,seed)*choirVoice.z+choirVoice.w;
    pose.w=mix(pose.w,min(1.,joy),sync);
  }
  roll=ang;
}
`;
const fs=/* glsl */`
${params}
${varying}
uniform mat4 projectionMatrix;
float ramp(float d,float aa){return 1.-smoothstep(-aa,aa,d);}
vec3 portrait(vec3 body,vec2 N,float aa){
  vec2 P=N-vec2(pose.x,pose.y+.071);
  float side=sign(P.x);
  P-=vec2(.323*side,side*pose.x*.048);
  float open=pose.z,smile=pose.w;
  vec2 ov=vec2(.222,.255*(.079+.921*open));
  float d=(length(P/ov)-1.)*min(ov.x,ov.y);
  float arc=length(vec2(max(0.,abs(P.x)-.166),P.y-(.076-3.67*P.x*P.x)*smile))-.055;
  float lid=max(smile,1.-smoothstep(.11,.72,open));
  float mask=ramp(mix(d,arc,lid),aa)*smoothstep(1.76,3.95,faceScale);
  vec2 shine=P-vec2(-.059,.081*open);
  float g=ramp(length(shine)-.069,aa);
  float r=ramp(length(P-vec2(.081,-.08*open))-.03,aa);
  vec3 iris=vec3(.007,.004,.021)+vec3(.028,.016,.029)*(1.-smoothstep(-.23,.04,P.y));
  iris+=(1.-lid)*(g*vec3(1.83,1.78,1.71)+r*vec3(.82,.86,1.24))*smoothstep(3.1,7.2,faceScale);
  vec3 skin=mix(body*(1.-.22*mask),iris,mask);
  // A single tiny singing vowel. Fade it out on distant flights before
  // its vertical extent becomes smaller than the pixel filter.
  if(choirVoice.x>0.&&faceScale>5.){
    vec2 mouth=N-vec2(pose.x*.87,pose.y-.379);
    vec2 lips=vec2(.08+.101*choirVoice.y,.042+.162*choirVoice.x);
    float edge=(length(mouth/lips)-1.)*min(lips.x,lips.y);
    float opacity=ramp(edge,aa)*smoothstep(5.,10.,faceScale)*smoothstep(.01,.29,choirVoice.x);
    vec3 tone=mix(vec3(.033,.004,.025),vec3(.52,.053,.093),1.-smoothstep(-.15,-.03,mouth.y));
    skin=mix(skin,tone,opacity);
  }
  return skin;
}
void main(){
  float r2=dot(xy,xy),aa=clamp(.57*fwidth(xy.x),.0001,.188);
  if(r2>1.)discard;
  vec3 N=vec3(xy,sqrt(max(0.,1.-r2)));
  vec2 offset=turn(N.xy,roll);
  vec3 outward=normalize(-center);
  vec3 norm=rightAxis*offset.x+upAxis*offset.y+outward*N.z;
  vec3 hit=center+radius*norm;
  vec4 clip=projectionMatrix*vec4(hit,1.);
  gl_FragDepth=.5*clip.z/clip.w+.5;
  float light=.5+.5*dot(N,normalize(vec3(-.52,.88,.46)));
  float rim=pow(1.-N.z,2.17);
  vec3 glow=vec3(1.5,.75,.28)*(.3+.7*max(0.,N.y))+.32*skyLight();
  vec3 col=tint*(vec3(.296,.264,.39)+light*.853);
  col+=tint*vec3(.41,.179,.136)*exp2(-sq(N.y+.61)*13.)*(1.-abs(N.x));
  col+=glow*rim+.191*skyLight()*sq(max(0.,-N.y));
  float soft=max(0.,dot(N,normalize(vec3(-.425,.757,.658))));
  float key=max(0.,dot(N,normalize(vec3(-.412,.574,.71))));
  col+=vec3(.399,.303,.257)*pow(soft,16.)+vec3(1.78,1.66,1.46)*pow(key,207.);
  col+=vec3(.157,.244,.4)*pow(max(0.,dot(N,normalize(vec3(.761,.434,.535)))),43.);
  col=portrait(col,N.xy,aa);
  float depth=1.-exp2(-max(0.,length(center)-6.)*.029);
  col=mix(col,mix(skyLight(),haze(),.55),.846*depth);
  col+=vec3(.22,.149,.048)*white;
  gl_FragColor=vec4(col,1.);
}
`;
export function passengers(u:Atmosphere,flock:T.InstancedMesh){
 const geo=new T.BufferGeometry();
 const positions:number[]=[],indices:number[]=[],berths:number[]=[];
 seats.forEach(([x,z,r],i)=>{
   const a=i*4;
   indices.push(a,a+1,a+2,a,a+2,a+3);
   for(const [dx,dy] of [[-1,-1],[1,-1],[1,1],[-1,1]]){
     positions.push(dx,dy,0);berths.push(x,z,r,i);
   }
 });
 geo.setIndex(indices);
 geo.setAttribute('position',new T.Float32BufferAttribute(positions,3));
 geo.setAttribute('seat',new T.Float32BufferAttribute(berths,4));
 geo.setAttribute('identity',flock.geometry.getAttribute('identity'));
 const score=choir();
 const uniforms={...u,...score.uniforms};
 (flock.material as T.ShaderMaterial).uniforms=uniforms;
 const mesh=new T.InstancedMesh(geo,new T.ShaderMaterial({uniforms,vertexShader:vs,fragmentShader:fs}),flock.count);
 mesh.onBeforeRender=flock.onBeforeRender=()=>score.sing(u.tempo.value);
 mesh.instanceMatrix=flock.instanceMatrix;
 mesh.frustumCulled=false;
 return mesh;
}
