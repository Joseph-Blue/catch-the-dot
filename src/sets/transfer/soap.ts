import * as T from 'three';

// Optical thickness varies as the film drains. Compute the two reflected
// rays' phase per wavelength, then light the film in the taking camera.
const vertexShader=/*glsl*/`
varying vec3 eye,norm;
uniform float clock,phase,burst;
void main(){
  vec3 p=position;
  float wave=sin(phase+2.7*clock+3.*p.x)*sin(4.*p.y-1.6*clock+phase);
  p*=1.+.04*burst*wave;
  vec4 here=modelViewMatrix*vec4(p,1.);
  eye=-here.xyz;
  norm=normalMatrix*normal;
  gl_Position=projectionMatrix*here;
}`;

const fragmentShader=/*glsl*/`
varying vec3 eye,norm;
uniform float clock,phase,fade,warm,burst;
const float tau=6.2831853;
float bell(float d){return exp(-d*d);}
float band(float d,float w,float blur){return 1.-smoothstep(w,w+blur,abs(d));}
float rand(float x){return fract(52.982*fract(x*.06711056));}
void main(){
  vec3 n=normalize(norm),v=normalize(eye);
  vec3 right=normalize(cross(vec3(0.,1.,0.),v));
  vec3 up=cross(v,right);
  vec2 p=vec2(dot(n,right),dot(n,up));
  float cosI=clamp(dot(n,v),0.,1.);
  float r=length(p);
  float t=clock*.84+phase;
  float a=atan(p.y,p.x);
  float aa=clamp(.65*length(fwidth(p)),.001,.04);
  // Snell's law for an air / water / air interface. Thickness in nm.
  float flow=sin(5.*p.x+3.*p.y+sin(5.*p.y+t)+t);
  float drain=p.y+.16*flow+.08*sin(p.x*8.+2.*p.y-1.17*t);
  float nm=470.-133.*drain+36.*sin(phase)+17.*sin(10.*drain+t);
  float path=2.*nm*sqrt(1.333*1.333-1.+cosI*cosI);
  vec3 film=.5-.5*cos(tau*path/vec3(643.,533.,449.));
  film=.045+.86*film*film+.18*film;
  vec3 amber=vec3(1.,.51,.073);
  film.b+=.61*film.g;
  film.g*=.84;
  film=mix(film,amber,.42*warm);
  float grazing=1.-cosI;
  float rim=smoothstep(.72,1.,r);
  float fresnel=.013+.16*grazing+.56*grazing*grazing+.18*rim;
  vec3 color=film;
  float opacity=fresnel;

  // A row of luminous towers curved around the underside of the sphere.
  float x=(a+1.57)*8.4+.16*clock+phase;
  float tower=floor(x),u=fract(x),roof=rand(tower*3.61);
  float y=.908-r+.023*cos(a*5.+phase);
  float horizon=smoothstep(.32,.76,-p.y);
  float h=.057+.165*roof*roof;
  float sx=aa*8.4, sy=aa+.004;
  float block=horizon*band(u-.5,.424,sx)*(1.-smoothstep(h,h+sy,y))*smoothstep(-.06,-.046,y);
  float cornice=band(y-h+.016,.004,sy);
  float rows=band(fract(y*25.)-.5,.12,sy*15.);
  float windows=band(fract(u*(roof>.6?3.:2.))-.5,.19,sx*2.);
  float lights=cornice+.64*rows*windows*smoothstep(.02,.06,h-y)*(.46+.54*rand(3.*tower+floor(y*25.)));
  vec3 skyline=mix(vec3(.08,.73,1.),vec3(1.,.14,.41),rand(tower*1.56));
  color=mix(color,vec3(.021,.03,.155),block*.67);
  color+=mix(skyline,amber,warm)*lights*block*1.34;
  opacity+=block*(.215+.165*lights);

  // Curved softboxes and their reflections on the far wall of the bubble.
  float angle=a-.06*sin(t*.71)-.12*v.x;
  float key=angle-2.22;
  float dist=r-.781+.162*key*key+.026*v.y;
  float pane=band(dist,.038,.034+aa)*band(key,.252,.12)
             *(1.-.79*band(key+.10,.012,aa+.01));
  float fill=band(r-.924,.011,aa+.012)*band(angle-.78,.26,.26);
  float soft=bell(dist/.142)*bell(key/.41);
  float arc=bell((r-.94)/.039)*bell((angle+1.92)/.54);
  float light=.71*pane+.83*fill+.21*soft+.55*arc;
  color=mix(color,vec3(.87,.96,1.),min(1.,light*1.46));
  opacity+=light;
  // Thin contour and a moving sunset glint on the last unbroken film.
  float edge=smoothstep(.969-aa,.997,r);
  float fringe=bell((r-.962-.017*sin(8.*a+t)-.008*flow)/(.017+aa));
  color+=fringe*vec3(.30,.08,.39);
  opacity+=fringe*.126;
  color=mix(color,vec3(1.,.91,.95),edge*.76);
  vec2 sun=p-.81*vec2(-cos(.61+.16*warm),sin(.61+.16*warm));
  float glow=bell(length(sun)/.38);
  float core=bell(length(sun)/.088);
  float ray=bell(sun.x/.018)*bell(sun.y/.24)+bell(sun.y/.009)*bell(sun.x/.33);
  color=mix(color,amber,warm*glow);
  color+=warm*(core+.7*ray)*vec3(1.2,1.,.67);
  opacity+=warm*(.72*glow+core+ray);

  // Start at a pinprick. A scalloped line of gathered water runs outwards
  // as surface tension pulls the remaining sheet away from the hole.
  if(burst>0.){
    vec2 q=p-.87*vec2(sin(phase),-cos(phase));
    float theta=atan(q.y,q.x);
    float scallop=.037*sin(13.*theta+5.*burst+phase)+.021*sin(24.*theta);
    float tear=length(q)-1.97*burst+scallop*smoothstep(0.,.24,burst);
    float bead=bell(tear/(.029+aa));
    color=mix(color,vec3(.93,1.,1.),bead);
    opacity=(opacity+.83*bead)*smoothstep(-.038-aa,0.,tear);
  }
  gl_FragColor=vec4(color,fade*min(1.,opacity));
  #include <colorspace_fragment>
}`;

/** Unit-radius film. The seed rotates the puncture point from the bottom
 *  by a golden angle per step. The group can carry a separate payload. */
export function soap(parent:T.Group,seed:number){
  const root=new T.Group();
  parent.add(root);
  const uniforms={
    phase:{value:seed*2.39996323},clock:{value:0},fade:{value:1},warm:{value:0},burst:{value:0},
  };
  const material=new T.ShaderMaterial({
    uniforms,vertexShader,fragmentShader,transparent:true,depthWrite:false,
  });
  const shell=new T.Mesh(new T.SphereGeometry(1,80,48),material);
  root.add(shell);
  return {root,update(time:number,alpha:number,warm:number,burst:number){
    shell.visible=alpha>0 && burst<1;
    uniforms.clock.value=time;
    uniforms.fade.value=alpha;
    uniforms.warm.value=warm;
    uniforms.burst.value=burst;
  }};
}
