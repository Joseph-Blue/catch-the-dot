import * as T from 'three';
import {Studio,mesh,group,dome,weld,cos,sin,TAU} from '../vinyl/studio';
import {hash,smooth} from '../../time';

// The whole sky is addressed by the lens ray in world space. This keeps the
// orbit continuous through the nadir, the turn inside the hoops and the last
// pass in front of the planet. The Earth can be well beyond the set's far clip.
const vertexShader=/*glsl*/`
varying vec3 ray;
uniform float lens;
void main() {
  vec3 view=vec3(lens*position.x/projectionMatrix[0][0],lens*position.y/projectionMatrix[1][1],-1.);
  ray=transpose(mat3(viewMatrix))*view;
  gl_Position=vec4(position.xy,1.,1.);
}
`;

const fragmentShader=/*glsl*/`
varying vec3 ray;
uniform vec3 earth;
uniform mat3 panorama;
uniform float seconds,night,entrance,climb;
float hash3(vec3 p) {
  p=fract(p*vec3(.1031,.11369,.13787));
  p+=dot(p,p.yzx+19.19);
  return fract((p.x+p.y)*p.z);
}
float fog(vec3 p) {
  vec3 i=floor(p),f=fract(p);
  f=f*f*(3.-2.*f);
  vec3 d=vec3(1.,0.,0.);
  return mix(
    mix(mix(hash3(i),hash3(i+d),f.x),mix(hash3(i+d.yxy),hash3(i+d+d.yxy),f.x),f.y),
    mix(mix(hash3(i+d.yyx),hash3(i+d+d.yyx),f.x),mix(hash3(i+d.yxy+d.yyx),hash3(i+1.),f.x),f.y),
    f.z);
}
float plume(vec3 p) {
  float v=0.,a=.54;
  for(int i=0;i<5;i++){
    v+=a*fog(p);
    p=p.zxy*2.12+vec3(12.84,-2.82,9.146);
    a*=.484;
  }
  return v;
}
// Rare pinpoints and their soft aureoles sit on the celestial sphere. Stars
// are drawn where a ray passes a 3-D cell, avoiding seams at the poles.
vec3 stars(vec3 d,float scale,float radius,float amount) {
  vec3 id=floor(d*scale);
  vec3 off=vec3(hash3(id+21.),hash3(id-17.),hash3(id+98.))-.5;
  vec3 p=fract(d*scale)-.5-off*.60;
  float r=dot(p,p),h=hash3(id),m=radius*(.65+.76*h*h);
  float bright=exp2(-r/(m*m));
  float pulse=.88+.12*sin(seconds*4.+h*62.);
  vec3 col=mix(vec3(.36,.69,1.12),vec3(1.14,.81,.47),h);
  float fade=1.-smoothstep(.36,.5,max(max(abs(p.x),abs(p.y)),abs(p.z)));
  return col*(bright+.071*exp2(-.16*r/(m*m)))*pulse*amount*fade*smoothstep(.62,.91,hash3(id-9.));
}
vec3 galaxy(vec3 rd) {
  float n=plume(rd*3.74+13.3);
  float ribbon=dot(rd,normalize(vec3(-.42,.69,.13)))+.42*(n-.5);
  float filaments=plume(rd*vec3(11.8,15.,9.14)+vec3(n,2.*n,0.)+72.);
  float columns=plume(rd*27.-filaments*1.7);
  float band=exp2(-9.*abs(ribbon+.125*(filaments-.52)));
  float silver=smoothstep(.35,.86,filaments);
  float embers=smoothstep(.25,.74,columns);
  vec3 base=mix(vec3(.002,.004,.042),vec3(.043,.008,.184),n);
  vec3 glint=mix(vec3(.026,.138,.568),vec3(.31,.037,.371),smoothstep(.3,.78,n));
  base+=glint*band*(.29+.72*silver);
  float high=dot(rd,normalize(vec3(.26,.14,-.93)))+.36*(n-.5);
  base+=(.21+.69*silver)*exp2(-8.*abs(high))*vec3(.064,.22,.48);
  base+=vec3(.28,.37,.46)*band*band*silver*embers;
  base+=vec3(.034,.025,.169)*max(0.,.28-ribbon)*n;
  base+=stars(rd,84.,.104,.36)+stars(rd,29.,.087,1.73);
  return base;
}
vec3 home(vec3 n,vec3 rd) {
  // Water, shoals, forested coast and two sheared cloud decks, all sampled
  // on the globe instead of the camera plane. Rotation stays very gentle.
  vec3 trueNormal=n;
  float yaw=.071+seconds*.026;
  n.xz=mat2(cos(yaw),sin(yaw),-sin(yaw),cos(yaw))*n.xz;
  float land=plume(n*5.9+vec3(11.,33.,19.));
  float bays=plume(n*16.+land);
  land+=.14*(bays-.5);
  vec3 water=mix(vec3(.005,.074,.46),vec3(.008,.489,.86),smoothstep(.24,.58,land));
  vec3 islands=mix(vec3(.023,.52,.485),vec3(.238,.76,.42),smoothstep(.47,.85,bays));
  islands=mix(vec3(.53,.89,.67),islands,smoothstep(.578,.635,land));
  vec3 surface=mix(water,islands,smoothstep(.571,.589,land));
  vec3 wind=n*vec3(12.,14.,21.)+vec3(.034*seconds,1.,8.2);
  wind.xz+=vec2(1.8,-.65)*plume(n*6.);
  float deck=plume(wind),veil=plume(wind*2.37+deck*1.7);
  surface*=1.-.25*smoothstep(.53,.69,deck);
  float opacity=smoothstep(.46,.685,deck+.26*(veil-.5));
  vec3 cloud=mix(vec3(.29,.64,.96),vec3(.95,1.,1.),smoothstep(.31,.69,veil));
  surface=mix(surface,cloud,.94*opacity);
  vec3 lamp=normalize(vec3(-.76,.59,-.38));
  float sun=dot(trueNormal,lamp);
  vec3 dark=vec3(.008,.046,.24)+surface*.16;
  surface=mix(dark,surface,.24+.76*smoothstep(-.12,.7,sun));
  float limb=max(.0,-dot(rd,trueNormal));
  surface=mix(surface,vec3(.086,.574,.984),.21+.7*(1.-smoothstep(.09,.64,limb)));
  return mix(vec3(.94,.99,1.),surface,smoothstep(.01,.22,limb));
}
void main() {
  vec3 d=normalize(ray);
  vec3 blue=mix(vec3(.052,.511,1.),vec3(.008,.086,.914),smoothstep(-.48,.29,d.y));
  vec3 sunlight=normalize(vec3(-.54,.13,-.89));
  float sun=max(.0,dot(d,sunlight));
  blue+=vec3(.61,.282,.094)*pow(sun,16.)+vec3(1.,.79,.6)*pow(sun,440.);
  vec3 colour=blue;
  if(night>.0) {
    // Stratospheric blue recedes first, then the night side comes through.
    blue=mix(blue,vec3(.009,.041,.52),smoothstep(.02,.53,night));
    colour=mix(blue,galaxy(panorama*d),smoothstep(.33,.94,night));
  }
  if(climb<1.){
    vec3 deep=colour;
    vec3 centre=earth-cameraPosition;
    const float radius=151.;
    float front=dot(centre,d);
    float distance=length(centre-front*d);
    float edge=(distance-radius)/length(centre);
    if(front>0.){
      if(edge<.0){
        float hit=front-sqrt(max(.0,radius*radius-distance*distance));
        vec3 n=normalize(hit*d-centre);
        colour=home(n,d);
      }
      float glow=abs(edge);
      vec3 rim=vec3(.218,.75,1.)*exp2(-32.*glow);
      rim+=vec3(.86,.97,1.)*exp2(-197.*glow);
      colour+=rim*(.75-.22*night)*smoothstep(0.,.21,front/length(centre));
      colour=mix(colour,deep,climb);
    }
  }
  colour=mix(vec3(.016,.05,.93),colour,entrance);
  gl_FragColor=vec4(colour,1.);
  #include <colorspace_fragment>
}
`;

