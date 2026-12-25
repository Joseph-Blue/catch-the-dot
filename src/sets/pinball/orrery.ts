import * as T from 'three';
import {type Studio,TAU,PI,group,mesh,turn,box,ring,cylinder,dome,flat,paint,weld,sin,cos} from '../vinyl/studio';
import {type Finishes,HIT,hit,step,halo} from './shared';

// Sunk into the table like a watch movement under a sapphire crystal.
// The radial coordinates are shared with the cut-out in the playfield.
const pitch=.04;
const driveTeeth=34, pinionTeeth=22;
const driveRadius=pitch*driveTeeth*.5;
const pinionRadius=pitch*pinionTeeth*.5;
const separation=driveRadius+pinionRadius;
const centralHits=[281.02,282.51,283.91,285.1,286.8,287.84,288.54,289.69,290.11,290.85,291.71,292.64,293.65,294.5,295.37,...HIT[0]];

function gearProfile(count:number){
 const radius=pitch*count*.5, tooth=TAU/count;
 const outline=new T.Shape();
 // Leave a little backlash at the root. Extrude in one piece so the light
 // catches both the rims and the spokes of the open gear.
 for(let i=0;i<count;i++){
  for(const [d,r] of [[-.5,-.045],[-.307,-.045],[-.143,.034],[.143,.034],[.307,-.045]]){
   const a=tooth*(i+d),x=(radius+r)*cos(a),y=(radius+r)*sin(a);
   if(i===0&&d===-.5)outline.moveTo(x,y);else outline.lineTo(x,y);
  }
 }
 outline.closePath();
 const n=count>30?6:5;
 for(let i=0;i<n;i++){
  const a=TAU*i/n,b=a+TAU/n;
  const slot=new T.Path(),outer=radius-.104,inner=.15;
  slot.absarc(0,0,outer,a+.07,b-.07,false);
  slot.absarc(0,0,inner,b-.229,a+.229,true);
  slot.closePath();outline.holes.push(slot);
 }
 return new T.ExtrudeGeometry(outline,{depth:.061,steps:1,curveSegments:18,bevelSize:.005,bevelThickness:.007,bevelSegments:1}).rotateX(-PI/2);
}

function sunburst(){
 const fan=new T.Shape();
 for(let i=0;i<48;i++){
  const r=i%4===0?(i%8===0?.534:.416):.283;
  const a=i*TAU/48;
  if(i===0)fan.moveTo(r,0);else fan.lineTo(r*cos(a),r*sin(a));
 }
 fan.closePath();
 return new T.ExtrudeGeometry(fan,{depth:.025,steps:1,bevelSize:.011,bevelThickness:.012,bevelSegments:2}).rotateX(-PI/2);
}

function crystal(g:T.Group){
 // Thin grazing glints cut across the lens; the clear centre stays open to
 // show parallax between the planets, the pinions and the deep blue dial.
 const glass=new T.ShaderMaterial({
  depthWrite:false,transparent:true,
  vertexShader:`
  varying vec3 eye;
  varying vec2 point;
  void main(){
    vec4 w=modelMatrix*vec4(position,1.);
    eye=cameraPosition-w.xyz;
    point=position.xz/1.592;
    gl_Position=projectionMatrix*viewMatrix*w;
  }`,
  fragmentShader:`
  varying vec3 eye;
  varying vec2 point;
  void main(){
    float r=length(point);
    vec3 v=normalize(eye);
    float a=dot(point,vec2(.82,-.572))+.57*v.x+.46*v.z;
    float strip=(smoothstep(.495,.53,a)-smoothstep(.62,.73,a))*.079;
    strip+=.121*(smoothstep(.777,.795,a)-smoothstep(.798,.823,a));
    float edge=smoothstep(.873,1.,r)*.174;
    float gloss=pow(1.-v.y,3.)*.25;
    gl_FragColor=vec4(.65,.905,1.,strip+edge+gloss+.008);
    #include <colorspace_fragment>
  }`
 });
 const pane=mesh(g,new T.CircleGeometry(1.592,112).rotateX(-PI/2),glass,0,.002,0);
 pane.castShadow=false;pane.receiveShadow=false;
}

