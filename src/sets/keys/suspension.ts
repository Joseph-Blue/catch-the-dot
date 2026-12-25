import * as T from 'three';
import {type Studio,type XY,PI,TAU,sin,cos,mesh,box,group,cylinder,texture,print,weld} from '../vinyl/studio';

type Rim=(theta:number)=>[radius:number,height:number];
const spokes=32, samples=spokes*6;
const clevis=.142, pivot=3.895, neck=.115, rest=.434;
const wire=.018, coilRadius=.082;

// A rolled webbing seam around the cut edge of the fabric. Its stitch UVs
// travel with the cloth; the two narrow metal beads keep the piping rounded.
function binding(s:Studio,base:T.Group){
  const fabric=texture(1024,c=>{
    c.fillStyle='#2227ad';c.fillRect(0,0,1000,1000);
    for(let i=0;i<256;i++){
      c.fillStyle=i%2?'#132875':'#273ad8';c.fillRect(i*1000/256,0,1000/256,1000);
    }
    c.fillStyle='#485fff';c.fillRect(0,330,1000,340);
    c.fillStyle='#ffebaf';
    for(let j=0;j<48;j++)for(const y of [255,745]){
      c.fillRect((j+.125)*1000/48,y-37,15,74);
    }
  },96);
  fabric.wrapS=T.RepeatWrapping;
  fabric.repeat.x=4;
  const angles=Array.from({length:samples},(_,j)=>j*TAU/samples);
  const xs=angles.map(sin),zs=angles.map(cos);
  xs.push(xs[0]);zs.push(zs[0]);
  // Sweep profiles around the same boundary samples as the end fittings.
  function sweep(profile:XY[],finish:T.Material){
    const n=profile.length,geo=new T.BufferGeometry();
    const pos=new T.BufferAttribute(new Float32Array((samples+1)*n*3),3).setUsage(T.DynamicDrawUsage);
    const uv:number[]=[],index:number[]=[];
    for(let j=0;j<=samples;j++)for(let k=0;k<n;k++){
      uv.push(j/samples,.5+profile[k][0]/.186);
      if(j===samples)continue;
      const a=j*n+k,b=j*n+(k+1)%n;
      index.push(a,b,a+n,b,b+n,a+n);
    }
    geo.setIndex(index);
    geo.setAttribute('position',pos);geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
    const rim=mesh(base,geo,finish);
    rim.frustumCulled=false;
    return (edge:XY[])=>{
      let id=0;
      for(let j=0;j<=samples;j++){
        const [r,y]=edge[j%samples];
        for(const [dr,dy] of profile){
          pos.setXYZ(id++,(r+dr)*xs[j],y+dy,(r+dr)*zs[j]);
        }
      }
      pos.needsUpdate=true;geo.computeVertexNormals();
    };
  }
  const round=(r:number,y:number,radius:number):XY[]=>Array.from({length:10},(_,j)=>
    [r+radius*sin(TAU*j/10),y+radius*cos(TAU*j/10)]);
  const bands=[
    sweep([[-.081,-.03],[-.081,.01],[-.068,.036],[-.048,.044],
      [.048,.044],[.079,.034],[.095,.009],[.094,-.039],[.077,-.063],[-.063,-.063]],
      print(fabric,'#ffffff',.69)),
    sweep(round(-.078,.008,.021),s.chrome),
    sweep(round(.084,.013,.024),s.gold)
  ];
  return (resolve:Rim)=>{
    const edge=angles.map(a=>resolve(a));
    for(const update of bands)update(edge);
    return edge;
  };
}

// The two eyes are bent wire hooks around horizontal pins. They swivel about
// those pins without stretching. Only the helix pitch changes under tension.
function springWire(){
  const eye=[
    [0,-.045,.02],[0,-.05,-.01],[0,-.03,-.04],[0,.008,-.049],
    [0,.042,-.028],[0,.05,.012],[0,.039,.044],[-.015,.026,.066],
    [-.047,.04,.088],[-.033,.075,.109],[0,coilRadius,neck]
  ].map(([x,y,z])=>new T.Vector3(x,y,z));
  const coils=Array.from({length:85},(_,j)=>{
    const u=j/84,a=u*TAU*7;
    return new T.Vector3(coilRadius*sin(a),coilRadius*cos(a),rest*u);
  });
  const tube=(p:T.Vector3[],n:number)=>new T.TubeGeometry(new T.CatmullRomCurve3(p),n,wire,8);
  const collar=new T.CylinderGeometry(.025,.025,.047,12).rotateZ(-PI/2)
    .rotateY(-.153).translate(0,coilRadius,neck);
  return {eye:tube(eye,26),helix:tube(coils,98),collar};
}