// Fluffy banks occupy different ranges around the launchpad. Flying the
// world past the carriage makes the near ones race down and to the left.
function cumulus(s:Studio) {
  const mat=new T.ShaderMaterial({
    vertexShader:`
      varying vec3 n,world;
      void main() {
        world=(modelMatrix*vec4(position,1.)).xyz;
        n=transpose(mat3(viewMatrix))*normalMatrix*normal;
        gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
      }`,
    fragmentShader:`
      varying vec3 n,world;
      void main() {
        vec3 ray=normalize(world-cameraPosition);
        vec3 normal=normalize(n);
        float rim=pow(max(.0,1.-abs(dot(normal,ray))),2.5);
        float sun=dot(normal,normalize(vec3(-.80,.86,.09)));
        vec3 col=mix(vec3(.145,.206,.592),vec3(1.,.942,.783),smoothstep(-.69,.75,sun));
        col+=vec3(.148,.18,.261)*rim;
        col=mix(col,vec3(.32,.70,1.),.49*smoothstep(16.,60.,distance(world,cameraPosition)));
        gl_FragColor=vec4(col,1.);
        #include <colorspace_fragment>
      }`
  });
  const models=Array.from({length:6},(_,i)=>{
    const g=new T.Group();
    for(let j=0;j<11;j++){
      const k=110+i*23+j;
      const x=(j-5)*.50,r=(.51+1.16*hash(k))*(1.-.227*Math.abs(x));
      const puff=dome(g,mat,[x,r*.85-.55,hash(k+17)*2.15-1.07],r,20);
      puff.scale.set(1.14,.79+.36*hash(k+18),1.06);
    }
    const floor=dome(g,mat,[0,-.28,0],1.18,24);
    floor.scale.set(2.27,.45,1.03);
    weld(g);
    g.children.forEach(m=>{m.castShadow=m.receiveShadow=false});
    return g;
  });
  const banks=group(s.world);
  const clouds=Array.from({length:65},(_,i)=>{
    const cloud=models[i%6].clone();
    if(hash(591+i)>=.61)banks.add(cloud);
    cloud.rotation.x=(hash(i+141)-.5)*.38;
    cloud.rotation.y=(hash(i+42)-.5)*.57;
    const tier=i%4,slot=Math.floor(i/4);
    const x=(slot-6.5)*6.4+(hash(i+86)-.5)*5.34;
    const y=[-21,-9.16,-2.61,5.72][tier]+(hash(i+303)-.5)*8.68;
    const z=-10.51-18.89*hash(i+773);
    return {cloud,x,y,z,size:.65+1.5*hash(i+6)};
  }).filter(({cloud})=>cloud.parent!==null);
  const high=Array.from({length:13},(_,i)=>{
    const cloud=models[i%6].clone();
    if(hash(132+i)>=.47)banks.add(cloud);
    const a=TAU*i/13;
    cloud.rotation.y=a+.63;
    const r=9.89+hash(i+131)*14.65;
    return {cloud,x:cos(a)*r,y:-9.-hash(i+833)*21.,z:sin(a)*r,size:.41+.71*hash(i+2)};
  }).filter(({cloud})=>cloud.parent!==null);
  return (b:number)=>{
    banks.visible=b<374.84;
    if(!banks.visible)return;
    const rise=Math.max(0,b-365.88);
    const speed=1.45*rise**1.87;
    const wind=1.94*Math.max(0,b-366.45)**1.98;
    for(const {cloud,x,y,z,size} of clouds){
      cloud.position.set(x-wind-.26*(b-360),y-speed,z);
      const k=smooth(360.1,361.61,b)*(1-smooth(41,64,cloud.position.distanceTo(s.camera.position)));
      cloud.visible=k*size>.002;
      cloud.scale.set(size*1.31*k,size*.99*k,size*k);
    }
    for(const {cloud,x,y,z,size} of high){
      cloud.position.set(x,y-5.39*(b-369.65),z);
      const k=smooth(368.3,369.81,b)*(1-smooth(371.08,374.8,b));
      cloud.visible=k*size>.002;
      cloud.scale.set(size*1.09*k,size*.64*k,size*k);
    }
  };
}

