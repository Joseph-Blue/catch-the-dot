import * as T from 'three';
import type {FrameState} from '../../types';
import lyrics from '../../data/lyrics.json';
import {glints} from './accents';
import {boothIn} from './relay';
import {makeReply} from './reply';
import {Studio,type XYZ,PI,TAU,abs,cos,sin,exp,pow,frac,seed,range,smooth,ease,mix,lerp3,ink,red,milk,group,mesh,box,cylinder,circle,dome,ring,tube,turn,paint,print,flat,texture,paper,annulus,text,weld} from './studio';

const chops=lyrics.filter(row=>row.s>67&&row.s<79)
  .flatMap(row=>row.words.filter(([,text])=>text==='没').map(([start])=>Number(start)));

function label(){
  return texture(1536,c=>{
    paper(c,milk);
    annulus(c,red,470,66); annulus(c,ink,428,7);
    annulus(c,ink,405,3); annulus(c,ink,232,3);
    c.save(); c.translate(500,500);
    for(let i=0;i<120;i++){
      c.fillStyle=i%5===0?milk:ink;
      c.fillRect(-2,-487,4,i%5===0?38:22); c.rotate(TAU/120);
    }
    c.restore();
    const title='稳稳地接住你';
    for(let i=0;i<title.length;i++){
      c.save(); c.translate(500,500); c.rotate((i-2.5)*.435);
      text(c,title[i]!,116,ink,0,-324);
      c.restore();
    }
    for(const x of [182,818]){
      annulus(c,ink,53,5,x,500);
      text(c,x<500?'?':'!',78,ink,x,487);
    }
    c.save(); c.translate(500,500);
    for(let i=0;i<25;i++){
      c.fillStyle=ink;
      c.fillRect(-4,-205,8,i%5===0?59:23);
      c.rotate(TAU/25);
    }
    c.restore();
    c.save(); c.translate(500,500);
    for(let i=-8;i<=8;i++){
      c.save(); c.rotate(i*.148);
      c.fillStyle=i===0?red:ink;
      const h=13+30*(1+sin(i*.6))*(1+cos(i*1.2));
      c.beginPath(); c.roundRect(-10,314-h/2,20,h,10); c.fill(); c.restore();
    }
    c.restore();
  });
}

function makeVinyl(){
  const m=paint('#141322',.31,.53);
  m.envMapIntensity=.18;
  const ball={value:new T.Vector3()},shine={value:0},echo={value:0},dim={value:1};
  m.onBeforeCompile=shader=>{
    Object.assign(shader.uniforms,{ball,shine,echo,dim});
    shader.vertexShader='varying vec3 groove;\n'+shader.vertexShader.replace('#include <project_vertex>',`
      #include <project_vertex>
      groove=(modelMatrix*vec4(position,1.)).xyz;`);
    shader.fragmentShader=`
      varying vec3 groove;
      uniform vec3 ball;
      uniform float shine;
      uniform float echo;
      uniform float dim;
    `+shader.fragmentShader.replace('#include <shadowmap_pars_fragment>', '#include <shadowmap_pars_fragment>\n#include <shadowmask_pars_fragment>').replace('#include <opaque_fragment>',`
      float r=length(groove.xz);
      float a=atan(groove.z,groove.x)-shine*.11;
      vec3 eye=normalize(cameraPosition-groove);
      float cell=sin(r*535.+.25*sin(r*210.))*.5+.5;
      float line=mix(cell,.5,smoothstep(.003,.010,fwidth(r)));
      float bands=.67+.27*cos(1.24*r)+.095*sin(r*188.);
      float land=1.-smoothstep(.002,.013+fwidth(r),abs(fract((r-1.38)*2.)-.5));
      float runout=smoothstep(1.255,1.33,r)*(1.-smoothstep(3.31,3.375,r));
      float bevel=1.-smoothstep(.002,.008,abs(r-3.383));
      float g=abs(cos(a+.63+.4*eye.x+.12*eye.z));
      float h=abs(cos(a-1.21+.18*eye.z));
      vec3 oil=.55+.45*cos(vec3(0.,2.09,4.19)+6.*r+2.*a+2.*eye.z);
      vec3 sheen=vec3(.58,.70,1.)*(.15*pow(g,6.)+.33*pow(g,59.)+.42*pow(g,600.));
      sheen+=vec3(1.,.98,.92)*(.17*pow(h,74.)+.15*pow(h,512.));
      sheen+=.077*oil*pow(abs(sin(a*2.+.6)),3.);
      vec3 tint=(.024+sheen)*bands*(.46+.92*line)*runout;
      tint+=.067*bevel+.1*runout*land;
      float wave=exp(-20.*abs(r-echo))*smoothstep(.1,1.,echo);
      outgoingLight=(outgoingLight*.17+tint)*dim*(.34+.66*getShadowMask())+wave*vec3(.67,.35,.13);
      vec3 reflectedCenter=ball*vec3(1.,-1.,1.);
      float along=dot(eye,groove-reflectedCenter);
      float capsule=length(groove-along*eye-reflectedCenter);
      float reflected=(1.-smoothstep(.272,.501,capsule))*smoothstep(.0,.15,along);
      outgoingLight=mix(outgoingLight,vec3(.803,.008,.0005),reflected*(.12+.41*(1.-eye.y))*(.66+.34*line));
      #include <opaque_fragment>`);
  };
  m.customProgramCacheKey=()=>'vinyl';
  return {m,ball,shine,echo,dim};
}

