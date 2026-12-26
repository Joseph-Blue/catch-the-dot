import {font} from '../../art/draw';
import {postage} from '../postage';
import {defensePrint, flyingPress, pressBeat} from './objection';
import * as T from 'three';
import {Studio, flat, group, texture, mesh, box, cylinder, ring, weld, dome, V, print, PI, TAU, tube, lerp3, type XYZ} from '../vinyl/studio';
import {arc,hash,mod,lerp,smooth,ramp} from '../../time';
import {perform} from '../../acting';
import {cradle,dent,drumCamera,hits} from './fill';
import type {SetFactory,FrameState,SetInstance} from '../../types';
import {makeUniforms} from '../afterglow/helpers';
import {sea} from '../afterglow/sea';
import {tables} from '../afterglow/tables';
import {createFold} from './fold';
import {reverseInk} from './manifest';

const {sin,cos,pow,abs}=Math;
const ivory='#fff4d6',red='#ff3821',ink='#161842',blue='#233eff',yellow='#ffdb31';

// The same seal and perforations turn up on the paper boat later.
function ticket(kind:number,stock=[-1],cover=false){
  function face(c:CanvasRenderingContext2D,n:number){
    const tint=[ivory,blue,ivory,yellow,ivory][kind], color=[ink,ivory,ink,ink,ink][kind], mark=[red,yellow,blue,blue,red][kind];
    c.fillStyle=tint;c.fillRect(0,0,1000,1000);
    c.fillStyle=mark;
    for(const x of [77,906])c.fillRect(x,0,17,1000);
    for(const x of [103,891])c.fillRect(x,0,5,1000);
    c.fillStyle=color;
    for(let i=0;i<20;i++)for(const x of [126,861])c.fillRect(x,i*50+6,13,22);
    for(let i=0;i<16;i++)c.fillRect(114+48*i,5,29,5);
    c.globalCompositeOperation='destination-out';
    for(let i=0;i<12;i++)for(const x of [39,961]){
      c.beginPath();c.ellipse(x,40+i*1000/12,17,11,0,0,TAU);c.fill();
    }
    c.globalCompositeOperation='source-over';
    c.fillStyle=color;
    if(kind===4){
      if(cover)reverseInk(c);
      else for(let i=0;i<3;i++){
        c.beginPath();c.ellipse(461+i*39,634,11,7,0,0,TAU);c.fill();
      }
      c.fillStyle=mark;
      for(let i=0;i<28;i++){
        c.beginPath();c.moveTo(40+i*34,48);c.lineTo(60+i*34,48);c.lineTo(47+i*34,70);c.lineTo(27+i*34,70);c.fill();
        c.fillStyle=i%2?mark:ink;
      }
      return;
    }
    if(n>=0){
      defensePrint(c,n,color,mark,tint);
      c.fillStyle=color;
      for(let i=0;i<51;i++)c.fillRect(185+12.5*i,818,2+8*hash(i),88);
      return;
    }
    // Each face carries a machine-readable stub, a seal and one directional mark.
    c.font=font(66,'mono');
    c.fillText('LLM  /  0'+(kind+1),180,118);
    for(let i=0;i<51;i++){
      const x=185+12.5*i;
      c.fillRect(x,848,2+8*hash(i),70);
    }
    for(let i=0;i<3;i++){
      c.beginPath();c.ellipse(701+i*49,97,14,9,0,0,TAU);c.fill();
    }
    c.strokeStyle=mark;c.lineWidth=15;
    c.save();c.translate(500,464);c.scale(1,.646);
    c.beginPath();c.arc(0,0,304,0,TAU);c.stroke();
    c.lineWidth=5;c.beginPath();c.arc(0,0,280,0,TAU);c.stroke();
    c.fillStyle=mark;
    if(kind%2===0){
      c.beginPath();c.moveTo(0,-248);
      for(let i=0;i<4;i++){c.bezierCurveTo(26,-52,52,-26,248,0);c.rotate(PI/2)}
      c.fill();
    }else{
      for(let y=-1;y<2;y+=2){
        c.beginPath();c.moveTo(-152,y*85);c.lineTo(0,y*85-104);c.lineTo(152,y*85);
        c.lineWidth=71;c.stroke();
      }
    }
    c.restore();
    c.fillStyle=color;c.fillRect(184,751,631,7);
    c.fillRect(184,772,445,13);c.fillRect(684,772,131,13);
  }
  const paper=texture(cover?1024:512,c=>{
    c.scale(1,1/stock.length);
    for(const n of stock){face(c,n);c.translate(0,1000)}
  },(cover?1600:800)*stock.length);
  paper.wrapT=T.RepeatWrapping;
  const m=print(paper,'#ffffff',.77);m.side=T.DoubleSide;m.alphaTest=.5;
  return m;
}

