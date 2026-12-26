import * as T from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {arc,frac,lerp,lyrics,smooth} from '../../time';
import type {FrameState,SetInstance} from '../../types';
import {Studio,group,mesh,ring,turn,cylinder,box,dome,paint,flat,texture,weld,seed,TAU,PI,lerp3,V,type XYZ} from '../vinyl/studio';
import {grooveEntry,makeDeck} from '../vinyl/deck';
import {glints} from '../vinyl/accents';

const {sin,cos,abs,exp,pow}=Math;
const R=15,pullback=185.19;
const cues=lyrics.slice(22,24).flatMap(l=>l.words.filter(w=>w[1]==='没').map(w=>w[0]));

// The microscopic shot lives in the stylus' frame. The rotating lacquer, sound
// relief and bars all share one angular phase even when the DJ reverses it.
function point(x:number,y:number,z:number):XYZ{
  return [R-(R-x)*cos(z/R),y,(R-x)*sin(z/R)];
}
function lacquer(root:T.Group){
  const surface=paint('#100f24',.203,.83);
  const local={value:new T.Matrix4()},width={value:200};
  const ball={value:V(0,0,0)},motion={value:0},strike={value:0},bounce={value:new T.Vector3()};
  surface.onBeforeCompile=shader=>{
    Object.assign(shader.uniforms,{ball,motion,strike,bounce,local,width});
    shader.vertexShader='varying vec3 plate;\n'+shader.vertexShader.replace('#include <project_vertex>',`
      #include <project_vertex>
      plate=position+vec3(15.,0.,0.);`);
    shader.fragmentShader=`varying vec3 plate;uniform vec3 ball,bounce;uniform float motion,strike,width; uniform mat4 local;\n`+
    shader.fragmentShader.replace('#include <opaque_fragment>',`
      vec3 eye=normalize((local*vec4(cameraPosition,1.)).xyz-plate);
      vec2 pc=vec2(15.-plate.x,plate.z);
      float x=length(pc)-15.,a=atan(pc.y,pc.x);
      float f=15.*a+motion;
      float line=sin(x*115.+.2*sin(x*58.)+.1*sin(f*3.));
      float ridge=1.+.4*line*(1.-smoothstep(.008,.035,fwidth(x)));
      vec3 fire=.5+.5*cos(vec3(0.,2.09,4.19)+2.8*x+8.*a+eye.z*4.);
      float g=abs(cos(a+eye.z*.24-.32)),h=abs(cos(a+eye.x*.5+.19));
      vec3 glaze=vec3(.07,.11,.2)*pow(g,16.)+vec3(.3,.47,1.)*pow(h,170.);
      float dotline=1.-smoothstep(.003,.017,abs(fract(f*.4)-.5));
      float dashes=dotline*smoothstep(1.3,1.38,abs(x))*(1.-smoothstep(1.61,1.76,abs(x)));
      vec3 tint=(.12*fire*pow(abs(sin(a*3.+.23)),3.)+glaze+.004)*ridge;
      outgoingLight=outgoingLight*.32+tint*(.23+.78*smoothstep(1.01,2.8,abs(x)))+dashes*.48;
      vec3 mirrorEye=reflect(-eye,vec3(0.,1.,0.));
      vec3 rb=ball-plate;
      float extent=dot(mirrorEye,rb);
      float d=length(rb-extent*mirrorEye);
      float shape=(1.-smoothstep(.27,.57,d))*smoothstep(0.,.3,extent);
      float contact=exp(-5.*dot(rb.xz,rb.xz))*exp(-4.*max(.0,ball.y-.46));
      float detail=1.-smoothstep(2.,4.1,length(local[0].xyz));
      outgoingLight=outgoingLight*(1.-.79*contact)+vec3(.78,.013,.002)*shape*ridge*.54*detail;
      outgoingLight*=mix(.7,1.,detail);
      float tip=length(plate.xz+mirrorEye.xz*.61);
      outgoingLight+=vec3(.048,.27,.47)*exp(-4.*tip)*ridge;
      float spark=length(plate.xz);
      outgoingLight+=vec3(1.,.55,.11)*exp(-2.5*spark)*(.21+1.71*strike);
      float radius=length(plate.xz-bounce.xy);
      float age=bounce.z;
      float front=radius-(.16+age*4.1);
      float w=max(.018,fwidth(radius)*1.1);
      float ripple=1.-smoothstep(.004,w,abs(front));
      float echo=1.-smoothstep(.002,w,abs(front+.243));
      float light=exp(-5.*abs(front))*.11;
      outgoingLight+=vec3(1.,.67,.19)*(ripple+.68*echo+light)*pow(1.-age,1.75);
      float rim=1.-smoothstep(.025,.085+fwidth(x),width-abs(x));
      if(abs(x)>width)discard;
      outgoingLight+=vec3(.99,.59,.16)*rim;
      #include <opaque_fragment>`);
  };
  surface.customProgramCacheKey=()=>'microgroove';
  const profile:[number,number][]=[];
  for(let i=-16;i<=47;i++){
    const d=2.86*i;
    if(d+R<0)continue;
    const h=i===0?0:.44;
    for(const [dx,dy] of [[-1.43,1.07],[-1.32,.85],[-1.18,.62],[-1.13,.62],[-1.07,.48],[-.84,.23],[-.58,.062],[0,0],[.58,.062],[.84,.23],[1.07,.48],[1.13,.62],[1.18,.62],[1.32,.85],[1.43,1.07]]){
      const w=R+d+dx;
      if(w<=0||w<= (profile.at(-1)?.[0]??0))continue;
      profile.push([w,Math.max(0,dy+h-.19)]);
    }
  }
  // Broad central groove allows the subject to skim the lacquer without clipping.
  for(const p of profile)if(abs(p[0]-R)<1.4)p[1]*=.58;
  const disc=turn(root,surface,R,0,profile.reverse(),250);disc.castShadow=false;
  return {ball,motion,strike,bounce,local,width};
}