function makeCartridge(s:Studio,base:T.Group,detachable:boolean){
  const {chrome,steel,gold,ebony,ivory,canary,lacquer}=s;
  const stand=group(base,3.89,0,-2.10);
  turn(stand,steel,0,0,[[.74,-.42],[.74,-.28],[.70,-.24],[.52,-.24],[.52,.05],[.47,.11],[0,.11]]);
  ring(stand,ebony,[0,-.22,0],.53,.04);
  cylinder(stand,ebony,[0,.16,0],.43,.25);
  for(let i=0;i<20;i++){
    const a=TAU*i/20;
    const o=box(stand,i===0?lacquer:ivory,[.432*sin(a),.18,.432*cos(a)],[.02,i%5===0?.17:.09,.013],0);
    o.rotation.y=a;
  }
  const rest=group(base,4.46,0,.69);
  cylinder(rest,ebony,[0,-.3,0],.23,.2);
  cylinder(rest,chrome,[0,.035,0],.086,.6);
  box(rest,ebony,[0,.31,0],[.44,.15,.34],.065);
  for(const d of [-1,1])box(rest,ebony,[d*.17,.403,0],[.1,.24,.34],.04);
  weld(stand); weld(rest);
  const hub=group(base,3.89,.46,-2.10);
  const arm=group(hub);
  const frame=group(arm);
  cylinder(frame,chrome,[0,-.085,0],.346,.21);
  ring(frame,ebony,[0,-.018,0],.325,.025);
  cylinder(frame,ebony,[0,.092,0],.273,.18);
  circle(frame,chrome,[0,.184,0],.214);
  cylinder(frame,gold,[0,.185,0],.082,.046);
  box(frame,ebony,[0,.21,0],[.119,.008,.026],0);
  // Counterweight and cartridge are both mounted to the rotating gimbal.
  tube(frame,chrome,[[.54,0,-1.046],[0,0,0],[-.84,0,1.645],[-1.034,0,2.24],[-1.44,-.075,2.747]],.087,48,20);
  const counter=group(frame,.39,0,-.754);
  counter.rotation.order='YXZ'; counter.rotation.y=-.482; counter.rotation.x=-PI/2;
  cylinder(counter,ebony,[0,0,0],.287,.65);
  for(let i=0;i<13;i++){
    ring(counter,chrome,[0,i*.031-.115,0],.281,.011,48,7);
  }
  cylinder(counter,steel,[0,.33,0],.268,.05);
  const head=group(frame,-1.48,-.067,2.77);
  head.rotation.y=-.711;
  cylinder(head,ebony,[0,0,-.096],.135,.313).rotation.x=PI/2;
  for(let i=0;i<2;i++)cylinder(head,chrome,[0,0,-.17+i*.126],.139,.037).rotation.x=PI/2;
  box(head,canary,[0,-.026,.24],[.424,.177,.77],.051);
  box(head,ebony,[0,-.177,.32],[.369,.19,.52],.037);
  box(head,lacquer,[0,-.232,.495],[.317,.103,.263],.023);
  const stem=tube(head,gold,[[0,-.219,.43],[0,-.315,.544],[0,-.386,.529]],.022,14);
  tube(head,chrome,[[.136,0,.19],[.32,.03,.19],[.437,.214,.19],[.683,.24,.19]],.036,24);
  for(const d of [-1,1]){
    cylinder(head,steel,[d*.102,.061,.354],.049,.025,24);
    box(head,ebony,[d*.102,.075,.354],[.06,.005,.01],0).rotation.y=.74*d;
    tube(head,d<0?lacquer:s.ultramarine,[[d*.057,-.05,-.04],[d*.097,-.176,-.098],[d*.105,-.23,.05],[d*.105,-.19,.177]],.013,14,7);
  }
  const tip=arm.worldToLocal(head.localToWorld(new T.Vector3(0,-.386,.529)));
  if(detachable)arm.attach(stem);
  weld(frame);
  return {hub,arm,tip,stem};
}

