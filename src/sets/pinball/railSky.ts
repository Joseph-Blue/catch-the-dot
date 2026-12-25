import * as T from 'three';

// A far-field planetarium with perspective-correct intersections and parallax.
// Writing sky at the far plane keeps the small kit's short depth range intact.
const vertexShader=/*glsl*/`
varying vec3 heading;
void main(){
  heading=transpose(mat3(viewMatrix))*vec3(position.x/projectionMatrix[0][0],position.y/projectionMatrix[1][1],-1.);
  gl_Position=vec4(position.xy,1.,1.);
}
`;
const fragmentShader=/*glsl*/`
varying vec3 heading;
uniform float beat;
float hash(vec2 p) {
  vec3 q=fract(p.xyx*vec3(.1031,.1030,.0973));
  q+=dot(q,q.yzx+33.33);
  return fract((q.x+q.y)*q.z);
}
float grain(vec2 p) {
  vec2 i=floor(p),u=fract(p);
  u=u*u*(3.-2.*u);
  return mix(mix(hash(i),hash(i+vec2(1,0)),u.x),
    mix(hash(i+vec2(0,1)),hash(i+vec2(1)),u.x),u.y);
}
float nebula(vec2 p){
 float f=.0,w=.5;
 for(int i=0;i<6;i++){
   f+=w*grain(p);
   p=mat2(1.77,.99,-.99,1.77)*p+vec2(21.77,-7.21);
   w*=.51;
 }
 return f;
}
vec3 stars(vec2 p,float scale,float kind) {
  vec2 uv=p*scale;
  vec2 base=floor(uv);
  float s=hash(base), k=hash(base+413.);
  vec2 d=fract(uv)-.5+vec2(hash(base+21.)-.5,hash(base+84.)-.5)*.68;
  float flare=pow(s,29.);
  float size=min(.15,max(.023+.036*kind+.035*flare,.47*length(fwidth(uv))));
  float light=exp2(-dot(d,d)/(size*size)*2.75);
  light+=flare*(exp2(-dot(d,d)*46.)*.38+exp2(-min(d.x*d.x,d.y*d.y)*1830.-dot(d,d)*15.)*.46);
  float pulse=.80+.20*sin(beat*1.92+k*123.);
  return mix(vec3(.32,.61,1.),vec3(1.,.73,.43),k)*light*pulse*pow(s,5.)*(.41+1.52*kind);
}
void world(inout vec3 col,vec3 rd,vec3 centre,float radius,vec3 tilt,vec3 ink,vec3 silver,bool ringed) {
 vec3 c=centre-cameraPosition;
 float proj=dot(c,rd);
 if(proj<=0.)return;
 vec3 lift=c-proj*rd;
 float miss=length(lift)/radius;
 float d=abs(miss-1.);
 vec3 glow=mix(silver,vec3(1.),.2);
 vec3 lamp=normalize(vec3(-.79,.44,-.17));
 float sun=max(0.,dot(-normalize(lift),lamp));
 col+=glow*(.04+.16*sun)*exp2(-8.*d);
 col+=glow*(.05+.53*sun)*exp2(-159.*d);
 float near=1e4;
 if(miss<1.) {
   near=proj-radius*sqrt(max(0.,1.-miss*miss));
   vec3 n=normalize(rd*near-c);
   float band=dot(n,tilt);
   float l=dot(lamp,n);
   float edge=max(0.,1.-abs(dot(rd,n)));
   float lat=band+.024*grain(9.*n.xy+beat*.1)+.008*grain(34.*n.zx);
   float belts=grain(vec2(lat*13.,23.11))*.54+grain(vec2(lat*42.,6.13))*.24+grain(vec2(lat*133.,3.91))*.14;
   if(!ringed)belts=.15+.51*nebula(n.xy*2.7);
   vec3 cloud=mix(ink,silver,clamp(belts,0.,1.));
   vec3 nightside=vec3(.009,.011,.064)+ink*.1+edge*vec3(.036,.016,.13);
   col=mix(nightside,cloud,.08+.92*smoothstep(-.3,.87,l));
   col+=glow*(.19+.81*sun)*pow(edge,3.1);
   col+=vec3(1.,.86,.73)*(.15+1.27*sun)*pow(edge,14.);
 }
 if(!ringed)return;
 float ringT=dot(c,tilt)/dot(rd,tilt);
 if(ringT<.01||ringT>=near)return;
 vec3 disk=rd*ringT-c;
 float radial=length(disk)/radius;
 if(radial<1.19||radial>1.958)return;
 float dust=.037+.5*smoothstep(1.194,1.35,radial)*(1.-smoothstep(1.81,1.97,radial));
 dust*=mix(.54,1.,grain(vec2(radial*51.,7.)));
 dust*=.35+.65*smoothstep(.004,.023,abs(radial-1.61));
 dust+=.49*exp2(-133.*abs(radial-1.79))+.5*exp2(-118.*abs(radial-1.372));
 float shadow=dot(disk,lamp)<0.?smoothstep(.88,1.1,length(cross(lamp,disk))/radius):1.;
 vec3 rocks=mix(vec3(.52,.19,.32),vec3(1.33,.85,.42),shadow);
 col=mix(col,rocks,dust);
}
void main(){
 vec3 d=normalize(heading);
 // Stereographic map avoids a seam at the bottom of steep grades.
 vec2 p=d.xy/(1.-d.z);
 float swirls=nebula(p*vec2(4.,7.)+vec2(21.,2.));
 float filament=nebula(p*vec2(9.,21.)+swirls*.75);
 float band=exp2(-5.1*abs(p.y+.09+.41*p.x+.31*(swirls-.55)));
 float mist=pow(band,1.44)*(.25+filament*.91);
 vec3 col=mix(vec3(.004,.006,.034),vec3(.018,.012,.108),swirls);
 col+=mist*mix(vec3(.024,.074,.32),vec3(.152,.01,.231),smoothstep(.27,.79,swirls));
 col+=vec3(.25,.064,.12)*pow(1.15*mist,2.8)*smoothstep(.38,.8,filament);
 col+=stars(p,166.,.11)+stars(p,51.,1.);
 world(col,d,vec3(27.,-1.1,-51.),8.9,normalize(vec3(-.32,.94,.09)),vec3(.35,.014,.104),vec3(1.,.523,.264),true);
 world(col,d,vec3(-18.3,6.5,-31.1),2.46,normalize(vec3(.24,1.,.15)),vec3(.013,.081,.43),vec3(.085,.75,1.),false);
 world(col,d,vec3(-22.,-3.2,-58.),5.81,normalize(vec3(.29,.95,.22)),vec3(.058,.027,.51),vec3(.92,.231,.723),false);
 gl_FragColor=vec4(col,1.);
 #include <colorspace_fragment>
}
`;
export function nightExpress(base:T.Group){
 const beat={value:0};
 const sky=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
   vertexShader,fragmentShader,depthWrite:false,depthTest:false,uniforms:{beat},
 }));
 sky.frustumCulled=false;sky.renderOrder=-1001;base.add(sky);
 return (b:number)=>{beat.value=b-304};
}