function conveyor(s:Studio,pages:ReturnType<typeof ticket>[]){
  const body=group(s.world);
  const runway=group(body);
  for(let i=-3;i<=3;i++){
    const mat=pages[[3,2,1,0,3,2,1][i+3]];
    const geometry=new T.PlaneGeometry(2.16,57,1,110);
    const uv=geometry.getAttribute('uv');
    for(let k=0;k<uv.count;k++)uv.setY(k,uv.getY(k)*17);
    const lane=mesh(runway,geometry,mat,2.75*i,-.16*abs(i),-12);
    lane.rotation.x=-PI/2;
  }
  const housing=group(runway);
  for(let k=-3;k<=3;k++){
    const x=k*2.75,y=-.16*abs(k);
    box(housing,s.ebony,[x,y-.33,-12],[2.72,.5,57],.09);
    for(const dir of [-1,1]){
      const xx=x+dir*1.193;
      box(housing,s.chrome,[xx,y+.005,-12],[.15,.15,57],.06);
      box(housing,s.gold,[xx+dir*.132,y-.012,-12],[.085,.105,57],.04);
    }
    if(abs(k)===1){
      box(housing,s.ultramarine,[x,y-1.12,-12],[2.73,1.31,57],.23);
    }
  }
  weld(housing);
  function roller(){
    const shell=group(body);
    for(const d of [-1,1]){
      const x=d*1.16;
      cylinder(shell,s.chrome,[0,x,0],.59,.17,48);
      cylinder(shell,s.lacquer,[0,x+d*.188,0],.45,.21,32);
      cylinder(shell,s.ebony,[0,x+d*.3,0],.39,.028,32);
      cylinder(shell,s.gold,[0,x+d*.365,0],.19,.16,24);
      ring(shell,s.gold,[0,x+d*.139,0],.503,.031,36,6);
      for(let j=0;j<8;j++){
        cylinder(shell,s.chrome,[.299*cos(j*PI/4),x+d*.33,.299*sin(j*PI/4)],.043,.045,6);
      }
    }
    cylinder(shell,s.ivory,[0,0,0],.558,2.17,48);
    for(let j=0;j<10;j++){
      const a=j*PI/5;
      box(shell,j%2===0?s.ultramarine:s.lacquer,[.55*sin(a),0,.55*cos(a)],[.075,2.162,.017],.004,1).rotation.y=a;
    }
    weld(shell);shell.rotation.z=-PI/2;return shell;
  }
  const parts=[roller()];
  for(let j=1;j<26;j++){const r=parts[0].clone();body.add(r);parts.push(r)}
  const bracket=group(body);
  box(bracket,s.ultramarine,[1.68,-1.29,0],[.32,2.68,.76],.145);
  box(bracket,s.chrome,[1.68,-.67,0],[.362,.16,.8],.063);
  cylinder(bracket,s.chrome,[1.685,0,0],.388,.36,24).rotation.z=PI/2;
  cylinder(bracket,s.gold,[1.835,0,0],.254,.25,16).rotation.z=PI/2;
  cylinder(bracket,s.ebony,[1.992,0,0],.127,.25,6).rotation.z=PI/2;
  weld(bracket);
  const axles=parts.map((_,i)=>{
    const a=i===0?bracket:bracket.clone();
    a.rotation.y=i%2===0?PI:0;body.add(a);return a;
  });
  const gantry=group(body);
  for(const sign of [-1,1]){
    box(gantry,s.ultramarine,[sign*2.75,.319,0],[2.35,.93,2.01],.15);
    box(gantry,s.canary,[sign*2.75,.71,0],[2.39,.33,1.94],.13);
    for(let j=-1;j<=1;j++)box(gantry,s.ebony,[sign*2.75+.54*j,.87,0],[.16,.09,1.48],.03).rotation.y=-.42;
    for(let j=-1;j<=1;j++){
      const x=sign*(4.32+.5*(j+1));
      const h=1.71+.49*j;
      cylinder(gantry,s.chrome,[x,h*.5-.25,0],.12,h);
      cylinder(gantry,s.gold,[x,-.23,0],.22,.54);
      cylinder(gantry,s.ebony,[x,h-.31,0],.211,.31);
      dome(gantry,j===0?s.canary:s.bright,[x,h-.15,0],.198,16);
    }
    for(let j=0;j<3;j++){
      tube(gantry,j%2?s.chrome:s.gold,[[sign*(5.84+.26*j),-.24,0],[sign*(6.29+.25*j),1.2,-.77],[sign*(7.6+.25*j),2.42,-.55],[sign*(9+.25*j),3.3,1.2],[sign*10,3,4]],.09,20,8);
    }
  }
  weld(gantry);
  const banks=[gantry];
  for(let i=1;i<9;i++){const o=gantry.clone();body.add(o);banks.push(o)}
  return (b:number,z:number,travel:number)=>{
    body.visible=b<452.6;if(!body.visible)return;
    // Break pressure during the pause. The spindles slide apart on their
    // guides before the second projection and close on the last sheet.
    const gap=1.23*smooth(447.7,448.24,b)-.64*smooth(450.54,451.94,b);
    // At the lip of the chute the track falls away under the camera.
    const lip=Math.max(-40.5,(b-451.45)*6);
    runway.position.z=lip+40.5;
    for(const mat of pages)mat.map!.offset.y=(z-runway.position.z)*17/57;
    for(let i=0;i<banks.length;i++){
      const bank=banks[i];
      const depth=mod(z-i*5.65+34,50.85)-34;
      bank.position.z=depth;bank.visible=depth>=lip-1;
    }
    parts.forEach((r,i)=>{
      const depth=mod(z-Math.floor(i/2)*3.91+34,50.83)-34;
      r.position.set((i%2?1:-1)*(2.75+gap),1.4+.82*pow(sin(travel*PI*.5+i*.39),2),depth);
      r.rotation.y=0;r.rotation.x=z*1.79;r.visible=depth>=lip-.8;
      axles[i].position.copy(r.position);axles[i].visible=r.visible;
    });
  };
}