function makePlinth(s:Studio,base:T.Group){
  const {chrome,steel,gold,ebony,ivory,canary,lacquer,ultramarine}=s;
  const plinth=group(base);
  box(plinth,ebony,[.47,-1.10,0],[10.56,.56,8.43],.26,4);
  box(plinth,lacquer,[.47,-.956,0],[10.62,.24,8.48],.115,3);
  box(plinth,ultramarine,[.47,-.67,0],[10.67,.65,8.53],.29,5);
  for(const d of [-1,1]){
    for(const e of [-1,1]){
      const x=.47+d*4.89,z=e*3.79;
      cylinder(plinth,steel,[x,-.346,z],.09,.031,32);
      box(plinth,ebony,[x,-.326,z],[.13,.012,.025],0).rotation.y=e*.83;
      cylinder(plinth,ebony,[x,-1.46,z],.263,.31,36);
    }
  }
  turn(plinth,ebony,0,0,[[3.80,-.361],[3.80,-.264],[3.72,-.218],[0,-.218]],152);
  cylinder(plinth,steel,[0,-.179,0],3.59,.214,160);
  ring(plinth,chrome,[0,-.211,0],3.604,.032,160);
  ring(plinth,chrome,[0,-.106,0],3.583,.023,160);
  cylinder(plinth,ebony,[0,-.087,0],3.49,.087,160);
  // Pitch fader, cue lever, transport buttons and a strobe.
  box(plinth,ebony,[4.49,-.338,2.18],[.83,.078,2.77],.032);
  box(plinth,steel,[4.49,-.299,2.18],[.09,.017,2.32],.008);
  for(let i=-10;i<=10;i++){
    box(plinth,i===0?canary:ivory,[4.73,-.292,2.18+i*.111],[i%5===0?.173:.09,.009,.017],0);
  }
  box(plinth,chrome,[4.49,-.205,2.54],[.62,.19,.23],.045);
  box(plinth,ebony,[4.49,-.105,2.54],[.52,.019,.029],0);
  for(let i=0;i<3;i++){
    const x=-4.089+i*.597;
    box(plinth,ebony,[x,-.316,3.338],[.586,.17,.77],.066);
    box(plinth,[lacquer,canary,ivory][i]!,[x,-.229,3.338],[.512,.215,.71],.057);
    if(i===0){
      const play=mesh(plinth,new T.CylinderGeometry(.17,.17,.02,3,1,false,PI/2),ivory);
      play.position.set(x,-.106,3.338);
    }
    if(i===1)for(const d of [-1,1])box(plinth,ebony,[x+d*.066,-.114,3.338],[.059,.019,.263],.006);
    if(i===2)box(plinth,ebony,[x,-.114,3.338],[.206,.019,.206],.006);
  }
  for(let i=0;i<4;i++){
    const x=-4.072,z=-3.31+i*.864;
    cylinder(plinth,ebony,[x,-.283,z],.341,.17);
    cylinder(plinth,steel,[x,-.108,z],.268,.398);
    ring(plinth,chrome,[x,.089,z],.247,.023,48);
    circle(plinth,i===0?lacquer:ivory,[x,.096,z],.217,48);
    const dial=group(plinth,x,.103,z);
    dial.rotation.y=.71+i*1.79;
    box(dial,ebony,[0,0,-.168],[.037,.012,.159],.005);
  }
  const meters=[];
  for(let i=0;i<19;i++){
    const z=-.38+i*.129;
    for(let k=0;k<2;k++){
      const x=-4.188+.226*k;
      box(plinth,ebony,[x,-.319,z],[.224,.083,.15],.019);
      const led=box(base,i<13?s.canary:s.lacquer,[x,-.273,z],[.169,.015,.075],.004);
      meters.push(led);
    }
  }
  weld(plinth);
  return meters;
}