export function suspension(s:Studio,base:T.Group){
  const hem=binding(s,base);
  const fixed=group(base);
  // Seat each pin in two cheeks. Inside and outside use the same pressing,
  // facing each other. The aluminium spindle stays perpendicular to the pull.
  const fitting=new T.Group();
  for(const sign of [-1,1]){
    box(fitting,s.brass,[sign*.089,0,-.05],[.047,.089,.144],.017,1);
    cylinder(fitting,s.gold,[sign*.089,0,0],.051,.047,14).rotation.z=PI/2;
    cylinder(fitting,s.ebony,[sign*.116,0,0],.024,.018,6).rotation.z=PI/2;
  }
  cylinder(fitting,s.steel,[0,0,0],.023,.229,12).rotation.z=PI/2;
  box(fitting,s.lacquer,[0,.006,-.104],[.236,.086,.063],.022,1);
  weld(fitting);
  for(let j=0;j<spokes;j++){
    const mount=group(fixed);
    mount.rotation.y=j*TAU/spokes;
    const shell=group(mount,0,-.377,4.44);
    cylinder(shell,s.ebony,[0,0,0],.133,.054,20).rotation.x=PI/2;
    cylinder(shell,s.chrome,[0,0,.032],.117,.039,20).rotation.x=PI/2;
    cylinder(shell,j%4?s.gold:s.ivory,[0,0,.066],.086,.041,6).rotation.x=PI/2;
    box(shell,s.ebony,[0,0,.088],[.102,.024,.008],0).rotation.z=.53;
    box(mount,j%2?s.ivory:s.canary,[0,.106,4.215],[.135,.063,.222],.021,1);
  }
  weld(fixed);
  function repeat(geo:T.BufferGeometry,material:T.Material,count:number){
    const batch=new T.InstancedMesh(geo,material,count);
    batch.castShadow=true;batch.receiveShadow=true;batch.frustumCulled=false;
    batch.instanceMatrix.setUsage(T.DynamicDrawUsage);
    geo.addEventListener('dispose',()=>batch.dispose());
    base.add(batch);
    return batch;
  }
  const caps=fitting.children.map(o=>{
    const part=o as T.Mesh<T.BufferGeometry,T.Material>;
    return repeat(part.geometry,part.material,spokes*2);
  });
  const g=springWire();
  const hooks=repeat(g.eye,s.chrome,spokes*2),springs=repeat(g.helix,s.steel,spokes);
  const collars=repeat(g.collar,s.gold,spokes*2);
  // A ferrule bridges the fixed-radius hook and the first active turn.
  collars.instanceMatrix=hooks.instanceMatrix;
  const bars=[...caps,hooks,springs];
  const a=new T.Matrix4(),b=new T.Matrix4(),flip=new T.Matrix4().makeRotationY(PI);
  const frames=Array.from({length:spokes},(_,i)=>{
    const theta=i*TAU/spokes;
    const radial=new T.Matrix4().makeRotationY(theta);
    const fixed=radial.clone().multiply(flip).setPosition(pivot*sin(theta),0,pivot*cos(theta));
    for(const part of caps)part.setMatrixAt(i+spokes,fixed);
    return {radial,x:sin(theta),z:cos(theta)};
  });
  const scale=new T.Vector3(1,1,1);
  return (_t:number,resolve:Rim)=>{
    const rim=hem(resolve);
    for(let i=0;i<spokes;i++){
      const [r,y]=rim[i*samples/spokes],inner=r+clevis;
      const {radial,x,z}=frames[i];
      const gap=pivot-inner,span=Math.hypot(gap,y);
      a.copy(radial).setPosition(inner*x,y,inner*z);
      for(const part of caps)part.setMatrixAt(i,a);
      a.multiply(b.makeRotationX(Math.atan2(y,gap)));
      hooks.setMatrixAt(i,a);
      b.copy(a).multiply(flip).setPosition(pivot*x,0,pivot*z);
      hooks.setMatrixAt(i+spokes,b);
      a.multiply(b.makeTranslation(0,0,neck));
      scale.z=(span-2*neck)/rest;
      springs.setMatrixAt(i,a.scale(scale));
    }
    for(const bar of bars)bar.instanceMatrix.needsUpdate=true;
  };
}
