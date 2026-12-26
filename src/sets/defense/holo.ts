import * as T from 'three';
import {makeCanvas} from '../../preview';
import {font, spark, line, type Ctx} from '../../art/draw';
import {clamp, smooth} from '../../time';
import type {FrameState} from '../../types';

type Projection = {id:string,tone?:'cyan'|'amber'} & (
  | {lines:readonly string[],focus?:string}
  | {panel:{height:number,paint:(c:Ctx)=>void}}
);

// Print the light mask once. The shield floats in a different focal plane
// from the letters. The glint and the aperture are driven by film time.
function ink(w:number,h:number,draw:(c:Ctx)=>void){
  const sheet=makeCanvas();
  sheet.width=Math.ceil(w*1.5);
  sheet.height=Math.ceil(h*1.5);
  const c=sheet.getContext('2d')!;
  c.scale(sheet.width/w,sheet.height/h);
  draw(c);
  const map=new T.CanvasTexture(sheet);
  map.anisotropy=8;
  map.colorSpace=T.SRGBColorSpace;
  return map;
}
const phosphors={
  cyan:{rim:'#68fff5',edge:'#00bbe7',low:'#093356',dark:'#030e36',paper:'#f1ffff',spot:'#ffe65b'},
  amber:{rim:'#ffe889',edge:'#ff8629',low:'#6e241e',dark:'#210e31',paper:'#fffbea',spot:'#79fff0'}
};

