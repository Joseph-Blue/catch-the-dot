import * as T from 'three';
import {PI,TAU,sin,cos,Studio,group,mesh,dome,ring,cylinder,weld,paint,flat,circle,texture} from './studio';

// A circular velvet house. The pleats are modelled so the proscenium can be
// seen obliquely as the camera circles, and the floor can take over overhead.
function curtain(g:T.Group,warm:boolean){
  const velvet=new T.CylinderGeometry(16.3,16.3,28,840,20,true);
  const pos=velvet.getAttribute('position');
  const dim=new T.Color(warm?'#390c36':'#0d1f65');
  const lit=new T.Color(warm?'#e33140':'#1cb5bd');
  const dye=new T.Color();
  const colors=[];
  for(let i=0;i<pos.count;i++){
    const a=Math.atan2(pos.getX(i),pos.getZ(i)),y=pos.getY(i);
    const scallop=cos(14*a), fold=84*a+sin(14*a)*.74+.86*cos(28*a)*y/13;
    const rad=16.21+scallop*.3+.29*sin(fold)+.05*cos(fold*2);
    pos.setXYZ(i,rad*sin(a),y,rad*cos(a));
    const wash=Math.exp(-((y+2.7)**2)/39);
    const side=.32+.28*sin(fold+.33)+.086*cos(2*fold-1.7)+.086*scallop;
    dye.copy(dim).lerp(lit,Math.max(.01,side)*(.42+.57*wash));
    colors.push(dye.r,dye.g,dye.b);
  }
  velvet.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  mesh(g,velvet,new T.MeshBasicMaterial({side:T.BackSide,vertexColors:true}));
}

export function opera(s:Studio,base:T.Group,warm:boolean){
  const root=group(base),decor=group(root);
  const drape=group(root);
  curtain(drape,warm);
  // The fly rail and its practical bulbs are only seen on the ascent
  // from the last snare into the bell.
  const rail=group(drape);
  const velvet=new T.MeshBasicMaterial({color:'#112054',side:T.DoubleSide});
  mesh(rail,new T.CylinderGeometry(15.46,15.46,.72,168,1,true),velvet,0,13.65,0);
  for(const y of [13.31,14])ring(rail,s.gold,[0,y,0],15.45,.087,168,8);
  for(let i=0;i<100;i++){
    const a=i*TAU/100;
    dome(rail,i%5===0?s.canary:s.bright,[15.38*sin(a),13.65,15.38*cos(a)],.139,10);
  }
  weld(rail);
  const rim=warm?8.17:6.35, y=warm?-1.14:-3.41;
  const enamel=paint(warm?'#711634':'#144488',.54,.15);
  const floor=paint(warm?'#c22e2f':'#0b8ea7',.57,.08);
  const ebony=paint(warm?'#3f1030':'#092155',.35,.2);
  const neon=flat(warm?'#ffbd62':'#6efaf0');
  const pearl=flat(warm?'#ffed99':'#e2ffef');
  const trim=paint(warm?'#efab6c':'#89ebe3',.32,.7);
  circle(decor,floor,[0,y-.68,0],17,180);
  // Low circular plinth, three illuminated gallery steps and a scalloped rail.
  cylinder(decor,ebony,[0,y-.37,0],rim,.73,148);
  ring(decor,trim,[0,y+.02,0],rim,.098,148,8);
  ring(decor,neon,[0,y-.43,0],rim,.051,148,8);
  for(let k=0;k<3;k++){
    const r=rim+1.48+1.48*k, top=y-.44+.58*k;
    const face=mesh(decor,new T.CylinderGeometry(r,r,.69,144,1,true),enamel,0,top-.345,0);
    face.material=face.material.clone();
    face.material.side=T.DoubleSide;
    mesh(decor,new T.RingGeometry(r,r+1.54,144).rotateX(-PI/2),k===1?floor:enamel,0,top,0);
    ring(decor,trim,[0,top,0],r,.073,144,8);
    ring(decor,neon,[0,top-.18,0],r-.022,.032,144,6);
    for(let j=0;j<84;j++){
      const a=TAU*(j+k*.5)/84;
      dome(decor,j%3===0?pearl:neon,[r*sin(a),top+.025,r*cos(a)],.094,8);
    }
  }
  // Inlaid brass stars on the apron.
  for(let i=0;i<28;i++){
    const arch=group(decor);
    arch.rotation.y=i*TAU/28;
    const rosette=group(arch,0,y-.644,rim+.76);
    for(let k=0;k<2;k++)dome(rosette,trim,[0,0,0],.56,8).scale.set(k===0?1.48:.27,.078,k===0?.24:.91);
    dome(rosette,pearl,[0,.068,0],.135,8);
  }
  weld(decor);

  const halo=texture(128,c=>{
    const glow=c.createRadialGradient(500,500,0,500,500,500);
    glow.addColorStop(0,'rgba(255,255,215,1)');
    glow.addColorStop(.15,'rgba(255,239,198,.56)');
    glow.addColorStop(.44,'rgba(255,225,212,.185)');
    glow.addColorStop(1,'rgba(255,230,220,0)');
    c.fillStyle=glow;c.fillRect(0,0,1000,1000);
  });
  const fog=new T.ShaderMaterial({
    uniforms:{tint:{value:new T.Color(warm?'#ffcc83':'#7cfafd')}},
    vertexShader:`
      varying vec3 local;varying vec3 eye;
      void main(){
        local=position;vec4 p=modelViewMatrix*vec4(position,1.);
        eye=mat3(modelViewMatrix)*normal;gl_Position=projectionMatrix*p;
      }`,
    fragmentShader:`
      uniform vec3 tint;varying vec3 local;varying vec3 eye;
      void main(){
        float h=local.y/11.;
        float mist=(1.-smoothstep(0.,1.,h))*pow(abs(normalize(eye).z),1.65);
        gl_FragColor=vec4(tint,mist*.46);
        #include <colorspace_fragment>
      }`,
    blending:T.AdditiveBlending,transparent:true,depthWrite:false,
  });
  const beam=new T.CylinderGeometry(2.02,.38,11,24,1,true).translate(0,5.5,0);
  const fixture=group(root);
  cylinder(fixture,ebony,[0,-.51,0],.562,1.01,18);
  ring(fixture,s.brass,[0,-.12,0],.548,.061,24,8);
  circle(fixture,pearl,[0,.02,0],.464,28);
  weld(fixture);
  root.remove(fixture);
  const lamps=Array.from({length:14},(_,i)=>{
    const a=i*TAU/14;
    const bracket=group(root,0,y+1.44,0);
    bracket.rotation.y=a;
    const head=fixture.clone();
    bracket.add(head);
    head.position.z=rim+4.83;
    mesh(head,beam,fog);
    const flare=new T.Sprite(new T.SpriteMaterial({map:halo,blending:T.AdditiveBlending,depthWrite:false}));
    head.add(flare);flare.position.y=.23;
    return {head,flare,a};
  });
  root.traverse(obj=>{obj.castShadow=false;obj.receiveShadow=false});
  return (beat:number,drop=0)=>{
    drape.position.y=-drop;rail.visible=drop>0;
    lamps.forEach(({head,flare,a},i)=>{
      head.rotation.x=-.27;
      head.rotation.z=.36*sin(.493*beat+2*a)+(i%2===0?.17:-.17);
      flare.scale.setScalar(2.42+.29*sin(beat*PI+3*a));
    });
  };
}