function makeNeedle(s:Studio,root:T.Group){
  const mount=group(root);
  const drum=group(mount);
  turn(drum,s.gold,0,0,[[0,1.07],[.441,1.07],[.46,1.11],[.49,1.18],[.49,1.27],[.578,1.33],[.578,1.57],[.44,1.68],[.43,2.6],[.82,2.89],[.82,4.48],[0,4.48]]);
  cylinder(drum,s.ebony,[0,1.485,0],.59,.171);
  cylinder(drum,s.lacquer,[0,2.728,0],.74,.27);
  for(let i=0;i<8;i++)ring(drum,i%2?s.brass:s.gold,[0,1.74+i*.11,0],.47,.064,64,8);
  for(let i=0;i<20;i++){
    const a=i*TAU/20;
    box(drum,i%4?s.chrome:s.canary,[.59*sin(a),1.481,.59*cos(a)],[.034,i%4?.073:.138,.021],0).rotation.y=a;
    box(drum,s.brass,[.826*sin(a),3.58,.826*cos(a)],[.161,1.21,.091],.04,1).rotation.y=a;
  }
  ring(drum,s.chrome,[0,1.356,0],.57,.039);
  ring(drum,s.chrome,[0,1.592,0],.53,.034);
  ring(mount,s.gold,[0,1.08,0],.426,.054);
  ring(drum,s.ebony,[0,2.98,0],.83,.051);
  weld(drum);
  // Alternating rows of triangular crown and pavilion facets, with an angled
  // girdle. Reflection and dispersion sample the same tent as the gold bezel.
  const gem=new T.MeshPhysicalMaterial({color:0xbbfaff,metalness:.67,roughness:.035,clearcoat:1,flatShading:true});
  gem.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
      vec3 disp=reflect(normalize(vViewPosition),normal);
      vec3 facets=.52+.48*cos(vec3(4.6,2.55,1.27)+12.*disp.y+7.*disp.x);
      vec3 lightDir=refract(normalize(vViewPosition),normal,.41);
      float rays=fract(7.*dot(lightDir,vec3(-.94,.54,.86))+2.*disp.z);
      float twinkle=pow(abs(2.*rays-1.),32.);
      float shadowCut=smoothstep(.455,.46,rays);
      float accent=pow(.5+.5*cos(8.*lightDir.x+3.*lightDir.y),4.);
      vec3 prism=mix(vec3(.001,.03,.16),vec3(.071,1.,1.),smoothstep(.14,.96,abs(disp.x)));
      outgoingLight=(outgoingLight*1.6+prism*.64+.32*facets*pow(abs(disp.y),2.))*(.49+.41*shadowCut+.24*accent)+twinkle*.46;
      #include <opaque_fragment>`);
  };
  gem.customProgramCacheKey=()=>'grooveDiamond';
  const cuts:number[]=[];
  const n=12;
  const crown=(j:number,y:number,r:number):XYZ=>[r*cos(j*TAU/n),y,r*sin(j*TAU/n)];
  for(let i=0;i<n;i++){
    const rows=[[.0,.015,.036],[.5,.49,.484],[0,.744,.686],[0,.804,.686],[.5,1.089,.383]];
    for(let j=1;j<rows.length;j++){
      const [a,y,r]=rows[j-1], [b,yy,rr]=rows[j];
      const p=crown(i+a,y,r),q=crown(i+a+1,y,r),w=crown(i+b,yy,rr),k=crown(i+b+1,yy,rr);
      if(a<=b)cuts.push(...p,...w,...q,...q,...w,...k);
      else cuts.push(...p,...w,...k,...p,...k,...q);
    }
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(cuts,3));geo.computeVertexNormals();
  const stone=mesh(mount,geo,gem);
  const bright=glints(mount,4);
  return (b:number,hit:number)=>{
    // Above the bezel the full-size cartridge is the housing. Its inner
    // mechanism is only exposed once the camera enters the groove.
    drum.visible=b>=grooveEntry.beat;
    mount.rotation.set(.149+.06*cos(b*1.78),0,-.129+.09*sin(b*2.5));
    mount.position.set(.1*sin(b*3.43),.007+.024*frac(b)+.033*(1-hit),0);
    stone.rotation.y=.8*b+.09*hit;
    for(let i=0;i<4;i++)bright(i,V(...crown(i*3+.71*b,.792,.7)),b*.89,.79,1.04);
  };
}