function portal(s:Studio){
  const axis=group(s.world), body=group(axis),dial=group(axis);
  for(const [r,w,z,m] of [[3.3,.54,0,s.ultramarine],[2.85,.124,.14,s.chrome],[2.73,.045,.19,s.bright],[3.1,.106,.54,s.gold],[3.68,.19,.36,s.chrome],[4.08,.105,.02,s.lacquer],[4.24,.09,.02,s.gold]] as const)
    ring(body,m,[0,0,z],r,w,88,12).rotation.x=PI/2;
  for(let i=0;i<48;i++){
    const mount=group(dial);mount.rotation.z=i*TAU/48;
    box(mount,i%3?s.ivory:s.canary,[0,3.377,.54],[i%3?.081:.171,i%3?.214:.291,.07],.024,1);
    if(i%3===0){
      cylinder(mount,s.chrome,[0,4.23,0],.154,.88,16);
      cylinder(mount,s.gold,[0,4.74,0],.214,.54,16);
      dome(mount,i%6?s.canary:s.lacquer,[0,5.05,0],.223,14);
    }
    if(i%4===0){
      const blade=group(mount,.22,5,0);blade.rotation.z=-.8;
      box(blade,i%8?s.canary:s.ultramarine,[0,1,-.22],[1.24,4.1,.19],.12,1);
      box(blade,s.chrome,[.51,1,-.122],[.094,4.04,.052],.022,1);
    }
  }
  weld(body);weld(dial);
  const stages=[axis];
  for(let i=1;i<5;i++){
    const o=axis.clone();stages.push(o);s.world.add(o);
  }
  return (b:number)=>{
    stages.forEach((o,j)=>{
      const z=6*(b-451.45-j*2);
      o.position.set(0,1.98,z);
      o.visible=z>-54&&z<9.9;
      // Fixed registration marks give the eye a level reference as paper turns.
      o.children[1].rotation.z=b>=444&&b<460?j*PI/8:(b*.67)*(j%2?1:-1);
    });
  };
}