export function makeHolo(parent:T.Object3D,opt:Projection){
  const p=phosphors[opt.tone??'cyan'];
  const root=new T.Group(),light=new T.Group();
  root.name='Projection '+opt.id;
  parent.add(root);root.add(light);
  root.visible=false;
  const width=1024;
  const lines='lines' in opt?opt.lines:[];
  const size=Math.min(91,797/Math.max(...lines.map(l=>Array.from(l).length),1));
  const pitch=1.22*size;
  const H='panel' in opt?opt.panel.height:Math.round(Math.max(183,pitch*lines.length+59));
  const height=H/width;
  const print=ink(width,H,c=>{
    if('panel' in opt)return opt.panel.paint(c);
    const path=new Path2D();
    path.moveTo(4,32);path.lineTo(32,4);path.lineTo(927,4);path.lineTo(941,16);
    path.lineTo(997,16);path.lineTo(1020,39);path.lineTo(1020,H-32);
    path.lineTo(992,H-4);path.lineTo(113,H-4);path.lineTo(99,H-15);
    path.lineTo(24,H-15);path.lineTo(4,H-35);path.closePath();
    const g=c.createLinearGradient(0,0,0,H);
    g.addColorStop(0,p.low+'f1');g.addColorStop(.35,p.dark+'fa');g.addColorStop(.76,p.dark+'f5');g.addColorStop(1,p.low+'eb');
    c.fillStyle=g;c.fill(path);
    c.save();c.clip(path);
    c.strokeStyle=p.edge+'38';c.lineWidth=1.1;
    c.beginPath();
    for(let x=-60;x<1030;x+=39){c.moveTo(x,0);c.lineTo(x+41,H)}
    for(let y=9;y<H;y+=32){c.moveTo(0,y);c.lineTo(1024,y)}
    c.stroke();
    c.lineWidth=19;c.strokeStyle=p.edge+'45';c.stroke(path);c.restore();
    c.lineWidth=5;c.strokeStyle=p.rim;c.stroke(path);
    line(c,40,6,165,6,p.rim,10);line(c,864,H-6,979,H-6,p.rim,10);
    line(c,162,31,162,H-32,p.edge,2.6);
    for(let k=0;k<3;k++)line(c,955+16*k,10,962+16*k,2,p.rim,8);
    for(let i=0;i<25;i++)line(c,205+i*24,H-9,205+i*24,H-(i%4?15:21),p.edge,2);
    c.font=font(size);c.textBaseline='alphabetic';c.textAlign='left';
    c.lineJoin='round';c.lineWidth=2;
    opt.lines.forEach((str,i)=>{
      let x=577-c.measureText(str).width*.5;
      const y=H*.5+(i-(opt.lines.length-1)*.5)*pitch+size*.353;
      const idx=opt.focus?str.indexOf(opt.focus):-1;
      for(const [j,ch] of Array.from(str).entries()){
        const highlight=idx>=0&&j>=idx&&j<idx+opt.focus!.length;
        c.fillStyle=highlight?p.spot:p.paper;
        c.shadowBlur=highlight?11:6;c.shadowColor=highlight?p.spot+'94':p.edge+'a0';
        c.fillText(ch,x,y);x+=c.measureText(ch).width;
      }
    });
  });
  const badge='panel' in opt?null:ink(142,166,c=>{
    c.translate(71,78);
    c.shadowColor=p.edge;c.shadowBlur=8;
    c.beginPath();c.moveTo(0,-69);c.lineTo(57,-48);c.bezierCurveTo(57,18,49,38,0,71);
    c.bezierCurveTo(-49,38,-57,18,-57,-48);c.closePath();
    c.fillStyle=p.low;c.fill();
    c.lineWidth=7;c.strokeStyle=p.rim;c.stroke();c.shadowBlur=0;
    c.fillStyle=p.edge+'70';c.fillRect(-1,-52,2,91);
    spark(c,0,-16,34,p.rim,0,4,.29);
    c.font=font(29,'mono');c.fillStyle=p.paper;c.textAlign='center';c.fillText(opt.id,0,42);
  });
  const clock={value:0},power={value:0};
  function face(map:T.Texture,w:number,h:number,z:number,order:number){
    const m=new T.MeshBasicMaterial({map,side:T.DoubleSide,transparent:true,depthWrite:true,alphaTest:.026});
    m.forceSinglePass=true;
    m.onBeforeCompile=shader=>{
      shader.uniforms.uSec=clock;shader.uniforms.uPower=power;
      shader.fragmentShader='uniform float uSec,uPower;\n'+shader.fragmentShader.replace('#include <map_fragment>',`
        #include <map_fragment>
        vec2 p=vMapUv;
        float crest=1.-smoothstep(.0,.048,abs(p.y-uPower*1.19+.08));
        float sweep=exp(-abs(p.x-.09*p.y+0.25-1.75*fract(uSec*.37)) * 14.);
        float lineFade=1.-smoothstep(.007,.018,fwidth(p.y));
        float scan=sin(6.283*(p.y*47.-uSec*1.12))*lineFade;
        diffuseColor.rgb=diffuseColor.rgb*(1.025+scan*.044+sweep*.14)
          +vec3(.06,.12,.14)*(sweep*.5+crest);
        diffuseColor.a*=smoothstep(-.015,.018,uPower*1.08-p.y);
      `);
    };
    const panel=new T.Mesh(new T.PlaneGeometry(w,h),m);
    panel.position.z=z;panel.renderOrder=order;light.add(panel);
    return panel;
  }
  const plate=face(print,1,height,0,3);
  const emblem=badge&&face(badge,.139,.162,.018,4);
  if(emblem)emblem.position.x=-.412;
  // Wedge of light from a single emitter. The cone, lens bloom and two
  // bright outer rays all terminate in the same local-space socket.
  const volume=new T.ShaderMaterial({
    transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending,
    uniforms:{uSec:clock,uPower:power,tint:{value:new T.Color(p.rim)}},
    vertexShader:`varying vec2 st;
      void main(){st=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec2 st;
      uniform float uSec,uPower;uniform vec3 tint;
      void main(){
        float v=clamp((st.y-.133)/.857,0.,1.);
        float x=abs(st.x-.5)*2.;
        float beam=x/(.043+.9*v);
        float edge=1.-smoothstep(.935,1.,beam);
        float streak=pow(abs(cos(beam*18.+uSec*.83)),14.);
        float rim=exp(-abs(beam-.914)*82.);
        float focus=exp(-x*11.-abs(st.y-.133)*15.);
        float a=(edge*(.093+streak*.138)+rim*.48)*smoothstep(.1,.19,st.y)+focus;
        gl_FragColor=vec4(tint*(1.+focus),a*smoothstep(.0,.24,uPower));
        #include <colorspace_fragment>
      }`
  });
  volume.forceSinglePass=true;
  const rays=new T.Mesh(new T.PlaneGeometry(1,.111),volume);
  rays.position.set(0,-height/2-.054,-.006);
  rays.renderOrder=2;light.add(rays);
  const update=(f:FrameState,amount:number)=>{
    const x=clamp(amount);root.visible=x>.001;
    if(!root.visible)return;
    clock.value=f.t;power.value=x;
    const open=smooth(0,.44,x);
    const width=.02+.98*open;
    light.scale.x=width;
    plate.material.opacity=smooth(.02,.35,x);
    if(!emblem)return;
    emblem.material.opacity=smooth(.45,.8,x);
    emblem.rotation.y=.13*Math.sin(f.t*3.6);
    emblem.position.z=.021+.005*Math.cos(f.t*3.6);
  };
  return {root,height,update};
}