function soundBars(s:Studio,root:T.Group){
  const drum=group(root,R,0,0);
  const n=256;
  const batch=(geo:T.BufferGeometry,m:T.Material)=>{
    const obj=new T.InstancedMesh(geo,m,2*n);obj.frustumCulled=false;
    obj.castShadow=true;obj.receiveShadow=true;obj.instanceMatrix.setUsage(T.DynamicDrawUsage);
    drum.add(obj);return obj;
  };
  const gold=batch(new RoundedBoxGeometry(.57,1,.276,1,.064),s.gold);
  const base=batch(new RoundedBoxGeometry(.81,.34,.299,1,.033),s.ebony);
  const cap=batch(new RoundedBoxGeometry(.572,.125,.28,1,.033),s.bright);
  const stripe=batch(new T.BoxGeometry(.599,.074,.297),s.lacquer);
  const pin=batch(new T.CylinderGeometry(.065,.065,1,8),s.chrome);
  const item=new T.Object3D();
  for(let i=0;i<n*2;i++){
    const a=TAU*(i>>1)/n,d=(i%2?1:-1);
    const r=R-d*2.01;
    item.position.set(-r*cos(a),1.37,r*sin(a));item.rotation.y=a;
    item.updateMatrix();base.setMatrixAt(i,item.matrix);
  }
  return (motion:number,b:number,hit:number)=>{
    drum.rotation.y=-motion/R;
    const sink=smooth(186.46,186.96,b);
    drum.position.y=-.45*sink;
    drum.scale.y=1-.96*sink;drum.visible=sink<1;
    for(let i=0;i<n*2;i++){
      const a=TAU*(i>>1)/n,d=(i%2?1:-1);
      const r=R-d*2.01;
      const u=a+drum.rotation.y;
      const dist=R*sin(u);
      // The cut modulates the wall while the playhead goes past each key.
      const tone=.61+.211*sin(a*34+d+b*3.2)+.31*cos(a*19+b*1.7);
      const peak=exp(-.068*(dist-.62)**2);
      const chime=exp(-.69*(dist+1.33)**2);
      const swell=exp(-.59*(dist-3.03*(b-181.49))**2)*smooth(182,183,b);
      const h=.135+tone*(.71+.94*chime+hit*.51)+.52*pow(sin(a*24),4)+peak*hit*.71+.47*swell;
      const lean=.06+.17*peak+.12*swell;
      item.rotation.set(0,a,-d*lean,'YXZ');
      const put=(obj:T.InstancedMesh,v:number,height=1)=>{
        const x=v*sin(lean);
        item.position.set(-(r-x*d)*cos(a),1.463+v*cos(lean),(r-x*d)*sin(a));
        item.scale.set(1,height,1);item.updateMatrix();obj.setMatrixAt(i,item.matrix);
      };
      put(pin,h*.085,h*.28);
      put(gold,h*.62,h*.866);
      put(stripe,h*1.04-.057);
      put(cap,h*1.04+.047);
    }
    for(const inst of [gold,cap,stripe,pin])inst.instanceMatrix.needsUpdate=true;
  };
}