// Parallel strips bend into a single banked tunnel. The seam advances in
// world space and never resets at a cut, even when scrubbing backwards.
function tunnel(s:Studio){
  const shell=group(s.world);
  const stock=[[0,-1,4,8,12],[1,-1,5,-1,9],[2,-1,6,-1,10],[3,-1,7,-1,11]];
  const pages=stock.map((ids,k)=>ticket(k,ids));
  const rows=192;
  const ribbons=Array.from({length:12},(_,k)=>{
    const geo=new T.PlaneGeometry(1,1,1,rows);
    const material=pages[k%4];
    const ribbon=mesh(shell,geo,material);
    ribbon.frustumCulled=false;ribbon.castShadow=false;
    return ribbon;
  });
  return (b:number)=>{
    shell.visible=b>=442&&b<461;
    if(!shell.visible)return;
    const front=6*(b-451.45),back=front-48;
    const start=Math.min(9.5,front),stop=Math.max(back,-45);
    if(start<=stop){shell.visible=false;return}
    ribbons.forEach((o,j)=>{
      const geo=o.geometry;
      const {position,uv}=geo.attributes;
      for(let i=0;i<=rows;i++){
        const z=lerp(stop,start,i/rows);
        const p=front-z;
        // Keep angular speed independent of forward travel through the helix.
        const theta=j*TAU/12-.095*z+.255*(b-452)+.078*sin(.23*z-b*.31);
        const rad=4.32+.11*sin(theta*3+p*.3)+.145*sin(.61*p);
        for(let side=0;side<2;side++){
          const id=2*i+side;
          const x=2.035*(side-.5);
          position.setXYZ(id,rad*cos(theta)-x*sin(theta),1.98+rad*sin(theta)+x*cos(theta),z);
          uv.setY(id,((p+b*.55)/3.61+2*j)/stock[j%4].length);
        }
      }
      position.needsUpdate=true;uv.needsUpdate=true;
      geo.computeVertexNormals();
    });
  };
}

function sky(s:Studio,renderer:T.WebGLRenderer){
  const u=makeUniforms();
  const drop=tables(renderer,u);
  const {dome:celestial,water}=sea(u);
  water.geometry.dispose();water.material.dispose();
  // The following scene's sky is display-referred. Convert back to linear
  // for the machine stage's depth pass so the two grades agree.
  celestial.material.fragmentShader=celestial.material.fragmentShader.replace(
    'gl_FragColor=vec4(atmosphere(ray),1.);',
    'gl_FragColor=vec4(mix(vec3(.031,.011,.28),pow(max(atmosphere(ray),vec3(.001)),vec3(2.2)),smoothstep(454.,456.5,tempo)),1.);'
  );
  s.world.add(celestial);
  const flare=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
    uniforms:{turn:{value:0},ink:{value:0}},
    vertexShader:'varying vec2 p;void main(){p=position.xy;gl_Position=vec4(p,1.,1.);}',
    fragmentShader:`varying vec2 p;uniform float turn,ink;
      void main(){
        vec2 d=p*vec2(1.777,1.);
        float ray=smoothstep(-.04,.04,sin(19.*(atan(d.y,d.x)-turn)));
        vec3 c=mix(vec3(.011,.067,.98),vec3(.007,.539,.989),clamp(.43*p.y+.42+.14*ray,.0,1.));
        gl_FragColor=vec4(mix(c,vec3(.031,.011,.28),ink),1.);
      }`,depthTest:false,depthWrite:false,
  }));
  flare.frustumCulled=false;flare.renderOrder=-9999;
  s.world.add(flare);
  function draw(f:FrameState){
    const b=f.beat;
    flare.visible=b<454;celestial.visible=!flare.visible;
    flare.material.uniforms.turn.value=b*.055;
    flare.material.uniforms.ink.value=smooth(448,454,b);
    if(!celestial.visible)return;
    u.tempo.value=b;
    u.epoch.value=f.t-203.0765;
    u.flight.value=1;
    u.skyRoll.value=.14*u.epoch.value;
    u.sunSize.value=.063;
    u.cloudPan.value=.32+.006*u.epoch.value;
    u.sun.value.set(.331,.207,-1).normalize();
    u.invProj.value.copy(s.camera.projectionMatrixInverse);
    s.camera.updateMatrixWorld(true);
    u.invView.value.copy(s.camera.matrixWorld);
  }
  return {draw,drop};
}

