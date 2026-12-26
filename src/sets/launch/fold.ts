import {cast} from '../../acting/eyes';
import * as T from 'three';
import type {FrameState, SetInstance} from '../../types';
import {V, free, makeUniforms, target, rng, params, ease, progress as r, A, Atmosphere} from '../afterglow/helpers';
import {tables} from '../afterglow/tables';
import {sea} from '../afterglow/sea';
import {vessel} from '../afterglow/vessel';
import {lights} from '../afterglow/lights';
import {grade} from '../afterglow/grade';
import {manifestInk} from './manifest';

const {sin,cos,PI}=Math;

// The final fold closes a triangular pocket. A strip of backlit paper
// carries the same registration lines across the two sides of the fold.
const spine=`
  varying vec2 joint;
  vec3 spineLight(vec3 base) {
    vec2 point=vec2(abs(joint.x)/2.13,(1.05-joint.y)/1.14);
    float k=tempo-480.;
    float dist=abs(k)-.10;
    float light=1.-smoothstep(-.036,.48,dist);
    float edge=abs(point.y-.079);
    float hem=1.-smoothstep(.018,.034,edge);
    float crease=abs(point.x*.86+point.y*.48-.448);
    float seam=1.-smoothstep(.008,.018,crease);
    float fleck=step(.37,fract(20.*joint.x));
    vec3 stock=vec3(1.012,.727,.574)*(.918+.098*point.y);
    stock=mix(stock,vec3(.66,.087,.045),hem);
    stock=mix(stock,vec3(.3,.23,.35),seam*fleck*.85);
    stock+=vec3(.64,.331,.115)*exp2(-crease*25.);
    float glint=exp2(-abs(6.*k-point.x)*5.);
    stock+=vec3(.96,.48,.13)*glint;
    return mix(base,stock,light);
  }
`;