// The station and orbital stages have different world axes. The calibrated
// camera poses are those at the 387.5 beat handoff. Carry the planet into
// the preceding set with the same apparent center, radius and ring angle.
const stationLens=new T.Quaternion(-.07822339,.13407228,.03958507,.98708599).normalize();
const orbitalLens=new T.Quaternion(-.02589215,-.12099541,-.13345882,.98329978).normalize();
const magnification=1.02619264; // tan(43°/2) / tan(41.999°/2)
export function stationOrbit(){
  const station=new T.Matrix4().makeRotationFromQuaternion(stationLens).setPosition(3.43,1.45,13.3);
  const orbit=new T.Matrix4().makeRotationFromQuaternion(orbitalLens).setPosition(-6.824676,-.162226,25.83);
  return station.multiply(new T.Matrix4().makeScale(1/magnification,1/magnification,1)).multiply(orbit.invert());
}

export function sky(s:Studio) {
  const earth={value:new T.Vector3()},night={value:0},seconds={value:0},entrance={value:0},climb={value:0};
  // Keep the sky rigid within each set. Only the axes of the three
  // stages differ. Align the last and first star rays across both cuts
  // with Q_next * inverse(Q_previous), sampled at each edit point.
  const panorama={value:new T.Matrix3()},lens={value:1};
  const lead=new T.Quaternion(-.104807,.324297,.036127,.939437).normalize();
  const tail=orbitalLens.clone().multiply(stationLens.clone().invert());
  const heading=tail.clone().slerp(lead,.4);
  const orientation=(q:T.Quaternion)=>new T.Matrix3().setFromMatrix4(new T.Matrix4().makeRotationFromQuaternion(q));
  const gate=orientation(heading.clone().multiply(lead.invert()));
  const sign=orientation(heading);
  const orbit=orientation(heading.clone().multiply(tail.invert()));
  const back=mesh(s.world,new T.PlaneGeometry(2,2),new T.ShaderMaterial({
    vertexShader,fragmentShader,uniforms:{earth,seconds,night,entrance,climb,panorama,lens},
    depthWrite:false,depthTest:false
  }));
  back.castShadow=back.receiveShadow=back.frustumCulled=false;back.renderOrder=-1000;
  const weather=cumulus(s);
  return (b:number)=>{
    entrance.value=smooth(360.04,361.65,b);
    seconds.value=.408*(b-360);
    night.value=smooth(366.2,375.47,b);
    climb.value=smooth(374.6,376,b);
    const up=Math.max(0,b-365.7);
    const height=155+7.27*up*up;
    earth.value.set(-24*smooth(366.5,370,b),-height,-4.12-37*smooth(367,372,b));
    panorama.value=b<379.73?gate:b<387.5?sign:orbit;
    // Tan(FOV/2) ratios across the two edits. The backing eases back to
    // the lens of the station as the sign unfolds.
    lens.value=b>=379.73&&b<387.5
      ?1+.160322*(1-smooth(379.73,382.57,b))+(magnification-1)*smooth(385.73,387.5,b):1;
    weather(b);
  };
}
