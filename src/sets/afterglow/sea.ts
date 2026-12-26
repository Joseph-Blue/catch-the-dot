import * as T from 'three';
import {Atmosphere,quad,params} from './helpers';

const sky=`
varying vec2 vUv;
${params}
vec3 skyRibbon(vec3 d){
  // A diaphanous band of light sits far behind the moving paper.
  vec2 q=vec2(atan(d.x,-d.z),asin(clamp(d.y,-1.,1.)));
  float p=q.y-.45-.42*sin(q.x*2.+skyRoll*.5)+.01*sin(q.x*30.+epoch*.55);
  float w=pow(max(0.,1.-abs(p)),8.);
  vec2 r=q*vec2(5.,12.)+vec2(epoch*.056,-epoch*.06);
  float n=.56*gnoise(r)+.26*gnoise(2.23*r)+.12*gnoise(5.87*r)+.06*gnoise(17.1*r);
  return w*vec3(.39,.4,.85)*max(0.,n*n*1.6-.05);
}
float terrain(float theta,float seed){
  float a=theta*4.92+seed;
  float n=.51*gnoise(vec2(a,seed));
  n+=.264*gnoise(vec2(a*2.1,17.5));
  n+=.121*gnoise(vec2(a*4.41,seed+12.2));
  n+=.064*gnoise(vec2(a*8.19,15.3));
  n+=.032*gnoise(vec2(a*18.33,21.8));
  n+=.012*gnoise(vec2(a*43.19,14.6));
  return n;
}
vec3 ranges(vec3 background,float theta,float alt,float solar){
  float sg=abs(theta-.126);
  float far=terrain(theta,12.4);
  float mid=terrain(theta,44.6);
  float near=terrain(theta,65.7);
  float away=1.-exp2(-sq(sg)*6.2);
  float a=max(0.,(.009+.199*far)*(.21+.95*away));
  float b=max(0.,(.003+.103*mid)*(.17+1.04*away));
  float c=max(0.,(-.015+.074*near)*(.08+1.17*away));
  float mist=exp2(-56.*alt);
  float moon=smoothstep(44.5,45.4,epoch);
  vec3 rim=mix(mix(vec3(.71,.396,.528),vec3(.226,.212,.41),dusk),vec3(1.22,.627,.371),solar*.78);
  rim=mix(rim,vec3(.235,.346,.661),moon);
  vec3 rock=mix(vec3(.142,.116,.302),vec3(.048,.058,.205),dusk);
  vec3 r3=mix(rock,rim,.73+.22*mist);
  vec3 r2=mix(rock,rim,.355+.29*mist);
  vec3 r1=mix(rock,rim,.085+.25*mist);
  r3+=.104*smoothstep(.05,.19,alt)*sunset();
  r2+=.056*sunset()*mid;
  r1+=.026*sunset()*near;
  vec3 col=background;
  float softness=.001+fwidth(alt)*.5;
  col=mix(col,r3,(1.-smoothstep(a-softness*2.,a+softness*2.,alt))*.68);
  col=mix(col,r2,(1.-smoothstep(b-softness*1.31,b+softness*1.31,alt))*.73);
  col=mix(col,r1,(1.-smoothstep(c-softness,c+softness,alt))*.79);
  return mix(col,background,.65*exp2(-sg*9.));
}
float vapor(vec2 p){
  vec2 q=vec2(gnoise(p*.64+19.5),gnoise(p*.7-3.66));
  p+=q*1.6;
  float m=.491*gnoise(p);
  p=turn(p,1.28)*2.17+9.26;
  m+=.269*gnoise(p);
  p=turn(p,1.37)*2.09+3.56;
  m+=.136*gnoise(p);
  p=turn(p,-.98)*2.18+15.65;
  m+=.068*gnoise(p);
  p=turn(p,-.69)*2.31+21.65;
  m+=.036*gnoise(p);
  return m;
}
vec3 nightFlight(vec3 d){
  vec3 cp=jewel-cameraPosition;
  float range=max(.4,length(cp));
  vec3 normal=cp/range;
  vec3 side=normalize(cross(normal,vec3(.0,1.,.0)));
  vec3 up=normalize(cross(side,normal));
  vec2 p=vec2(dot(d,side),dot(d,up))/max(.26,dot(d,normal));
  vec2 sky=turn(d.xy*1.13/(.87-d.z*.217),-.41);
  float seconds=epoch-38.5908;
  // Carry the same patch of nebula across the change of reference frame.
  sky=mix(sky,turn(p,-.41)+vec2(.49,1.05),smoothstep(5.77,6.22,seconds));
  float k=epoch*.067;
  float n=vapor(sky*vec2(4.,7.)+vec2(k,-k*.47));
  float m=vapor(sky*vec2(3.2,4.71)-vec2(k,-k*.17)+vec2(26.4,39.2));
  float bright=exp2(-sq(3.24*(sky.y-.1-.16*sin(sky.x*5.8)+.16*(m-.48))));
  float middle=exp2(-abs(6.*(sky.y-.23*sky.x+.05)));
  vec3 ink=vec3(.021,.028,.132);
  ink+=vec3(.053,.11,.254)*(n+.36*m);
  ink+=vec3(.18,.066,.391)*bright*(n+m*.51);
  ink+=vec3(.052,.32,.53)*smoothstep(.47,.76,n)*mix(.14,.73,bright);
  ink+=vec3(.646,.121,.24)*middle*sq(m);
  ink+=vec3(.22,.175,.53)*pow(n,3.)*bright;
  float outer=smoothstep(-1.8,.19,seconds);
  float h=length(p)*range/heart;
  float azi=atan(p.y,p.x);
  float diff=max(.0,h-1.);
  float clouds=vapor(vec2(sin(azi)*3.1,cos(azi)*3.1)+.096*h+1.7*n);
  float beams=gnoise(vec2(cos(azi),sin(azi))*9.2+vec2(seconds*.26,h*.119));
  float light=exp2(-diff*3.3)*(.61+clouds*1.8)+exp2(-diff*.27)*sq(clouds)*1.21;
  vec3 gold=mix(vec3(1.,.229,.033),vec3(1.17,.667,.156),clouds);
  vec3 tc=gold*(light+exp2(-diff*.38)*.41*n);
  tc+=gold*exp2(-diff*.84)*pow(beams,2.)*.73;
  tc+=gold*exp2(-diff*16.)*1.35;
  float belt=exp2(-abs(p.y+.061*p.x)*97.);
  tc+=vec3(1.,.33,.07)*.18*belt*exp2(-abs(p.x)*5.2);
  return ink+tc*(.55+.45*outer);
}
vec3 atmosphere(vec3 d){
  float dLen=max(.001,length(d.xz));
  vec2 horiz=d.xz/dLen;
  float theta=atan(d.x,-d.z);
  float alt=abs(d.y);
  float hDist=length(horiz-normalize(sun.xz));
  float sd=length(d-sun);
  float v=exp2(-3.3*hDist);
  float arc=exp2(-14.3*alt);
  vec3 night=shade();
  vec3 col=mix(night,skyLight(),exp2(-4.9*alt));
  col=mix(col,haze(),exp2(-9.1*alt));
  col=mix(col,mix(sunset()*.77,sunset(),v),arc*.86);
  col+=v*vec3(.27,.075,.018)*exp2(-alt*5.4);
  col+=skyRibbon(d)*(.17+dusk*.66+flight*.49);
  vec2 thin=vec2(theta*10.-epoch*.11,d.y*72.);
  float cirrus=gnoise(thin)*.43+gnoise(thin*2.32)*.25+gnoise(thin*5.42)*.18+gnoise(thin*12.12)*.14;
  col+=vec3(.115,.043,.088)*smoothstep(.49,.79,cirrus)*exp2(-alt*4.3);
  vec3 halo=mix(vec3(.99,.43,.105),vec3(.95,.43,.34),dusk);
  col+=halo*(.43*exp2(-sd*6.7)+.27*exp2(-sd*17.));
  float surface=smoothstep(sunSize-.0012,sunSize+.0012,sd);
  vec3 sunColor=mix(vec3(2.45,1.65,.92),vec3(2.26,1.49,1.37),dusk);
  col=mix(sunColor*(.83+.15*sat(d.y/.14)),col,surface);
  col+=vec3(.44,.2,.08)*exp2(-abs(sd-sunSize)*57.);

  vec2 cloudUv=vec2(theta/TAU+.5+cloudPan,alt/(.82*dLen));
  cloudUv.x+=.00029*cirrus;
  cloudUv.y+=.005*gnoise(thin*.5);
  vec4 bank=texture2D(cloudMap,cloudUv,.46);
  float inv=1./max(.035,bank.r);
  float lit=bank.g*inv;
  float rim=bank.b*inv;
  float faraway=bank.a*inv;
  float c=bank.r*(1.-smoothstep(.51,.79,cloudUv.y*.82))*(1.-.41*dusk);
  c*=1.-.42*exp2(-sd*17.);
  vec3 ink=mix(night,skyLight(),.46+.33*faraway);
  ink=mix(ink,haze(),.36*faraway+.14*lit+.18*arc);
  vec3 flame=mix(haze(),sunset(),v);
  vec3 ray=mix(flame,vec3(1.28,.91,.72),.35*v);
  vec3 paper=mix(ink,flame,sat(pow(lit,1.95)*(.66+.39*v)));
  paper=mix(paper,ray,sat(.33*rim+.36*sq(lit)*v));
  paper+=halo*(.26+lit*.42)*exp2(-sd*6.9);
  paper+=vec3(.19,.099,.07)*rim*lit;
  col=mix(col,paper,c*.925);
  float fade=exp2(-alt*37.);
  col=mix(col,mix(haze(),vec3(1.33,.66,.465),v*.93),.51*fade);

  float moon=smoothstep(44.5,45.4,epoch);
  vec3 midnight=mix(vec3(.34,.394,.671),vec3(.023,.035,.166),1.-exp2(-alt*9.));
  midnight+=.62*skyRibbon(d)+vec3(.016,.25,.39)*exp2(-sd*4.9);
  midnight=mix(midnight,vec3(.084,.13,.374)+vec3(.24,.279,.471)*lit+.14*rim,c*.85);
  midnight+=vec3(.52,.55,1.07)*(.71*exp2(-sd*7.8)+exp2(-abs(sd-sunSize)*48.)*.51);
  midnight=mix(vec3(1.36,1.61,2.1),midnight,surface);
  col=mix(col,midnight,moon);
  col=mix(col,ranges(col,theta,alt,v),1.-flight);
  if(d.y<0.){
    float low=1.-exp2(-alt*6.7);
    vec3 lower=mix(shade()*.93,skyLight()*.62,.29+.31*arc);
    col=mix(col,mix(lower,ink*.74+paper*.149,c),low*.72);
  }
  float space=smoothstep(32.16,37.1,epoch)*flight;
  if(space>.001)col=mix(col,nightFlight(d),space);
  return col;
}
void main(){
  vec4 p=invProj*vec4(vUv*2.-1.,1.,1.);
  vec3 ray=normalize(mat3(invView)*p.xyz);
  gl_FragColor=vec4(atmosphere(ray),1.);
}
`;