// Four diagonal hinges share the edges of a single diamond. A fine triangular
// tessellation lets the leading corners flutter before the creases stiffen.
function letter(u:Atmosphere,form:T.Texture) {
  const pos:number[]=[], hinges:number[]=[], uv:number[]=[],indices:number[]=[];
  const w=2.34,h=1.35,n=26;
  for (const a of [-1,1]) for (const b of [-1,1]) for (const flap of [0,1]) {
    for (let j=0;j<=n;j++) for (let i=0;i<=n-j;i++){
      const k=pos.length/3, x=a*w*(i+flap*(n-i-j))/n,z=b*h*(j+flap*(n-i-j))/n;
      pos.push(x,0,z);uv.push(x,z);hinges.push(a,b,flap);
      if(i+j<n) indices.push(k,k+1,k+n+1-j);
      if(i+j<n-1) indices.push(k+1,k+n+2-j,k+n+1-j);
    }
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  g.setAttribute('st',new T.Float32BufferAttribute(uv,2));
  g.setAttribute('hinge',new T.Float32BufferAttribute(hinges,3));
  g.setIndex(indices);
  const vtx=`
    ${params}
    varying vec2 joint;
    attribute vec3 hinge;
    attribute vec2 st;
    varying vec3 world;
    varying vec2 paper;
    varying float outer;
    void main(){
      paper=st;
      outer=hinge.z;
      vec3 p=position;
      vec3 corner=vec3(hinge.x*2.34,0.,hinge.y*1.35);
      if(outer>.5) {
        float when=476.+.84*step(0.,hinge.x)+.41*step(0.,hinge.y);
        float t=smoothstep(when,when+1.31,tempo);
        float angle=t*(hinge.x*hinge.y)*(3.118-.021*step(0.,hinge.y));
        vec3 towards=corner*vec3(1.,0.,0.);
        vec3 axis=normalize(corner*vec3(-1.,0.,1.));
        vec3 q=p-towards;
        p=towards+q*cos(angle)+cross(axis,q)*sin(angle)+axis*dot(axis,q)*(1.-cos(angle));
      }
      float wind=.34*(1.-smoothstep(474.,476.3,tempo))*smoothstep(472.,472.85,tempo);
      p.y+=wind*(.29*sin(2.2*p.x+1.2*p.z+epoch*4.31)+.15*cos(2.5*p.z-epoch*5.43)+.047*p.z*p.x);
      // Turn the diamond down around its long edge. The two tips,
      // keel and viewpoint coincide with the closed hull at beat 480.
      float fold=smoothstep(478.52,480.,tempo), lift=fold*1.46;
      float h=p.y;
      p.x*=1.-.09*fold;
      p.y=h*cos(lift)+1.05*fold-sin(lift)*abs(p.z)*(1.-.16*fold);
      p.z=p.z*cos(lift)+sign(p.z)*h*sin(lift);
      joint=p.xy;
      world=(modelMatrix*vec4(p,1.)).xyz;
      gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
    }`;
  const frag=`
    ${params}
    varying vec3 world;
    varying vec2 paper;
    varying float outer;
    ${spine}
    uniform sampler2D form;
    float bar(float d,float width){
      float aa=max(.001,fwidth(d)*.61);
      return 1.-smoothstep(width-aa,width+aa,abs(d));
    }
    void main(){
      vec2 p=clamp(paper,vec2(-2.34,-1.35),vec2(2.34,1.35));
      vec3 n=cross(dFdx(world),dFdy(world));
      n=n/max(length(n),1e-10);
      float origin=1.-smoothstep(472.,472.59,tempo);
      vec3 red=vec3(1.15,.092,.048),blue=vec3(.083,.11,.37);
      vec3 paperCol=vec3(1.,.943,.85);
      float edge=min(2.34-abs(p.x),1.35-abs(p.y));
      float dash=fract((p.x-p.y)*3.15);
      vec3 stripe=mix(blue,red,step(.5,dash));
      float gap=bar(fract(dash*2.)-.5,.39);
      paperCol=mix(paperCol,stripe,bar(edge-.102,.051)*gap);
      paperCol=mix(paperCol,red,bar(edge-.214,.011));
      float d=1.-dot(abs(p),vec2(1./2.34,1./1.35));
      float crease=bar(d-.041,.013)+bar(d-.086,.004);
      float folded=smoothstep(476.,478.5,tempo);
      paperCol=mix(paperCol,red,(.14+.68*folded)*crease);
      // A single printed face gets tucked inside. The unprinted underside
      // and the airmail strips form the outside of the hull.
      vec4 formInk=texture2D(form,vec2(.5+p.x/4.68,.5-p.y/2.70));
      float tuck=smoothstep(476.0+.82*step(0.,p.x)+.41*step(0.,p.y),
                            476.88+.82*step(0.,p.x)+.41*step(0.,p.y),tempo);
      paperCol=mix(paperCol,formInk.rgb,formInk.a*(1.-outer*tuck)*(1.-smoothstep(477.6,479.4,tempo)));
      float fiber=gnoise(p*79.)*.51+gnoise(p*179.)*.32+gnoise(p*vec2(44.,383.))*.17;
      vec3 sunlit=vec3(1.,.52,.21)*(.184+.41*max(0.,dot(n,sun))+.57*max(0.,dot(-n,sun)));
      vec3 col=paperCol*(sunlit+vec3(.275,.32,.622)+.206*n.y+.095*n.x);
      col*=1.-.11*exp2(-48.*abs(d))-.092*exp2(-25.*abs(p.y));
      col+=vec3(.53,.21,.026)*exp2(-22.*edge);
      col+=vec3(1.32,.75,.23)*exp2(-35.*abs(d))*exp2(-sq((tempo-476.51-.43*p.x)*1.33));
      col+=vec3(.107,.083,.058)*(fiber-.5);
      col=mix(col,vec3(1.37,1.12,.865),origin);
      gl_FragColor=vec4(clamp(spineLight(col),.002,2.51),1.);
    }`;
  const mesh=new T.Mesh(g,new T.ShaderMaterial({uniforms:{...u,form:{value:form}},side:T.DoubleSide,vertexShader:vtx,fragmentShader:frag}));
  mesh.frustumCulled=false;
  return mesh;
}

// Preserve the position used by the vessel's airmail ink while its folds open.
// Each crease is evaluated from its rest pose so scrubbing is deterministic.
function hinges(boat:ReturnType<typeof vessel>['boat']) {
  const g=boat.geometry, attr=g.getAttribute('position') as T.BufferAttribute;
  const ref=attr.clone();
  g.setAttribute('rest',ref);
  boat.material.vertexShader='attribute vec3 rest; varying vec2 joint;\n'+boat.material.vertexShader
    .replace('p=position;','p=rest; joint=position.xy;');
  boat.material.fragmentShader=boat.material.fragmentShader
    .replace('void main(){',spine+'\nvoid main(){')
    .replace('gl_FragColor=vec4(col,1.);','gl_FragColor=vec4(spineLight(col),1.);');
  boat.frustumCulled=false;
  return (b:number)=>{
    const open=ease(479.98,482.92,b),stem=ease(480.36,483.84,b);
    const flash=sin(PI*open);
    // Last 72 vertices are raised leaves. Tip pivots up from the stern.
    for(let i=0;i<attr.count;i++){
      const x=ref.getX(i),y=ref.getY(i),z=ref.getZ(i);
      if(i>=192){
        const angle=(1-stem)*1.243,dy=y-.243;
        const len=dy/1.277;
        // The little mast lies inside the pocket until the edge clears.
        const high=.243+dy*cos(angle)+len*flash*.078;
        attr.setXYZ(i,(x*(.91+.09*open)+dy*sin(angle)*.64)*(.34+.66*open),
            high+.123*(1-open),z*(.18+open*.82));
      }else{
        const width=.21+.79*open+.088*flash;
        const edge=ease(-.07,.42,y);
        // A closed pocket is a triangular leaf. Spreading the bottom
        // corners turns its lower point into a stable, flat keel.
        const pull=Math.min(.036+.964*edge,
          Math.max(.0,(y+.087)*1.94)/Math.max(.01,Math.abs(x)));
        attr.setXYZ(i,x*(.91+.09*open)*(pull+(1-pull)*open),
          y+Math.abs(z)*.85*(1-open)*edge,z*width);
      }
    }
    attr.needsUpdate=true;
    g.computeVertexNormals();
  };
}

// A corona of spray catches the rim light at each water impact.
function sparks(u:Atmosphere) {
  const random=rng(746), seeds:number[]=[];
  for(let i=0;i<500;i++) seeds.push(random(),random(),random(),random());
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.BufferAttribute(new Float32Array(500*3),3));
  g.setAttribute('seeds',new T.Float32BufferAttribute(seeds,4));
  const mat=new T.ShaderMaterial({uniforms:u,blending:T.AdditiveBlending,transparent:true,depthWrite:false,
    vertexShader:`
      ${params}
      attribute vec4 seeds;
      varying vec3 col;
      void main(){
        float second=step(.59,seeds.x);
        float age=tempo-mix(488.,491.95,second)-seeds.y*.156;
        float t=clamp(age/(.76+seeds.w*1.19),0.,1.);
        float ang=TAU*seeds.z;
        float height=sin(t*PI)*(.04+.762*pow(seeds.w,4.));
        vec3 p=vec3(mix(.0,-.64,second),.02+height,.09);
        float r=(.72+.13*seeds.y)*(1.-second*.35)+t*(.61+seeds.y*1.8);
        p.x+=cos(ang)*r*(1.6-second*.51);
        p.z+=sin(ang)*r;
        vec4 v=viewMatrix*vec4(p,1.);
        gl_Position=projectionMatrix*v;
        gl_PointSize=clamp(viewSize.y*(.021+.076*pow(seeds.y,4.))/max(.01,-v.z),1.,43.);
        col=mix(vec3(.57,.71,1.33),vec3(1.73,.79,.312),seeds.w)*sin(t*PI)*1.72;
      }`,
    fragmentShader:`
      varying vec3 col;
      void main(){
        vec2 p=abs(gl_PointCoord-.5)*2.;
        gl_FragColor=vec4(col*(exp2(-13.*dot(p,p))+.27*exp2(-17.*min(p.x,p.y))*(1.-max(p.x,p.y))),1.);
      }`
  });
  const m=new T.Points(g,mat);m.frustumCulled=false;m.renderOrder=41;return m;
}