export function makeOrrery(s:Studio,base:T.Group,m:Finishes,glow:T.Texture){
 const core=group(base,-.18,0,-1.16);
 const casework=group(core);
 const enamel=paint('#061328',.31,.41);
 const dusk=paint('#152b50',.37,.68);
 const patina=paint('#c58741',.26,.78);
 const darkCopper=paint('#6f4237',.33,.76);
 const coldMetal=paint('#678398',.32,.78);
 const silver=paint('#f3edcf',.23,.7);
 const starlight=flat('#fff1bb');

 // Flared lip and recessed, stepped interior. Only the top .024 of the
 // bezel protrudes, so no part intersects the ball on its way across.
 turn(casework,s.gold,0,0,[[1.921,-.014],[1.921,.006],[1.894,.022],[1.873,.022],[1.858,.01],[1.58,.01],[1.564,-.007],[1.564,-.053],[1.64,-.104]],136);
 turn(casework,enamel,0,0,[[1.859,.011],[1.598,.011],[1.598,.003],[1.859,.003]],128);
 turn(casework,dusk,0,0,[[1.64,-.1],[1.719,-.2],[1.719,-1.98],[1.63,-2.06],[0,-2.06]],96);
 ring(casework,s.gold,[0,-.207,0],1.693,.018,96);
 ring(casework,coldMetal,[0,-.642,0],1.693,.021,96);
 ring(casework,s.brass,[0,-1.623,0],1.697,.026,96);
 cylinder(casework,enamel,[0,-2.096,0],1.76,.084,100);
 for(let i=0;i<60;i++){
  const tick=group(casework);tick.rotation.y=TAU*i/60;
  const big=i%5===0;
  box(tick,big?s.gold:silver,[0,.016,big?1.771:1.798],[big?.045:.016,.008,big?.121:.052],0);
  if(big){
   cylinder(tick,s.brass,[0,.016,1.83],.028,.009,10);
   box(tick,s.ebony,[0,.022,1.83],[.039,.004,.008],0).rotation.y=.78;
   box(tick,darkCopper,[0,-1.095,1.685],[.068,1.724,.068],.009,1);
   box(tick,m.cyan,[0,-.485,1.647],[.019,.26,.008],0);
  }
 }
 const colours=['#ff4a82','#44c9ff','#ffb727','#31ffd4'];
 const cells=colours.map((col,i)=>{
  const light=flat(col);
  const quarter=group(casework);quarter.rotation.y=[PI,PI*.5,-PI*.5,0][i]+.043;
  const arc=ring(quarter,light,[0,.004,0],1.658,.021,48,8,PI/2-.086);
  arc.rotation.y=-PI/2;
  // A jewel at each cardinal point ties the four quarter arcs together.
  const stud=group(casework);stud.rotation.y=i*PI*.5;
  cylinder(stud,s.gold,[0,.013,1.658],.048,.018,4);
  cylinder(stud,starlight,[0,.022,1.658],.026,.007,4);
  return {light,tint:new T.Color(col)};
 });

 // Recessed train: all three outer pinions mesh at the same pitch circle.
 const driver=gearProfile(driveTeeth),satellite=gearProfile(pinionTeeth);
 // Three engraved constellation figures between the axles. Their light is
 // deliberately dimmer than the clock marks at the glass surface.
 const blueHour=flat('#758faf');
 for(let i=0;i<3;i++){
  const chart=group(casework,0,-2.04,0);
  chart.rotation.y=TAU*i/3-.59;
  let prev:[number,number]|undefined;
  for(const [j,[x,z]] of [[.664,-.04],[.927,-.24],[1.151,.067],[1.482,-.148],[1.371,.318]].entries()){
   if(prev){
    const [px,pz]=prev;
    box(chart,coldMetal,[(x+px)*.5,-.001,(z+pz)*.5],[Math.hypot(x-px,z-pz),.01,.012],0).rotation.y=-Math.atan2(z-pz,x-px);
   }
   const star=cylinder(chart,blueHour,[x,.01,z],j===2?.056:.023,.011,4);
   if(j===2)star.scale.z=1.45;
   prev=[x,z];
  }
 }
 const train=[0,1,2,3].map(i=>{
  const a=(i-1)*TAU/3-.42;
  const x=i?separation*cos(a):0,z=i?separation*sin(a):0;
  const body=group(core,x,-1.18,z);
  const r=i?pinionRadius:driveRadius;
  mesh(body,i?satellite:driver,i===1?coldMetal:patina);
  ring(body,s.gold,[0,.065,0],r-.076,.009,64,5);
  cylinder(body,darkCopper,[0,.083,0],.116,.067,24);
  cylinder(body,s.gold,[0,.128,0],.084,.035,24);
  cylinder(body,dusk,[0,.157,0],.047,.028,12);
  cylinder(casework,dusk,[x,-1.53,z],.077,.928,24);
  if(i){
   ring(casework,patina,[x,-1.67,z],.41,.025,48,6);
   cylinder(casework,coldMetal,[x,-1.46,z],.199,.096,32);
  }
  weld(body);
  // Opposite angular velocities; a valley always faces a mating tooth.
  const phase=((driveTeeth+pinionTeeth)*a+(pinionTeeth-1)*PI)/pinionTeeth;
  return {body,phase};
 });
 cylinder(casework,s.gold,[0,-.844,0],.078,.57,24);
 for(const [y,r] of [[-.831,.173],[-.73,.154],[-.597,.126]]){
  cylinder(casework,dusk,[0,y,0],r,.084,42);
  ring(casework,s.brass,[0,y+.036,0],r,.015,42,7);
 }

 // The clock hand for each planet is also its support arm.
 const orbit1=group(core,0,-.381,0),orbit2=group(core,0,-.363,0);
 const inner=.751,outer=1.276;
 ring(casework,s.brass,[0,-.696,0],inner,.017,92,7);
 ring(casework,s.gold,[0,-.813,0],outer,.018,112,7);
 for(const [arm,d,h] of [[orbit1,inner,.315],[orbit2,outer,.45]] as const){
  box(arm,patina,[.5*d,-h,0],[d,.055,.052],.016,1);
  cylinder(arm,s.gold,[d,-h*.5,0],.022,h,16);
  cylinder(arm,s.chrome,[d,-h,0],.061,.08,18);
 }
 const turquoise=paint('#18eadd',.21,.241);
 turquoise.emissive.set('#086176');
 const cradle=group(orbit1,inner);
 dome(cradle,turquoise,[0,0,0],.166,40);
 const globe=group(cradle);globe.rotation.z=.34;
 ring(globe,silver,[0,0,0],.167,.01,42,6);
 for(const h of [-.072,.072])ring(globe,s.gold,[0,h,0],.151,.006,40,6);
 ring(globe,s.gold,[0,0,0],.182,.009,40,6).rotation.x=PI*.5;
 cylinder(globe,s.gold,[0,0,0],.012,.416,12);
 const axis=group(orbit1,inner);axis.rotation.z=1.057;
 const moon=group(axis);
 dome(moon,s.ivory,[.252,0,0],.043,20);
 ring(axis,s.chrome,[0,0,0],.252,.005,42,6);
 const amber=paint('#ffaf71',.239,.192);
 amber.emissive.set('#793324');
 const saturn=group(orbit2,outer);saturn.rotation.x=.69;saturn.rotation.z=-.35;
 dome(saturn,amber,[0,0,0],.199,44);
 for(const [r,y,w] of [[.25,0,.016],[.282,0,.014],[.319,0,.009]]){
  ring(saturn,r===.282?starlight:s.gold,[0,y,0],r,w,64,7);
 }
 ring(saturn,s.brass,[0,-.061,0],.19,.009,44,6);
 ring(saturn,s.ivory,[0,.086,0],.179,.011,44,6);
 // The sun is a luminous centre with its own gold escapement.
 const sun=group(core,0,-.371);
 mesh(sun,sunburst(),s.gold,0,-.024,0);
 const disk=paint('#ffb52c',.245,.18);
 dome(sun,disk,[0,0,0],.273,52);
 ring(sun,s.brass,[0,.018,0],.31,.016,76,8);
 weld(orbit2);weld(sun);weld(cradle);
 const blaze=halo(core,glow,0,-.23,0,'#ff9a23',1.348,.39);
 const corona=ring(core,flat('#ffdf75'),[0,-.116,0],.51,.018,72,6);
 corona.material.depthWrite=false;corona.material.transparent=true;
 corona.castShadow=false;
 weld(casework);
 crystal(core);
 const white=new T.Color('#fff5c5');
 const spin=(b:number)=>{
  let energy=0,ticks=0;
  for(const h of centralHits){
   energy=Math.max(energy,hit(b,h,4.65));
   ticks+=step(b,h,h+.57);
  }
  const elapsed=b-280;
  const winding=step(b,HIT[0][3]-.24,HIT[0][3]+.89);
  const movement=.38*elapsed+.153*ticks+.78*winding;
  train.forEach(({body,phase},i)=>body.rotation.y=i?-phase-movement*driveTeeth/pinionTeeth:movement);
  orbit1.rotation.y=-movement*1.38-.25;
  orbit2.rotation.y=.724*movement+2.04;
  moon.rotation.y=1.22*elapsed+movement;
  sun.rotation.y=.61*movement;
  disk.emissive.setRGB(.48+energy*.24,.132+energy*.143,.005);
  blaze.material.opacity=.307+energy*.29+.18*winding;
  corona.visible=winding>.001&&winding<.999;
  corona.scale.setScalar(1+winding*2.05);
  corona.material.opacity=Math.sin(PI*winding)*.83;
  cells.forEach(({light,tint},i)=>{
   const armed=step(b,HIT[0][i],HIT[0][i]+.12);
   const flash=hit(b,HIT[0][i],3.31);
   light.color.copy(tint).multiplyScalar(.14+.07*energy+.86*armed).lerp(white,.89*flash+.17*winding);
  });
 };
 return spin;
}