// A listening booth. Keep the counter clear around the needle for the low passes.
function listeningRoom(s:Studio,base:T.Group){
  const stage=group(base,0,-1.615,0),room=group(stage);
  const piles=[[-8.17,2.15,-.19,0],[8.89,2.68,.15,1],[-3.2,-8.85,.17,1],[3.13,-8.52,-.26,2],[2.18,8.02,-.17,0],[-5.23,8.36,.36,2]] as const;
  const walnut=paint('#783d2a',.53), charcoal=paint('#23212f',.69);
  const teak=paint('#c87138',.44), rim=paint('#d4ac72',.46,.52);
  const lamp=flat('#ffdd96');
  const stock=['#2c777a','#d66239','#eab443','#f7deaf','#293c65','#8a3851','#74b097'].map(c=>paint(c,.63));
  const spines=stock.map(m=>{const spine=m.clone();spine.color.multiplyScalar(.37);return spine;});
  const table=print(texture(1024,c=>{
    const light=c.createRadialGradient(500,500,100,500,500,640);
    light.addColorStop(0,'#ffc341');light.addColorStop(.51,'#b15c2b');light.addColorStop(1,'#4a2524');
    c.fillStyle=light;c.fillRect(0,0,1000,1000);
    for(let i=0;i<1800;i++){
      c.fillStyle=i%2?'#ffe79717':'#8a3d1912';
      c.fillRect(seed(i)*1100-180,seed(i+321)*1000,50+seed(i+692)*300,.3+seed(i+222));
    }
    // Soft contact shadows extend beyond the studio's small shadow frustum.
    c.translate(500,500);c.scale(1000/36,1000/36);
    const shade=(x:number,z:number,a:number,w:number,d:number)=>{
      c.save();c.translate(x,z);c.rotate(-a);
      c.fillStyle='#2e0e0c0b';
      for(let j=0;j<20;j++){
        const r=.042*j;
        c.beginPath();c.roundRect(-w/2-r*.39,-d/2-r,w+r,d+r*1.49,.2+r);c.fill();
      }
      c.restore();
    };
    shade(.47,0,0,10.67,8.53);
    for(const side of [-1,1])shade(.47+side*7.98,-3.86,-side*.35,3.6,3.12);
    for(const [x,z,a] of piles)shade(x,z,a,4.82,4.82);
  }), '#ffffff',.61);
  mesh(room,new T.PlaneGeometry(36,36).rotateX(-PI/2),table);
  const wall=print(texture(256,c=>{
    const g=c.createLinearGradient(0,0,0,1000);
    g.addColorStop(0,'#142231');g.addColorStop(.55,'#32645b');g.addColorStop(.9,'#e89b46');g.addColorStop(1,'#814227');
    c.fillStyle=g;c.fillRect(0,0,1000,1000);
  }), '#ffffff',.95);
  // Backlit alcoves and irregularly packed spines run around the room.
  for(let k=0;k<4;k++){
    const bay=group(room);bay.rotation.y=k*PI/2;
    mesh(bay,new T.PlaneGeometry(31,10.4),wall,0,5.16,-15);
    // The store marquee comes into view as the camera descends from the skyline.
    box(bay,walnut,[0,10.21,-14.25],[30,.74,1.5],.05,1);
    for(const y of [9.92,10.5])box(bay,rim,[0,y,-13.475],[29.8,.09,.15],.025,1);
    for(let j=-23;j<=23;j++){
      const bulb=dome(bay,j%3?lamp:s.lacquer,[j*.58,10.214,-13.48],.115,10);
      bulb.scale.z=.61;
    }
    for(let i=-16;i<=16;i++){
      box(bay,walnut,[i*.9,4.95,-14.8],[.11,10,.18],0);
    }
    for(const h of [0,4.6]){
      box(bay,walnut,[0,h+4.4,-13.2],[27, .32,3.5],.05,1);
      box(bay,lamp,[0,h+4.2,-11.59],[26.9,.08,.097],0);
      for(let j=-2;j<=2;j++){
        const shelf=group(bay,j*5.3,h,-12.37);
        box(shelf,teak,[2.58,2,0],[.16,4.5,2],0);
        const n=7+Math.floor(seed(k*8+j+h)*6);
        for(let l=0;l<n;l++){
          const id=61*k+17*j+l+101*h;
          const w=4.76/n;
          const cover=spines[Math.floor(seed(id)*spines.length)]!;
          const item=group(shelf,-2.38+w*(l+.5),0,seed(id+56)*.29);
          const height=2.98+seed(id+123)*.56;
          box(item,cover,[0,height*.5,0],[w-.04,height,1.21],0);
          box(item,l%3?rim:charcoal,[0,.31+.24*seed(id+8),.61],[w*.84,.12,.018],0);
        }
      }
    }
  }
  // Bookshelf monitors with a recessed woofer and a brass tweeter.
  const woofers:T.Group[]=[];
  for(const side of [-1,1]){
    const cab=group(room,.47+side*7.98,0,-3.86);
    cab.rotation.y=-side*.35;
    box(cab,walnut,[0,2.92,-.04],[3.6,5.84,3.12],.19,3);
    box(cab,teak,[0,2.91,1.49],[3.46,5.67,.13],.059);
    box(cab,charcoal,[0,2.91,1.55],[3.27,5.46,.13],.059);
    for(const y of [1.98,4.55]){
      const face=group(cab,0,y,1.63);
      face.rotation.x=PI/2;
      if(y>3)face.scale.setScalar(.547);
      cylinder(face,s.ebony,[0,0,0],1.47,.09,56);
      ring(face,rim,[0,.051,0],1.385,.038,54,8);
      ring(face,s.ebony,[0,.067,0],1.16,.103,54,8);
      turn(face,charcoal,0,0,[[.06,.039],[.52,.047],[1.12,.113]],56);
      for(let i=0;i<6;i++){
        const a=TAU*i/6;
        cylinder(face,s.steel,[1.295*cos(a),.058,1.295*sin(a)],.039,.022,8);
      }
      if(y>3)dome(face,rim,[0,.025,0],.48,24);
      else{
        const driver=group(stage);face.updateWorldMatrix(true,false);
        driver.applyMatrix4(stage.matrixWorld.clone().invert().multiply(face.matrixWorld));
        dome(driver,s.ebony,[0,.024,0],.476,28);
        woofers.push(driver);
      }
    }
    box(cab,rim,[0,.376,1.64],[.78,.118,.043],.018);
  }
  // Screen-printed slipcases, each with an LP peeking out toward the room.
  const art=[['#f1b842','#ae492b','#342440'],['#195556','#78b897','#f2c87c'],['#a84449','#dda85b','#3c2745']];
  const jackets=art.map(([bg,a,b],i)=>print(texture(512,c=>{
    paper(c,bg!);
    c.fillStyle=a!;c.beginPath();c.arc(421,359,274,0,TAU);c.fill();
    c.save();c.translate(500,500);c.rotate(i*.52-.38);
    if(i===2){
      c.fillStyle=b!;
      for(let j=0;j<6;j++)c.fillRect(-524,64*j,1140,22+4*j);
    }else for(let j=0;j<6;j++)annulus(c,b!,205+j*48,23,217,415);
    c.restore();
    c.fillStyle=milk;c.fillRect(67,70,99,18);c.fillRect(67,108,185,9);
  }), '#ffffff',.77));
  for(const [x,z,angle,id] of piles){
    const pile=group(room,x,0,z);pile.rotation.y=angle;
    for(let j=0;j<5;j++){
      const book=group(pile,0,.066+j*.141,0);book.rotation.y=(j-4)*.061;
      box(book,stock[(j+id)%stock.length]!,[0,0,0],[4.82,.126,4.82],.042,1);
    }
    const record=group(pile,0,.73,id===0?1.62:-1.55);
    cylinder(record,s.ebony,[0,0,0],2.3,.054,72);
    for(const r of [1.26,1.75,2.21])ring(record,charcoal,[0,.028,0],r,.013,64,5);
    circle(record,stock[id]!,[0,.03,0],.81,38);
    box(pile,stock[id]!,[0,.803,0],[4.82,.083,4.82],.029,1);
    mesh(pile,new T.PlaneGeometry(4.79,4.79).rotateX(-PI/2),jackets[id]!,0,.847,0);
  }
  weld(room);
  room.traverse(o=>{o.castShadow=false;});
  return (pulse:number,rise:number)=>{
    stage.position.y=-1.615-7.5*rise;
    for(const driver of woofers)driver.scale.y=1+.23*pulse;
  };
}