function paperFlight(s:Studio){
  const root=group(s.world);
  const mat=ticket(4);
  const geo=new T.PlaneGeometry(1.28,1.98,6,16);
  const {position:p}=geo.attributes;
  for(let i=0;i<p.count;i++)p.setZ(i,.12*sin(3.1*p.getY(i)+.47*p.getX(i))-.16*p.getX(i)**2);
  geo.computeVertexNormals();
  const batch=new T.InstancedMesh(geo,mat,224);
  root.add(batch); batch.instanceMatrix.setUsage(T.DynamicDrawUsage);
  batch.frustumCulled=false;
  const tmp=new T.Object3D(),dir=V(0,0,0),off=V(0,0,0);
  const specks=new T.InstancedMesh(new T.SphereGeometry(.028,6,4),flat('#ffec90'),450);
  root.add(specks);specks.frustumCulled=false;
  const flecks=new T.InstancedMesh(new T.OctahedronGeometry(1),flat('#fff2ac'),36);
  root.add(flecks);flecks.frustumCulled=false;
  // The first sheet unfurls from beneath the rolling ball; the rest spiral out.
  // Both counts are even so the actual contact point is a mesh vertex.
  const carrier=new T.PlaneGeometry(2.22,3.45,22,36);
  const sheet=mesh(root,carrier,ticket(4,[-1],true));
  function draw(b:number,ball:T.Vector3){
    root.visible=b>=447;if(!root.visible)return;
    const eject=smooth(459.5,462,b);
    const clear=smooth(462,468,b);
    const t=b-460;
    const speed=b<460?t*6:5*(1-Math.exp(-t*.82))+.51*t;
    const cam=s.camera;
    const wash=2.06*(smooth(447.95,449.1,b)-smooth(452.72,454,b));
    cam.getWorldDirection(dir);
    for(let i=0;i<batch.count;i++){
      const id=i*7;
      const a=hash(id)*TAU+t*(.27+.13*hash(id+1));
      const p=hash(id+2),r=1.73+p*1.71+eject*(.5+6.2*hash(id+3))+clear*p*7;
      const z=mod(speed+39*hash(id+4),39)-32;
      const x=cos(a)*r*(1+.53*eject),y=1.98+sin(a)*r+t*.117*eject;
      // The projector parts the loose sheets at the entrance to the press.
      const up=wash*smooth(-1.9,.44,z)*smooth(1.96,2.82,y)*(1-smooth(1.68,3.46,abs(x+.76)));
      tmp.position.set(x,y+up,z);
      tmp.rotation.set(t*(.25+hash(id+5))+.3*i,1.43*cos(a)+t*.19,1.23*sin(a*.5)+t*.21+i);
      const depth=off.subVectors(tmp.position,cam.position).dot(dir);
      const angle=off.addScaledVector(dir,-depth).length();
      const opening=smooth(.6,1.9,depth)*smooth(.12*depth,.32*depth+.41,angle);
      const size=(.16+.47*hash(id+6)+.36*eject)*opening*smooth(447,452,b);
      tmp.scale.setScalar(Math.max(.001,size));
      tmp.updateMatrix();
      batch.setMatrixAt(i,tmp.matrix);
    }
    batch.instanceMatrix.needsUpdate=true;
    const guard=1-smooth(453.33,454,b);
    for(let i=0;i<specks.count;i++){
      const a=hash(i+801)*TAU+t*.34,r=1.12+hash(i+401)*5;
      tmp.position.set(r*cos(a),1.98+r*sin(a),mod(speed*1.21+i*12.271,29)-22);
      const depth=off.subVectors(tmp.position,cam.position).dot(dir);
      const edge=off.addScaledVector(dir,-depth).length();
      const clearance=smooth(.2,.41,edge/Math.max(.1,depth));
      const size=hash(i+33)*1.31*smooth(.7,2.16,depth)*lerp(1,clearance,guard);
      tmp.scale.set(size,size,size*(5-4*eject));
      tmp.rotation.set(0,0,0);
      tmp.updateMatrix();specks.setMatrixAt(i,tmp.matrix);
    }
    specks.instanceMatrix.needsUpdate=true;
    sheet.visible=b>458.9;
    flecks.visible=b>463&&b<463.88;
    if(!sheet.visible)return;
    const unfold=smooth(459,461,b),fall=smooth(468.6,471.5,b);
    const catchSheet=cradle(b),dip=dent(b);
    sheet.scale.setScalar(lerp(.001,1,unfold));
    const {position}=carrier.attributes;
    for(let i=0;i<position.count;i++){
      const x=position.getX(i),y=position.getY(i);
      const curl=sin(y*1.79-t*1.217)+sin(t*.768);
      const height=.25*(x*x)+.127*curl*y+.067*y*y+.119*x*sin(t*.81+y*1.7);
      // Ease the curl into a shallow bowl. Keep the paper tangent to the
      // bottom of the compressed ball at the centre, lifting the corners.
      position.setZ(i,lerp(height,.115*x*x+.038*y*y,catchSheet)-dip*Math.exp(-1.12*(x*x+y*y)));
    }
    position.needsUpdate=true;
    carrier.computeVertexNormals();
    const bank=smooth(461.74,462.93,b)-smooth(463.9,465.84,b);
    sheet.rotation.set(-PI/2+.19*cos(t)*(1-catchSheet)+fall*1.5,.119*sin(t*.8)*(1-catchSheet)+fall,.22*sin(t*.45)+.72*bank);
    sheet.position.copy(ball);
    sheet.position.y=1.409+.27*sin(t*.86)-fall*2.67;
    sheet.position.x+=2.8*fall;
    // The seventh hit shakes gold flecks out of the two edges of the ticket.
    if(flecks.visible){
      for(let i=0;i<flecks.count;i++){
        const age=ramp(463+.062*hash(i),463.52+.36*hash(i+10),b);
        const a=.19+1.08*hash(i+42),r=.54+(2.41+hash(i+90))*(1-(1-age)**2);
        const side=i%2===0?1:-1;
        const size=.032*arc(Math.sqrt(age))*(.68+.64*hash(88+i));
        tmp.position.set(ball.x+side*r*cos(a),sheet.position.y+r*sin(a)-2.6*age*age,(hash(i+12)-.5)*r);
        tmp.scale.set(size*(1+4*(1-age)),size,size);
        tmp.rotation.set(i+age*7,0,side*(a-age*1.37));
        tmp.updateMatrix();flecks.setMatrixAt(i,tmp.matrix);
      }
      flecks.instanceMatrix.needsUpdate=true;
    }
  }
  return {draw,dispose(){batch.dispose();specks.dispose();flecks.dispose()}};
}

