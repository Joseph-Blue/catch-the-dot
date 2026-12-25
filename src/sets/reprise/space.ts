import * as T from 'three';
import {Studio,group,mesh,dome,texture,ring,TAU,PI,cos,sin,weld} from '../vinyl/studio';
import {hash,frac,lerp,smooth} from '../../time';

import {stationOrbit} from './firmament';
export {sky} from './firmament';

// Fine bands of ice orbit between the broad enamel hoops. Compute the
// planet's shadow on this ring in local space to avoid the small shadow
// camera clipping the ring's outer edge.
function ice(s:Studio,parent:T.Object3D){
  const dust=new T.ShaderMaterial({
    side:T.DoubleSide,transparent:true,depthWrite:false,
    vertexShader:`
      varying vec3 p,light;
      void main(){
        p=position;
        light=transpose(mat3(modelMatrix))*normalize(vec3(-4.,10.,4.));
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      varying vec3 p,light;
      void main(){
        vec3 lamp=normalize(light);
        float r=length(p.xz);
        float h=sin(r*83.1+sin(21.3*r)*3.);
        float inner=smoothstep(4.16,4.52,r)*(1.-smoothstep(4.79,5.16,r));
        float outer=smoothstep(6.26,6.54,r)*(1.-smoothstep(7.78,8.48,r));
        outer*=smoothstep(.017,.087,abs(r-7.49));
        float alpha=(.32+.11*h+.12*sin(r*30.4))*(inner+.79*outer);
        alpha+=.56*exp2(-130.*abs(r-4.57))+.61*exp2(-112.*abs(r-7.72));
        float eclipsed=(1.-smoothstep(3.67,3.93,length(cross(p,lamp))))*step(dot(p,lamp),0.);
        vec3 flecks=mix(vec3(.61,.46,.94),vec3(1.,.77,.43),.45+.48*cos(7.*r));
        flecks=mix(flecks,vec3(.066,.048,.22),eclipsed);
        gl_FragColor=vec4(flecks,alpha);
        #include <colorspace_fragment>
      }`
  });
  const sheet=mesh(parent,new T.RingGeometry(4.16,8.48,212).rotateX(-PI/2),dust,0,-.052,0);
  sheet.castShadow=sheet.receiveShadow=false;
  const rocks=group(parent);
  for(let i=0;i<288;i++){
    const r=7.28+hash(891+i)*.96,a=i*2.399963;
    const size=.011+.065*hash(i+31)**3;
    const gem=mesh(rocks,new T.OctahedronGeometry(size),[s.ivory,s.gold,s.chrome][i%3],
      cos(a)*r,.11*sin(a*13.)+.19*(hash(i+8)-.5),sin(a)*r);
    gem.rotation.set(a,a*.49,a*2.);
    gem.scale.set(1.,1.+hash(i+12),1.);
  }
  weld(rocks);
  rocks.children.forEach(o=>{o.castShadow=o.receiveShadow=false});
  return (q:number)=>{rocks.rotation.y=-.11*q};
}