const waterVS=`
varying vec3 world;
varying vec4 projected;
void main(){
  world=(modelMatrix*vec4(position,1.)).xyz;
  projected=projectionMatrix*viewMatrix*vec4(world,1.);
  gl_Position=projected;
}`;
const waterFS=`
varying vec3 world;
varying vec4 projected;
${params}
vec2 wave(vec2 p){
  return texture2D(waveMap,p).xy-.5;
}
vec3 swell(vec2 p,vec4 ev){
  vec2 delta=p-ev.xy;
  float r=length(delta);
  float behind=ev.z-r;
  float aa=1.-smoothstep(.08,.51,fwidth(behind));
  float mask=ev.w*smoothstep(-.1,.13,behind)*exp2(-max(0.,behind)*2.3)*aa;
  float grad=sin(behind*23.);
  return vec3(delta/max(.1,r)*(.093*grad*mask),mask*pow(max(0.,grad),4.));
}
void main(){
  vec2 p=world.xz;
  vec2 vel=epoch*vec2(.0082,.0163);
  float dist=length(world-cameraPosition);
  vec2 warp=wave(p*.035-vel.yx*.4);
  vec2 w1=wave(p*.093+.027*warp+vel*.5);
  vec2 w2=wave(turn(p*.1404,.91)+vel.yx);
  vec2 w3=wave(p*.341+vec2(.01,-.01)*w1-vel*2.4);
  vec2 w4=wave(turn(p*.87,2.)+vel.yx*4.1);
  vec3 ripple=swell(p,ring)+swell(p,ring2);
  vec2 grad=w1*.135+w2*.061+w3*.022+w4*.014+warp*.091;
  vec2 xy=p-boatPlace.xz;
  float boat=length(xy*vec2(.51,1.07));
  float wake=boat-.06*sin(6.*boat+epoch)+.12*w3.y;
  // A sheet falling from the sky has no wake. Grow the near-field
  // shadow and surface disturbance directly below the descending hull.
  float contact=1.-smoothstep(.16,.76,boatPlace.y);
  float rim=exp2(-sq(wake-.81)*4.6)*contact;
  grad+=xy*vec2(.5,.75)*sin(wake*27.-epoch*5.)*rim*.036;
  grad+=ripple.xy;
  vec3 n=normalize(vec3(grad.x,1.,grad.y));
  vec3 toCam=normalize(cameraPosition-world);
  vec3 reflected=reflect(-toCam,n);
  float tilt=clamp(dot(n,toCam),.0,.99);
  float glancing=pow(1.-tilt,3.);
  vec2 uv=projected.xy/projected.w*.5+.5;
  uv.y=1.-uv.y;
  // Transform the local slope into the camera's horizontal and vertical axes.
  vec3 move=reflected-reflect(-toCam,vec3(0.,1.,0.));
  vec2 shift=vec2(dot(move,invView[0].xyz),dot(move,vec3(invView[1].x,-invView[1].y,invView[1].z)));
  uv+=shift*vec2(.17,.38)*mix(.28,1.,smoothstep(.55,13.,dist));
  uv=clamp(uv,.001,.999);
  vec3 sky=textureLod(waterMap,uv,.09+.38*smoothstep(3.,14.,dist)).rgb;
  vec3 water=mix(shade()*.67,skyLight()*.74,sat(.22+grad.y*3.+glancing*.46));
  water=mix(water,vec3(.015,.042,.136),.45);
  float specular=.235+.704*glancing;
  vec3 col=mix(water,sky,specular);
  col*=1.-.31*exp2(-boat*boat*1.46)*contact;
  vec2 d=p-jewel.xz;
  float shine=exp2(-abs(d.x+w3.y*.21)*4.-1.58*abs(d.y));
  col+=vec3(.5,.075,.021)*shine*.96*exp2(-jewel.y*.87);
  float solar=length(reflected-sun);
  float aa=1.-smoothstep(.03,.18,fwidth(solar));
  float sparkle=1.-smoothstep(.012,.09,min(solar,.16));
  vec3 gold=mix(vec3(1.,.37,.064),vec3(.48,.71,1.),smoothstep(44.5,45.4,epoch));
  col+=gold*(.24*exp2(-solar*8.)+sparkle*.55+1.8*aa*sq(sparkle))*(.21+.82*glancing);
  vec3 reflectedLight=normalize(vec3(.56,.78,.29));
  col+=vec3(.23,.39,.85)*exp2(-length(reflected-reflectedLight)*9.);
  vec3 ringColour=mix(vec3(1.28,.62,.26),vec3(.49,.8,1.52),dusk);
  col+=ringColour*(.47*ripple.z+.067*ripple.y);
  col+=vec3(.078,.16,.29)*rim*max(0.,sin(27.*wake-epoch*5.));
  col=mix(col,sky,smoothstep(20.,168.,dist)*.87);
  gl_FragColor=vec4(col,1.);
}
`;
export function sea(u:Atmosphere){
  const dome=quad(sky,u);
  dome.renderOrder=-10000;
  const water=new T.Mesh(new T.PlaneGeometry(1950,1950),new T.ShaderMaterial({
    vertexShader:waterVS,fragmentShader:waterFS,uniforms:u
  }));
  water.rotation.x=-Math.PI/2;
  water.renderOrder=-900;
  return {dome,water};
}