function createRun(renderer:T.WebGLRenderer):SetInstance{
  const s=new Studio(renderer);
  const pages=[ticket(0),ticket(1),ticket(2),ticket(3)];
  const belts=conveyor(s,pages),gates=portal(s),vortex=tunnel(s);
  const projector=flyingPress(s);
  const skybox=sky(s,renderer);
  const flight=paperFlight(s);
  const dot=dome(s.world,s.dotPaint,[0,1,0],.528,64);
  const seal=postage(440),wipe=mesh(s.world,new T.PlaneGeometry(4.6,3.7),seal.material);
  wipe.castShadow=wipe.receiveShadow=false;
  wipe.renderOrder=1000;wipe.material.depthFunc=T.AlwaysDepth;
  const halo=new T.PointLight('#ff6540',1.2,4.9,2);s.world.add(halo);
  const fill=new T.DirectionalLight(0xffb8ba,0);
  fill.position.set(-.3,-2,1);s.world.add(fill);
  const fog=s.world.fog=new T.Fog('#347dff',9,42);
  const navy=new T.Color('#101064'),sunrise=new T.Color('#e8939f');
  const skyColor=new T.Color('#4587ff'),lig=new T.Color('#fff9ef'),warm=new T.Color('#ffa477');
  function draw(f:FrameState){
    const {beat:b,kick:k}=f;
    const lift=smooth(449,451,b);
    const transition=smooth(459,461,b);
    const travel=pressBeat(b);
    const roll=3.56*(travel-440)+.32*sin(travel*PI)+.132*(travel-440)**2;
    const t=b-460;
    const floor=.528+.56*abs(sin(PI*(b-440)*.5));
    const release=smooth(459,460,b);
    const start=lerp(floor,1.98+lerp(.405*sin((b-451)*1.19),.78*sin((b-451)*1.63),release),lift);
    const hop=abs(sin(t*PI*.33))*(1-smooth(460,464,b))*.43;
    const free=1.963+.27*sin(t*.86)+hop+1.01*arc(ramp(465,468,b))+1.3*smooth(468.6,470.5,b);
    const seat=1.409+.27*sin(t*.86)-dent(b)+.528*perform(f.t,b).stretch;
    const height=lerp(free,seat+.53*arc(ramp(459.85,463,b))+.125*arc(ramp(463.29,464.14,b)),
      smooth(460,460.92,b)-smooth(463.86,464.6,b));
    const sweep=lerp(.67*sin((b-451)*.97),1.19*sin((b-451)*1.15),release);
    dot.position.set(lerp(.32*sin(b*1.56)*(1-lift)+sweep*lift,.49*sin(t*.78),transition),lerp(start,height,transition),0);
    dot.rotation.x=b>=459.8&&b<464?0:-roll*.43;
    const {x,y}=dot.position;
    halo.position.copy(dot.position);halo.position.y+=.206;
    halo.intensity=.36+.15*k+transition*.32;
    fog.color.copy(skyColor).lerp(navy,smooth(448,452,b)).lerp(sunrise,smooth(455,460,b));
    fog.near=8+transition*2;fog.far=31+transition*11;
    s.key.color.copy(lig).lerp(warm,transition*.79);
    s.rim.intensity=.45+transition*2.3;
    s.rim.color.copy(lig).lerp(warm,transition);
    s.key.position.set(-4+8*transition,10,4);
    s.key.intensity=1.65-transition*.38;
    fill.intensity=.15+transition*.98;
    s.dotPaint.emissive.setRGB(.027+transition*.205,.009+.012*transition,.003);
    belts(b,roll,travel);gates(b);vortex(b);projector(f);
    if(b<452){
      // Clear the rollers in one crane move. Follow the projector upward
      // as it opens, then descend with its hinge into the next projection.
      const a=ramp(440,444,b),p=ramp(444,448,b),q=smooth(448,452,b);
      const climb=smooth(441.98,444.81,b),dip=smooth(446.28,449.16,b),rise=smooth(448.6,451.6,b);
      const blend=(v:number,w:number,z:number)=>lerp(lerp(v,w,climb),z,dip);
      const track=(v:XYZ,w:XYZ,z:XYZ)=>lerp3(lerp3(v,w,climb),z,dip);
      const eyeX=(1.28-2.43*a)*(1-smooth(442,443.5,b));
      // Look between the two axles. Counter the yaw near vertical to
      // keep the perforations tracking straight up the frame.
      const side=-1+3.17*smooth(444,445.94,b)-2.59*smooth(446.19,448.18,b);
      const bank=-.04-.92*Math.atan2(side,1.86+1.34*p);
      const eye=track([eyeX,1.72+.94*sin(PI*a),1.74+1.8*a],
        [side,6.11+3.41*arc(p)+1.17*p,1.18+1.34*p],[-.48*(1-q),.84+1.14*rise,4.78-.23*q]);
      const aim=track([x*.83,y*.76+.13,-.06],[0,.4,-.68],[0,1.08+.9*rise+.31*arc(ramp(447,449.5,b)),-.82]);
      s.aim(eye,aim,blend(38+8*a,51,49+7*q),blend(-.26+.42*a,bank,-.085*(1-q)),
        blend(.98,.57,.48),blend(.12,.18,.19+.04*rise),lerp3([x,y,0],[0,1.08+.9*rise,0],dip));
    }else if(f.t<hits[0]){
      // Let the ball drift to the middle before the first change of scale.
      const p=smooth(452,460,b);
      const pin=smooth(459.27,459.96,b);
      s.aim([x*pin,lerp(1.98,y+.2,pin),4.55-.94*p],[x*pin,lerp(1.98,y+.045,pin),0],56,0,.48,.23);
    }else{
      drumCamera(s,f,x,y);
    }
    skybox.draw(f);
    flight.draw(b,dot.position);
    const wipeIn=b<441;
    wipe.visible=wipeIn||b>471;
    if(wipe.visible){
      seal.update(b);
      const m=wipeIn?smooth(439.70,440.9,b):1-smooth(471.18,472.3,b);
      wipe.quaternion.copy(s.camera.quaternion);
      wipe.rotateZ(wipeIn?-.34:.41);wipe.rotateY((wipeIn?1:-1)*m*.28);
      wipe.position.set((wipeIn?1:-1)*3.64*m,1.19*m,-1.14).applyQuaternion(s.camera.quaternion).add(s.camera.position);
    }
    s.draw(renderer,f);
  }
  return {draw,dispose(){flight.dispose();skybox.drop();s.dispose()}};
}

export const createLaunch:SetFactory=renderer=>{
  let run:SetInstance|undefined,fold:SetInstance|undefined;
  return {
    draw(f){
      if(f.beat<472)(run??=createRun(renderer)).draw(f);
      else (fold??=createFold(renderer)).draw(f);
    },
    dispose(){run?.dispose();fold?.dispose()}
  };
};