// The same gemstone, camera axis and point of contact connect the two scales.
export const grooveEntry={beat:177.56,scale:.094,eye:[-.49,.527,1.41] as XYZ,at:[0,.451,0] as XYZ};

export function makeDeck(s:Studio,crystal?:T.Group){
  const base=group(s.world);
  base.visible=false;
  const meters=makePlinth(s,base);
  const {hub,arm,tip,stem}=makeCartridge(s,base,!!crystal);
  const platter=group(base);
  const grooves=makeVinyl();
  const reply=makeReply(platter);
  cylinder(platter,s.ebony,[0,-.023,0],3.411,.043,180);
  circle(platter,grooves.m,[0,0,0],3.407,196);
  const mat=print(label());
  mat.onBeforeCompile=shader=>{
    Object.assign(shader.uniforms,{dotPosition:grooves.ball});
    shader.vertexShader='varying vec3 pos;\n'+shader.vertexShader.replace('#include <project_vertex>',`
      #include <project_vertex>
      pos=(modelMatrix*vec4(position,1.)).xyz;`);
    shader.fragmentShader='varying vec3 pos; uniform vec3 dotPosition;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
      float delta=length(pos.xz-dotPosition.xz);
      float contact=exp(-delta*delta*5.2)*exp(-max(0.,dotPosition.y-.356)*4.);
      outgoingLight*=mix(vec3(1.),vec3(.43,.13,.074),contact);
      #include <opaque_fragment>`);
  };
  mat.customProgramCacheKey=()=>'label';
  circle(platter,mat,[0,.009,0],1.19,152);
  ring(platter,s.ebony,[0,.011,0],1.23,.016,128);
  ring(platter,s.chrome,[0,-.003,0],3.404,.01,180);
  const spindle=group(base);
  cylinder(spindle,s.chrome,[0,.035,0],.131,.07);
  dome(spindle,s.chrome,[0,.075,0],.07);
  const dashes=group(platter);
  for(let i=0;i<144;i++){
    const a=i*TAU/144;
    box(dashes,s.ebony,[3.586*sin(a),-.155,3.586*cos(a)],[.071,.069,.02],0).rotation.y=a;
  }
  weld(dashes);
  const dot=dome(base,s.dotPaint,[0,1,0],.355,68);
  const speakers=listeningRoom(s,base);
  const sparkle=glints(base,2);
  const glint=new T.Vector3();
  const waveM=flat(milk); waveM.transparent=true; waveM.depthWrite=false;
  const wave=ring(base,waveM,[0,.028,0],1,.011,132);
  wave.castShadow=false;
  function draw(f:FrameState,shot:string,u:number){
    const b=f.beat, pulse=exp(-frac(b)*6), phase=frac(b), tw=phase*(1-phase)*4;
    const end=shot==='sleep';
    const scratch=f.section==='scratch';
    const freeze=end?smooth(range(b,654,660)):0;
    speakers(pulse*(1-freeze),shot==='cue'?1-smooth(range(b,boothIn,160.65)):0);
    // The platter actually reverses on each "没", then catches up between samples.
    let theta=0,slip=0;
    for(let i=0;i<chops.length;i++){
      const start=chops[i]!,d=Math.min(.398,(chops[i+1]??80)-start);
      const x=range(f.t,start,start+d);
      theta-=.667*sin(TAU*x)*sin(PI*x);
      slip+=smooth(x)*d*.84;
    }
    platter.rotation.y=-b*1.665;
    if(scratch)platter.rotation.y=theta-3.52*(f.local-slip);
    if(end)platter.rotation.y= b<654? (654-b)*1.665+4.995: 4.995*pow(1-range(b,654,660),2);
    reply(end?b:0);
    grooves.shine.value=-.8*cos(.204*b)-.38*sin(platter.rotation.y);
    grooves.dim.value=1-freeze*.53;
    grooves.echo.value=end?range(b,654,658)*5.1:0;
    const a=2.28+sin(b*.858)*.91;
    let pos:XYZ=[2.15*cos(a),.365+tw*(.68+.14*sin(b*.5)),2.15*sin(a)];
    // Track around the front groove, reversing a little on each scratch.
    // Share the timing of the camera dip with the height of the bounce.
    const drop=smooth(range(b,164,169.48));
    const rise=smooth(range(b,170.1,174.63));
    const dip=drop*(1-rise);
    if(scratch){
      pos=[-1.94+.57*sin(b*2.1),.374+tw*.63,1.25*cos(.75*b)+.63];
      if(b>164&&b<174.63){
        const visit=smooth(range(b,164,165.65))*(1-smooth(range(b,172.6,174.63)));
        const sweep=smooth(range(b,165,169.58))*(1-smooth(range(b,170,174.23)));
        const arc=PI-2.125*sweep+theta*.067;
        const radius=1.79+.106*cos((b-165)*PI);
        pos=lerp3(pos,[radius*cos(arc),.374+tw*(.63-.214*dip),radius*sin(arc)],visit);
      }
    }
    let yaw=.04*sin(b*.38);
    if(scratch)yaw=.093*sin(.76*b)+theta*.011;
    let pitch=.002;
    if(end){
      const arc=range(b,652,654);
      const bounce=range(b,654,655);
      const small=range(b,655,655.5);
      const height=3.41*4*arc*(1-arc)+.59*4*bounce*(1-bounce)+.109*4*small*(1-small);
      pos=[-2.49*(1-arc),.366+height,.28*(1-arc)];
      const lifted=smooth(range(b,654,654.64))-smooth(range(b,656.65,657.4));
      yaw=-.106+.72*smooth(range(b,654.51,656.74));
      pitch=.002-.163*lifted-.007*smooth(range(b,656.65,657.3));
    }
    dot.position.set(...pos);
    // Ease into the squash over the last tenth of a beat in close-up.
    const onCue=shot==='cue'?1-smooth(range(abs(b-161),0,.157)):0;
    const contact=mix(mix(pulse,Math.max(pulse,smooth(range(phase,.90,1))),dip),onCue,smooth(range(.38-abs(b-161),0,.22)));
    const squash=(end?exp(-abs(b-654)*9)+.38*exp(-abs(b-655)*12):contact)*.17;
    dot.scale.set(1+squash*.5,1-squash,1+squash*.5);
    dot.position.y-=.31*squash;
    grooves.ball.value.copy(dot.position);
    spindle.scale.y=end?1-smooth(range(b,653.3,653.95)):1;
    spindle.visible=spindle.scale.y>.003;
    hub.rotation.y=yaw; arm.rotation.x=pitch;
    if(crystal)stem.visible=b>=grooveEntry.beat;
    glint.set(-1.43,.035,3.112); arm.localToWorld(glint);
    sparkle(0,glint,b,.43,1-freeze);
    glint.set(3.84,.65,-2.18);sparkle(1,glint,b,.812,1-freeze);
    for(let i=0;i<meters.length;i++){
      meters[i]!.visible=i/2<(3+f.energy*13+(i%2?f.kick:f.high)*8)*(1-freeze);
    }
    const waveP=end?range(b,654,657):phase;
    wave.visible=end?waveP>0&&waveP<1:waveP<.57;
    wave.position.set(end?0:pos[0],.028,end?0:pos[2]);
    wave.scale.setScalar((end?3.391:1.13)*ease(waveP)+.127);
    waveM.opacity=end?(1-waveP)*.78:(1-smooth(range(phase,0,.57)))*.73;
    const top:XYZ=[-2.6,9.67,4.4],pivot:XYZ=[.32,0,.02];
    if(shot==='cue'){
      // One uninterrupted pullback from the first landing to the wide shot.
      const join=smooth(u), lift=u+u*u*(1-u);
      const target=lerp3([-.35,0,.57],pivot,join);
      s.aim(lerp3([-3.62,1.05,3.68],top,lift),target,
        mix(52,47,join),mix(.44,.12,join),mix(1.41,.75,join),
        mix(.064,.09+f.kick*.18,join),lerp3(pos,target,ease(u)));
    }else if(shot==='stylus'&&b>=180){
      const dir=1-u;
      s.aim(lerp3([-.913,1.13,3.4],[3.84,.84,3.03],smooth(dir)),
        [1.95,.25,1.03],35+4*cos(dir*TAU),-.24+.44*dir,2.46,.08);
    }else if(shot==='scratch'||shot==='stylus'){
      // Keep both subjects in shot until the camera dives into the needle.
      const exit=smooth(range(b,173.2,174.63));
      const wide=lerp3([3.57,5.31,2.24],[-2.27,8.224,1.41],smooth(range(b,172,176)));
      const glide=smooth(range(b,166.37,172.8));
      const mid=lerp3([-.49,1.21,4.83],[2.49,1.35,4.41],glide);
      const dolly=lerp3(lerp3(top,mid,drop),[-.77,7.5,2.4],rise);
      const eye=lerp3(dolly,wide,exit);
      const target=lerp3(pivot,[1.53,.407,1.35],dip);
      // Lead the recoil above the next line of type.
      const follow=smooth(range(b,169.81,171.12))*(1-smooth(range(b,172.53,173.98)));
      target[0]-=.45*follow;
      target[1]-=.218*follow;
      target[2]+=.39*follow;
      const fov=mix(47-.7*pulse*exit,39,dip);
      const roll=mix(.12+theta*(.025+.142*smooth(range(b,174.24,174.63))),-.072,dip);
      if(b>174.63&&b<grooveEntry.beat){
        // Swing down beside the cartridge before magnifying the groove. Log
        // distance keeps the rate of enlargement finite right up to the tip.
        const entry=grooveEntry,origin=arm.localToWorld(tip.clone());
        origin.y=0;
        if(crystal){
          crystal.position.copy(origin);crystal.scale.setScalar(entry.scale);
        }
        const crane=smooth(range(b,174.63,176.8));
        const zoom=pow(smooth(range(b,174.74,entry.beat)),1.55);
        const offset=new T.Vector3(...eye).sub(new T.Vector3(...target));
        const close=new T.Vector3(...entry.eye).sub(new T.Vector3(...entry.at));
        const distance=offset.length()*pow(entry.scale*close.length()/offset.length(),zoom);
        const focus=new T.Vector3(...target).lerp(origin.addScaledVector(new T.Vector3(...entry.at),entry.scale),crane);
        focus.y+=.164*sin(PI*crane);
        // Carry the last bounce through the turn, then let it exit cleanly.
        focus.z+=.87*sin(PI*range(b,174.63,176.16))**2;
        const from=offset.normalize().lerp(close.normalize(),smooth(range(b,175.04,177.29))).setLength(distance).add(focus);
        s.aim(from.toArray(),focus.toArray(),mix(fov,49,zoom),mix(roll,-.28,zoom),
          mix(.75,1.11,zoom),mix(.09+f.kick*.18,.36,zoom));
      }else{
        s.aim(eye,target,fov,roll,mix(.75,2.46,dip),mix(.09+f.kick*.18,.08,dip));
      }
    }else if(shot==='label'){
      s.aim([.18,2.78+.24*sin(u*TAU),.94],[0,.05,0],39+12*u,-.11+.07*sin(b*2),1.63,.08);
    }else if(shot==='sleep'){
      const travel=smooth(range(b,652,659.9)), snap=smooth(range(b,659.55,660.2));
      const lift=sin(range(b,652,654)*PI);
      const eye=lerp3([-3.55,6.69,6.41],[0,4.76,.001],travel);
      eye[1]-=snap*.39;eye[0]=(-.61-2.94*(1-travel))*(1-travel);
      s.aim(eye,[-.61*(1-travel),1.397*lift,0],50-travel*12,.17*(1-travel),1.34*(1-travel)+.29,.21*exp(-abs(b-654)*5));
    }else if(shot==='side'){
      s.aim(lerp3([-4.1,.954,3.64],[-3.61,1.844,-3.126],smooth(u)),[-1.84,.25,.58],49,-.134+.39*u,1.44);
    }else{
      // Match the landing on the first snare at beat 192.
      const handoff=smooth(range(b,189.39,191.97));
      // Advance both ends of the view axis towards the ball by the same
      // fraction. Its screen path stays put as it grows to the first drum.
      const approach=1-exp(-.88*smooth(range(b,189.76,192)));
      s.aim(lerp3([-4.17+u*5,9.366,4.751],pos,approach),lerp3([-.934*handoff,0,1.18*handoff],pos,approach),49,-.275+u*.43,1.05,.29*pulse);
    }
  }
  return {base,draw,dot};
}