export function gasGiant(s:Studio) {
  const staging=group(s.world),preRoll=stationOrbit(),identity=new T.Matrix4();
  staging.matrixAutoUpdate=false;
  const root=group(staging);
  const map=texture(1536,c=>{
    // Buckled peach and ochre bands, including the eddies on the terminator.
    const bands=['#bf3847','#fb6644','#ff8848','#ffbd4c','#ffdd80','#ffe6a2','#ffcf76','#fdaf47','#f37838','#ec573d'];
    const pixel=c.createImageData(1536,768);
    const col=bands.map(h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)));
    for(let y=0;y<768;y++)for(let x=0;x<1536;x++){
      const k=(y*1536+x)*4;
      const v=x/1536*TAU,w=y/768*PI;
      const dx=(v-5.15)*2.25,dy=(w-1.803)*5.73;
      const eddy=Math.hypot(dx,dy);
      const a=w+.024*sin(v*4+w*7)+.012*cos(v*7-w*8)+.008*sin(v*13+w*34)
        +.12*dy*(1-smooth(.5,1.57,eddy));
      const idx=4.48+2.1*sin(a*14)+.83*cos(a*29)+.52*sin(a*107)+.64*cos(a*5)+.35*sin(a*76);
      const storm=1.53+.97*sin(eddy*13.-Math.atan2(dy,dx));
      const shade=lerp(idx,storm,1-smooth(.74,1.07,eddy));
      const j=Math.floor(shade);
      for(let i=0;i<3;i++)pixel.data[k+i]=lerp(col[j][i],col[j+1][i],frac(shade));
      pixel.data[k+3]=255;
    }
    c.putImageData(pixel,0,0);
  },768);
  const globe=dome(root,new T.MeshStandardMaterial({map,roughness:.54}),[0,0,0],3.8,80);
  // A thin amber limb and a cool, distant satellite separate the
  // near rocket, its ringed destination and the star field.
  const atmosphere=dome(root,new T.ShaderMaterial({
    side:T.BackSide,transparent:true,depthWrite:false,blending:T.AdditiveBlending,
    vertexShader:`
      varying vec3 eye,n;
      void main(){
        vec4 mv=modelViewMatrix*vec4(position,1.);
        eye=-mv.xyz;n=normalMatrix*normal;
        gl_Position=projectionMatrix*mv;
      }`,
    fragmentShader:`
      varying vec3 eye,n;
      void main(){
        float rim=abs(dot(normalize(eye),normalize(n)));
        float light=smoothstep(-.67,.42,dot(normalize(n),normalize(mat3(viewMatrix)*vec3(-.46,.8,.37))));
        vec3 glow=mix(vec3(.32,.12,.53),vec3(1.,.57,.18),light);
        float bloom=(.32+.63*light)*pow(smoothstep(0.,.42,rim),2.);
        gl_FragColor=vec4(glow,bloom);
        #include <colorspace_fragment>
      }`
  }),[0,0,0],4.22,72);
  atmosphere.castShadow=atmosphere.receiveShadow=false;
  const far=group(staging);
  const lunarMap=texture(512,c=>{
    c.fillStyle='#988ee6';c.fillRect(0,0,1000,1000);
    for(let j=1;j<83;j++){
      const x=hash(j+87)*1000,y=100+hash(j+46)*800,r=5+hash(2*j+63)**5*46;
      c.fillStyle='#aca3ef';c.beginPath();c.ellipse(x,y+r*.14,r,r*1.34,0,0,TAU);c.fill();
      c.fillStyle='#837ad9';c.beginPath();c.ellipse(x,y,r,r*1.34,0,0,TAU);c.fill();
    }
  },256);
  const satellite=dome(far,new T.MeshStandardMaterial({map:lunarMap,roughness:.71}),[0,0,0],2.28,40);
  satellite.castShadow=satellite.receiveShadow=false;
  const orbit=group(root);
  for(const [r,w,m] of [[4.97,.058,s.chrome],[5.33,.15,s.gold],[5.7,.098,s.lacquer],[6.69,.045,s.gold],[7.22,.064,s.ivory],[8.76,.029,s.steel]] as const){
    ring(orbit,m,[0,0,0],r,w,168,10);
  }
  const disc=mesh(orbit,new T.RingGeometry(5.85,6.4,160).rotateX(-PI/2),s.ivory.clone());
  disc.material.side=T.DoubleSide;
  weld(orbit);
  const dust=ice(s,root);
  const moons=Array.from({length:13},(_,j)=>dome(root,[s.chrome,s.canary,s.ivory,s.ultramarine][j%4],[0,0,0],.082+.31*hash(36+j),20));
  return (b:number)=>{
    staging.visible=b>385.84;
    if(!staging.visible)return;
    const q=b-387.5;
    staging.matrix.copy(q<0?preRoll:identity);
    staging.matrixWorldNeedsUpdate=true;
    // The sign hides most of the approach. The rings and moon emerge as
    // the painted boards swing down, before the lens joins the rocket.
    const reveal=smooth(385.84,387.5,b);
    root.scale.setScalar(.001+.999*reveal);
    root.position.set(1.04*(1-reveal),1.56*(1-reveal),0.);
    far.scale.setScalar(.001+.999*reveal);
    far.position.set(-17.6+.76*q-9.*(1-reveal),6.2+.27*q,-13.7);
    satellite.rotation.y=-.12*q;
    root.rotation.set(.37+.057*sin(q*.26),-.1+.072*sin(q*.22),.42-.09*cos(.26*q));
    globe.rotation.y=-q*.092;orbit.rotation.y=q*.11;dust(q);
    for(const [j,o] of moons.entries()){
      const a=j*TAU/13+q*.16;
      o.position.set(cos(a)*8.76,(j%4===0?.63:0)*cos(a*4),sin(a)*8.76);
    }
  };
}