export function createFold(renderer:T.WebGLRenderer):SetInstance {
  const u=makeUniforms();
  const world=new T.Scene();
  const cam=new T.PerspectiveCamera(39,16/9,.04,1250),mirror=cam.clone();
  const reflectM=new T.Matrix4().makeScale(1,-1,1);
  const release=tables(renderer,u);
  const {dome,water}=sea(u);
  const {boat,ruby,center}=vessel(u);
  const eyes=cast(ruby.material);
  const form=manifestInk(),sheet=letter(u,form),unfold=hinges(boat),spray=sparks(u);
  world.add(sheet,spray);
  const finish=grade(renderer,u);
  const local=target(1,1,true,4);
  local.depthTexture=new T.DepthTexture(1,1,T.UnsignedIntType);
  const refl=target(1,1,true);
  refl.texture.generateMipmaps=true;
  refl.texture.minFilter=T.LinearMipmapLinearFilter;
  u.waterMap.value=refl.texture;
  world.add(dome,water,boat,ruby,lights(u));
  const size=new T.Vector2();

  function shot(subject:T.Vector3,yaw:number,pitch:number,dist:number,fov:number,x=.5,y=.5,roll=0){
    const cos=Math.cos(pitch)*dist;
    cam.position.copy(subject).add(V(Math.sin(yaw)*cos,Math.sin(pitch)*dist,Math.cos(yaw)*cos));
    cam.up.set(0,1,0);
    cam.lookAt(subject);
    cam.rotateZ(roll);
    cam.fov=fov;
    cam.setViewOffset(size.x,size.y,(.5-x)*size.x,(.5-y)*size.y,size.x,size.y);
    cam.updateMatrixWorld(true);
    u.focus.value=dist;
  }

  function direct(state:FrameState) {
    const {t,beat:b}=state;
    const elapsed=t-203.0765;
    u.epoch.value=elapsed;
    u.tempo.value=b;
    u.pulse.value=state.kick;
    u.skyRoll.value=.14*elapsed;
    u.cloudPan.value=.32+.0013*elapsed;
    u.exposure.value=1.012;
    u.aperture.value=.001;
    u.ring.value.set(0,0,0,0);
    u.ring2.value.set(0,0,0,0);
    const phase=elapsed*.99;
    const drift=1-ease(484,488,b);
    const height=7.4*(1-ease(476,488,b))+1.39*(1-r(484,488,b)**2);
    const wet=Math.max(0,b-488), thud=Math.max(0,b-492);
    const spring=(sin(4.79*wet)*Math.exp(-1.39*wet)+sin(4.85*thud)*Math.exp(-1.46*thud))*(1-ease(494,496,b));
    boat.visible=b>=480;
    sheet.visible=b<480;
    spray.visible=b>=488&&b<494.3;
    water.visible=b>=476;
    // A pinpoint of red resolves inside the sun in the six frames before 484.
    const reveal=ease(483.76,484,b);
    ruby.visible=reveal>0;
    u.white.value=.1*(1-ease(472,473.23,b));
    u.dusk.value=.48*(1-ease(473,484,b));
    boat.position.set(-.16*sin(phase*.64),.039+.034*sin(phase*2.34)+height-.157*spring,.098*cos(phase*.77));
    boat.rotation.set(.044*sin(phase*1.34)+.18*sin(phase*1.27)*drift+.08*spring,
       .11*cos(phase*.92)-.49*drift+.117*sin(phase*1.4)*drift,
       .038*sin(phase*1.49)-.27*sin(phase*1.81)*drift+.151*spring);
    if(boat.visible) unfold(b);
    boat.updateMatrixWorld(true);
    u.boatPlace.value.copy(boat.position);
    u.boatPlace.value.x+=55*(1-ease(487.1,488,b));
    ruby.position.copy(center).applyMatrix4(boat.matrixWorld);
    ruby.position.y+=.077+.039*cos(phase*1.8);
    const settled=ruby.position.clone();
    const drop=r(484,492,b);
    const bounce=sin(PI*r(492,493.43,b))*.373+sin(PI*r(493.43,494.23,b))*.115;
    ruby.position.x+=2.16*(1-drop)**2;
    ruby.position.y+=5.84*(1-drop*drop)-height+bounce;
    ruby.position.z-=.84*(1-drop);
    ruby.scale.setScalar(.397*(ruby.visible?reveal:1));
    u.heart.value=ruby.scale.x;
    u.jewel.value.copy(ruby.position);
    const light=(az:number,el:number,radius:number)=>{
      u.sun.value.set(sin(az),el,-cos(az)).normalize();
      u.sunSize.value=radius;
    };
    const p=boat.position.clone();
    if(b<476){
      // The camera travels with the page until the four corners close.
      // This gives the printed side a breath before the first crease.
      const t=r(472,476,b),a=1-(1-r(0,.245,t))**3;
      const bank=ease(.07,1,t);
      sheet.position.copy(p);
      sheet.position.x+=.34*sin(A*t);
      sheet.rotation.set(PI/2-.17*a-(PI/2-.214)*bank,.19*sin(A*t)+.045*bank,
        -.088*sin(A*t),'YXZ');
      shot(sheet.position,.13*sin(A*t)+.079*bank,1.34*bank,.81+4.11*a+.29*t,
           42+2*bank,.5+.028*sin(A*t),.428-.018*bank,-.071*sin(A*t)+.024*bank);
      light(-.339+.389*bank,.201-.067*bank,.086-.007*bank);
      u.aperture.value=.0011+.0029*bank;
    }else if(b<480){
      const t=r(476,480,b);
      sheet.position.copy(p);
      sheet.rotation.set(.044+.13*sin(A*t),.045+.26*t-.19*sin(PI*t),.074*sin(PI*t),'YXZ');
      const glide=ease(.015,.61,t),close=ease(478.49,480,b);
      sheet.quaternion.slerp(boat.quaternion,close);
      const eye=V(0,.58*close,0).applyQuaternion(boat.quaternion).add(p);
      shot(eye,.079-.238*t-.361*close,1.34-.614*t-.506*close,
        5.21+1.96*glide-1.21*t-.56*close,44+3*glide-5*close,.5,
        .41+.054*t,.024-.129*t);
      light(.05-.21*close,.134-.014*close,.079-.004*close);
      u.aperture.value=.004;
    }else if(b<488){
      // Follow the mast as it opens, then pull back into the falling shot.
      // Extend the wide camera's path backwards to carry its velocity at 484.
      const t=r(480,484,b),z=ease(480.21,483.88,b),sweep=sin(PI*t)**2;
      const eye=V(.378*sweep,.58-.012*z,.104*sweep).applyMatrix4(boat.matrixWorld);
      const q=ease(482.14,484,b),d=(b-484)/4;
      const mix=(a:number,c:number)=>a+(c-a)*q;
      eye.lerp(V(.01,4.48-2.19*d,0),q);
      shot(eye,mix(-.52+.231*t+.21*sweep,-.46+.39*d),mix(.22+.195*sin(PI*t)-.14*t,.02+.209*d),
        (5.4+.65*z-.9*sweep)**(1-q)*(11.62-.63*d)**q,42,
        mix(.5-.017*t,.45+.071*d),mix(.464,.429+.036*d),mix(-.105+.175*t,.091-.133*d));
      light(mix(-.16+.19*t,.491-.168*d),mix(.12,.135),mix(.075,.062));
      u.aperture.value=mix(.004,.0013);
    }else if(b<492){
      const t=r(488,492,b);
      // Carry the sunset and horizon past the splash. Follow the ball down.
      const k=ease(488,492,b);
      shot(V(.01-.20*k,2.29-1.65*t,0),-.07+.174*k,.229+.178*k,10.99-4.99*k,42,
        .521-.029*k,.465+.040*k,-.042+.088*k);
      light(.323+.092*k,.135-.018*k,.075-.008*k);
      u.aperture.value=.0028;
    }else{
      // Carry the exact motion of the incoming afterglow macro through the cut.
      const e=1-ease(492,496,b),lead=elapsed/(205.424-203.0765);
      const eye=settled.clone().lerp(V(-.19,.64,0),e);
      eye.y-=.045*(1-e);
      shot(eye,-.48+.21*lead+.584*e,.068-.072*lead+.32*e,
        2.13+.29*lead+3.87*e,38+4*e,.684-.192*e,.584+.049*lead-.084*e,-.047+.062*lead+.093*e);
      light(.605-.19*e,.117,.038+.029*e);
      u.aperture.value=.014-.011*e;
    }
    if(wet>0)u.ring.value.set(.04,.1,.67+wet*1.18,3.18*Math.exp(-.512*wet)*(1-ease(493,496,b)));
    if(thud>0)u.ring2.value.set(-.64,.1,.31+thud*1.31,3.97*Math.exp(-.75*thud)*(1-ease(494,496,b)));
  }
  function show(camera:T.PerspectiveCamera) {
    u.invProj.value.copy(camera.projectionMatrixInverse);
    u.invView.value.copy(camera.matrixWorld);
    renderer.render(world,camera);
  }
  let cold=true;
  function draw(state:FrameState){
    const previous=renderer.getRenderTarget();
    if(previous)size.set(previous.width,previous.height);else renderer.getDrawingBufferSize(size);
    const auto=renderer.autoClear;
    renderer.autoClear=true;
    local.setSize(size.x,size.y);
    refl.setSize(Math.ceil(size.x*.86),Math.ceil(size.y*.86));
    u.viewSize.value.copy(size);
    try{
      direct(state);
      eyes.apply(world,cam,state);
      if(water.visible){
        mirror.matrixAutoUpdate=false;
        mirror.matrix.copy(reflectM).multiply(cam.matrixWorld).multiply(reflectM);
        mirror.updateMatrixWorld(true);
        mirror.projectionMatrix.copy(cam.projectionMatrix);
        mirror.projectionMatrix.elements[9]*=-1;
        mirror.projectionMatrixInverse.copy(mirror.projectionMatrix).invert();
        water.visible=false;
        renderer.setRenderTarget(refl);
        show(mirror);
        water.visible=true;
      }
      renderer.setRenderTarget(local);
      show(cam);
      finish.draw(local,previous);
      if(cold){
        cold=false;
        renderer.setRenderTarget(local);
        show(cam);
        finish.draw(local,previous);
      }
    }finally{
      eyes.restore();
      renderer.autoClear=auto;
      renderer.setRenderTarget(previous);
    }
  }
  return {draw,dispose(){form.dispose();free(world);release();finish.dispose();local.dispose();refl.dispose()}};
}