function swarf(root:T.Group,dot:T.Mesh){
  const bits=new T.InstancedMesh(new T.OctahedronGeometry(1,0),flat('#ffffff'),167);
  bits.frustumCulled=false;
  root.add(bits);
  for(let i=0;i<bits.count;i++)bits.setColorAt(i,new T.Color(['#fff6b4','#ffe846','#ff8032','#fffaff'][i%4]));
  const obj=new T.Object3D();
  const flare=new T.Sprite(new T.SpriteMaterial({depthWrite:false,depthTest:false,blending:T.AdditiveBlending,map:texture(128,c=>{
    const glow=c.createRadialGradient(500,500,0,500,500,500);
    glow.addColorStop(0,'#ffffcf');glow.addColorStop(.12,'#ffe676dc');
    glow.addColorStop(.45,'#ff97224c');glow.addColorStop(1,'#ff761500');
    c.fillStyle=glow;c.fillRect(0,0,1000,1000);
  })}));
  root.add(flare);
  // A lens flare can spread across the lacquer, but it dies away when
  // the marble crosses the source. Compare both on the marble's eye plane.
  const tip=V(0,0,0),center=V(0,0,0);
  flare.onBeforeRender=(_renderer,_scene,camera)=>{
    flare.material.opacity=1;
    if(!dot.visible||!dot.parent?.visible)return;
    tip.setFromMatrixPosition(flare.matrixWorld).applyMatrix4(camera.matrixWorldInverse);
    center.setFromMatrixPosition(dot.matrixWorld).applyMatrix4(camera.matrixWorldInverse);
    if(tip.z<center.z&&center.z<-.448){
      const scale=center.z/tip.z;
      const distance=Math.hypot(tip.x*scale-center.x,tip.y*scale-center.y);
      flare.material.opacity=1-smooth(.448,1.2,-center.z)*(1-smooth(.29,.88,distance));
    }
  };
  return (b:number,hit:number)=>{
    flare.position.set(.1*sin(b*3.43),.11,0);
    const glow=smooth(176.05,176.46,b);
    flare.scale.setScalar((.91+hit*.76)*glow);
    for(let i=0;i<bits.count;i++){
      const u=frac(seed(i*51)+b*(.79+seed(i*76)));
      const d=seed(i+13)*2-1,p=seed(i+677);
      const x=d*1.62,y=.81+1.51*seed(i*14),z=3.19*(p-.91);
      obj.position.set(.08*sin(b*3.43)+x*u,.071+u*(y*(1+hit*.19)-1.14*u),z*u);
      const w=(.009+.011*p)*(1-u)*glow;
      obj.scale.set(w,w,w*(4+hit*2));obj.lookAt(x,y-z*u,z);obj.updateMatrix();
      bits.setMatrixAt(i,obj.matrix);
    }
    bits.instanceMatrix.needsUpdate=true;
  };
}
function dotAt(b:number):XYZ{
  const away=smooth(181.49,184,b);
  const dist=1.16+.33*cos(3.42*b)+1.19*(1-smooth(178.03,178.67,b))+away*(b-181.49)*3.03;
  const x=lerp(-1.08,.63*sin(3.26*b-.6)+.31*sin(1.04*b),smooth(178.34,179.22,b));
  const y=.47+.41*arc(frac(b))+1.93*arc((b-181.88)/2.12)+1.41*arc((b-184.08)/1.92);
  return point(x,y,dist);
}
function tail(root:T.Group){
  const track=new T.InstancedMesh(new T.SphereGeometry(1,8,6),new T.MeshBasicMaterial({color:'#ff4124',blending:T.AdditiveBlending,transparent:true,opacity:.42,depthWrite:false}),36);
  track.frustumCulled=false;root.add(track);
  const obj=new T.Object3D();
  return (b:number)=>{
    const fade=1-smooth(pullback,185.82,b);
    track.visible=fade>0;
    if(!track.visible)return;
    for(let i=0;i<36;i++){
      const u=i/36,start=b-u*.68;
      obj.position.set(...dotAt(start));obj.lookAt(...dotAt(start-.016));
      const w=.055*(1-u)*fade;
      obj.scale.set(w,w,.107*fade);obj.updateMatrix();track.setMatrixAt(i,obj.matrix);
    }
    track.instanceMatrix.needsUpdate=true;
  };
}

export function createGroove(renderer:T.WebGLRenderer):SetInstance{
  const s=new Studio(renderer);
  const crystal=group(s.world);
  const deck=makeDeck(s,crystal);
  const root=group(s.world),track=group(root);
  const base=lacquer(track),needle=makeNeedle(s,crystal),bars=soundBars(s,track);
  const dot=dome(root,s.dotPaint,[0,0,0],.448,56);
  const streak=tail(track),chips=swarf(crystal,dot);
  const sky=new T.Color('#273bff'),day=new T.Color('#fff4d6');
  const groundGlow=new T.PointLight('#ffbe41',.29,2.6);
  groundGlow.position.set(0,.28,.162);
  root.add(groundGlow);

  function draw(f:FrameState){
    const b=f.beat;
    const closing=b>pullback;
    const micro=b>=grooveEntry.beat;
    root.position.set(0,0,0);
    track.position.set(0,0,0);track.rotation.y=0;track.scale.setScalar(1);
    base.local.value.identity();base.width.value=200;
    deck.dot.visible=true;deck.base.position.y=0;
    deck.base.visible=!micro;root.visible=micro;
    s.world.background=micro?sky:day;
    crystal.visible=!closing;
    crystal.position.set(0,0,0);crystal.scale.setScalar(1);
    let hit=.34*exp(-5*frac(b)),scratch=0;
    for(const t of cues){
      const delta=f.t-t;
      // The bars travel up over the last four frames before the vocal.
      // Keep the scratch on the consonant and leave the outgoing macro untouched.
      if(delta<0){
        if(t<lyrics[23].s)hit=Math.max(hit,smooth(-.067,0,delta));
        continue;
      }
      if(delta>.48)continue;
      hit=Math.max(hit,exp(-9*delta));
      scratch+=sin(delta*26)*exp(-6*delta);
    }
    if(crystal.visible){needle(b,hit);chips(b,hit)}
    const entry=smooth(177.12,grooveEntry.beat,b);
    if(!micro){
      deck.draw(f,'scratch',1);
      s.draw(renderer,f);
      if(!entry)return;
      // The cartridge and the enlarged groove share the same facets. Rebase
      // the taking camera on the tip before exposing the rising groove walls.
      s.camera.position.sub(crystal.position).divideScalar(crystal.scale.x);
      s.uniforms.focal.value/=crystal.scale.x;
      crystal.position.set(0,0,0);crystal.scale.setScalar(1);
      s.world.background=sky;deck.base.visible=false;root.visible=true;
    }
    const motion=(b-178)*4.18+1.41*scratch;
    const pos=dotAt(b);dot.position.set(...pos);
    dot.visible=micro;
    const contact=dotAt(Math.floor(b));
    base.bounce.value.set(contact[0],contact[2],b<178.8||contact[1]>.7?1:frac(b));
    const squash=exp(-10*frac(b))*.14;
    dot.scale.set(1+.51*squash,1-squash,1+.51*squash);
    base.ball.value.copy(dot.position);
    base.strike.value=hit;base.motion.value=motion;
    groundGlow.intensity=.24+1.18*hit;
    bars(motion,b,hit);streak(b);
    if(!micro){
      // The opaque sky clears the 3D target. Only the final lens pass mixes
      // with the still aligned cartridge view in the output framebuffer.
      const mat=s.screen.material,clear=renderer.autoClear;
      mat.blendSrc=T.ConstantAlphaFactor;mat.blendDst=T.OneMinusConstantAlphaFactor;
      mat.blending=T.CustomBlending;mat.blendAlpha=entry;
      renderer.autoClear=false;
      try{s.draw(renderer,f)}finally{
        renderer.autoClear=clear;mat.blending=T.NormalBlending;
      }
      return;
    }
    // One chase from the stylus to the LP. The dolly travels on the
    // groove's tangent, independent of the ball's rapid lateral oscillations.
    const reveal=smooth(grooveEntry.beat,179.5,b),rise=smooth(179.14,180.98,b);
    const follow=smooth(180.76,182.34,b),drift=smooth(182.04,184.75,b);
    const lock=smooth(183.91,185.79,b);
    const d=1.16+smooth(181.49,184,b)*(b-181.49)*3.03;
    const y=.79+1.38*arc((b-181.67)/2.54)**2+.97*arc((b-183.80)/2.37)**2;
    const center=lerp3(point(0,y,d),pos,.36+lock*.64);
    center[1]=lerp(y,pos[1],lock);
    const offset=(x:number,y:number,z:number):XYZ=>V(...center)
      .add(V(x,y,z).applyAxisAngle(V(0,1,0),d/R)).toArray();
    const eye=lerp3(lerp3(grooveEntry.eye,[.8,1.19,4.41],reveal),
      lerp3([1.08,3.81,4.21],offset(.54-.37*drift,3.38-.93*drift,3.51),follow),rise);
    const at=lerp3(lerp3(grooveEntry.at,[.78,.811,.271],reveal),
      lerp3([1.35,.73,.61],offset(1.71-1.48*smooth(182.05,183.51,b),-.86*smooth(181.37,182.68,b)*(1-smooth(183.43,184.62,b)),-.04),follow),rise);
    const roll=-.28+.415*reveal-.204*smooth(180.08,183.76,b)+.289*smooth(184.27,186.32,b);
    const focus=lerp3(at,pos,lock);
    if(closing){
      // Unwind the enlarged groove back onto the actual turning LP. Keep
      // its tangent under the same ball while the brass keys fold flat.
      // Keep the speaker tops and the tonearm behind the lacquer until the
      // outside edge of the record has cleared them.
      deck.base.position.y=-.59*(1-smooth(186.22,186.72,b))-8.8*(1-smooth(185.75,186.18,b));
      deck.draw(f,'deck',0);
      const seat=smooth(pullback,185.85,b),shrink=smooth(185.54,186.43,b);
      const p=deck.dot.position;
      const yaw=Math.atan2(p.z,-p.x)-Math.atan2(pos[2],R-pos[0]);
      const ratio=Math.hypot(p.x,p.z)/Math.hypot(R-pos[0],pos[2]);
      const scale=ratio**shrink;
      const foot=V(pos[0],0,pos[2]);
      root.position.set(p.x-pos[0],0,p.z-pos[2]).multiplyScalar(seat);
      track.rotation.y=yaw*smooth(185.22,186.46,b);
      // The first “没” presses down the rails with Dot. Keep the narrowing
      // groove below the ball until it has rebounded clear of the key caps.
      const press=.38*smooth(185.77,186.07,b)*(1-smooth(186.19,186.51,b));
      track.scale.set(scale,scale*(1-press),scale);
      track.position.copy(foot).sub(foot.clone().applyQuaternion(track.quaternion).multiplyScalar(scale));
      track.position.y=.012*seat;
      track.updateWorldMatrix(true,false);
      base.local.value.copy(track.matrixWorld).invert();
      // Expose the real rotating label through the centre. The album sleeve
      // and controls appear from the other edge of the same annular strip.
      const release=1-smooth(186.77,187.12,b);
      if(b>=185.75)base.width.value=(2.48+11*(1-smooth(185.76,186.58,b))**2/scale)*release;
      deck.base.visible=b>=185.75;deck.dot.visible=release===0;
      root.visible=release>0;
      dot.position.y=lerp(pos[1],p.y,seat);
      dot.scale.lerp(deck.dot.scale.clone().multiplyScalar(.355/.448),seat);
      base.ball.value.y=.448+Math.max(0,dot.position.y-.448*dot.scale.y)/track.scale.y;
      const u=smooth(185.42,188,b);
      // Pick up the incoming deck lens velocity as well as its exact pose.
      const glide=(b-188)*smooth(187.18,188,b);
      const delta=root.position.clone();delta.y=dot.position.y-pos[1];
      const from=V(...eye).add(delta),target=V(...focus).add(delta);
      s.aim(lerp3(from.toArray(),[-4.17+1.25*glide,9.366,4.751],u),lerp3(target.toArray(),[0,0,0],u),
        55-6*u,lerp(roll,-.275+.1075*glide,u),1.11-.06*u,lerp(.225+.09*hit,.29*exp(-6*frac(b)),u));
    }else{
      s.aim(eye,focus,49+4*rise+2*drift,roll,1.11,.36*(1-reveal)+.115*rise+.11*drift+.09*hit,
        lerp3(at,pos,smooth(179.84,182.09,b)));
    }
    s.draw(renderer,f);
  }
  return {draw,dispose(){
    root.traverse(n=>{if(n instanceof T.InstancedMesh)n.dispose()});
    s.dispose();
  }};
}
