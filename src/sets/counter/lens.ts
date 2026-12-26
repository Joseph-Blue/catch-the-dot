import * as T from 'three';
import {
  Studio, PI, TAU, sin, cos, group, mesh, turn, ring, box, weld, texture, print,
  ink, yellow, milk, annulus, frac, type XY,
} from '../vinyl/studio';

/** A free-floating, clockwork loupe. Its clear bore is kept free of depth writes
 * so the camera can pass through the glass and the sphere keeps its highlights. */
export const createLens = (s: Studio, parent: T.Group) => {
  const root = group(parent);
  const body = group(root);
  const focus = group(root);
  const bezel = (part:T.Group, mat:T.Material, profile:XY[]) => {
    turn(part,mat,0,0,profile,112).rotation.x=PI/2;
  };
  const trim = (part:T.Group, mat:T.Material, r:number, z:number, w:number) => {
    ring(part,mat,[0,0,z],r,w,112,8).rotation.x=PI/2;
  };

  // Deep rear lip, bright inner bevel, stepped black focusing collar.
  bezel(body,s.gold,[
    [1.02,-.115],[1.215,-.115],[1.244,-.09],[1.244,-.045],
    [1.217,-.03],[1.045,-.03],[1.045,.095],[1.021,.111],
    [.998,.079],[.998,-.084],[1.02,-.115],
  ]);
  trim(body,s.chrome,1.212,-.112,.013);
  trim(body,s.ebony,1.045,-.116,.012);
  bezel(focus,s.ebony,[
    [1.055,-.034],[1.212,-.034],[1.224,-.02],[1.224,.067],
    [1.21,.096],[1.057,.096],[1.055,-.034],
  ]);
  for (let i=0;i<72;i++) {
    const a=TAU*i/72;
    box(focus,i%6===0?s.canary:s.gold,[1.23*sin(a),1.23*cos(a),.018],
      [.046,.04,.082],.006,1).rotation.z=-a;
  }
  trim(focus,s.chrome,1.21,.087,.027);
  trim(focus,s.gold,1.057,.096,.022);
  const scale=texture(1536,c=>{
    c.fillStyle=ink; c.fillRect(0,0,1000,1000);
    annulus(c,'#92784f',489,2);
    c.translate(500,500);
    for(let i=0;i<120;i++){
      const major=i%10===0;
      c.fillStyle=major?yellow:milk;
      const w=major?5:2.5;
      c.fillRect(-w/2,-490,w,major?22:i%5===0?26:13);
      if(major) {
        c.font='900 19px sans-serif'; c.textAlign='center';
        c.fillText(i===0?'∞':String(i/5),0,-446);
      }
      c.rotate(TAU/120);
    }
  });
  mesh(focus,new T.RingGeometry(1.067,1.2,128),print(scale),0,0,.098);
  // Index tab anchored to the case while the dial turns below it.
  box(body,s.gold,[0,1.202,.107],[.193,.113,.062],.02);
  mesh(body,new T.ConeGeometry(.062,.111,3),s.lacquer,0,1.16,.124).rotation.z=PI;

  // Brass ferrules and a yellow enamel grip with black and silver inlays.
  turn(body,s.gold,0,0,[
    [0,-1.819],[.193,-1.819],[.225,-1.791],[.225,-1.68],
    [.195,-1.66],[.144,-1.587],[.112,-1.49],[.113,-1.427],
    [.139,-1.36],[.209,-1.29],[.208,-1.249],[.158,-1.22],[0,-1.22],
  ],48);
  ring(body,s.ebony,[0,-1.48,0],.114,.019,48);
  ring(body,s.chrome,[0,-1.70,0],.224,.015,48);
  turn(body,s.canary,0,0,[
    [0,-3.405],[.21,-3.405],[.243,-3.37],[.242,-3.22],
    [.205,-2.75],[.202,-2.46],[.221,-2.05],[.23,-1.825],
    [.212,-1.787],[0,-1.787],
  ],48);
  turn(body,s.ebony,0,0,[
    [0,-3.565],[.122,-3.554],[.194,-3.516],[.23,-3.46],
    [.246,-3.402],[.246,-3.32],[.237,-3.30],[0,-3.30],
  ],48);
  for(const y of [-1.857,-1.916,-1.975,-3.192,-3.25]){
    ring(body,s.ebony,[0,y,0],y<-3?.242:.228,.013,48);
  }
  ring(body,s.gold,[0,-3.324,0],.245,.016,48);
  ring(body,s.chrome,[0,-3.413,0],.24,.009,48);
  box(body,s.ebony,[0,-2.57,.207],[.115,.795,.032],.016);
  box(body,s.gold,[0,-2.57,.225],[.032,.66,.016],.008);
  weld(body);
  weld(focus);

  // Painted edge reflections only. The clear centre lets the red dot read even
  // if the shot passes through several loupes in rapid succession.
  const glass=texture(768,c=>{
    const g=c.createRadialGradient(500,500,40,500,500,500);
    g.addColorStop(0,'rgba(130,206,255,0)');
    g.addColorStop(.68,'rgba(130,206,255,.03)');
    g.addColorStop(.92,'rgba(154,224,255,.18)');
    g.addColorStop(1,'rgba(199,250,255,.62)');
    c.fillStyle=g;
    c.fillRect(0,0,1000,1000);
    c.lineCap='round';
    for(const [r,w,a,b,alpha] of [
      [447,29,1.11,1.32,.82],[447,18,1.37,1.4,.88],
      [470,8,.06,.31,.7],[421,7,1.165,1.275,.68],
      [467,3,1.29,1.61,.75],
    ]){
      c.strokeStyle='rgba(255,255,245,'+alpha+')';
      c.lineWidth=w;
      c.beginPath(); c.arc(500,500,r,a*PI,b*PI); c.stroke();
    }
  });
  const reflection=new T.MeshBasicMaterial({
    map:glass,transparent:true,side:T.DoubleSide,depthWrite:false,forceSinglePass:true,
  });
  const pane=mesh(root,new T.CircleGeometry(1.003,112),reflection);
  pane.castShadow=pane.receiveShadow=false;
  return {root,update:(beat:number)=>{
    const k=beat-341;
    const u=frac(k);
    const step=1-Math.exp(-8*u)*cos(8*u);
    focus.rotation.z=-PI/6*(Math.floor(k)+step)-k*.16;
    pane.rotation.z=.12*sin(2.2*k);
    // Fade the reflections of all nine loupes as focus enters the chamber.
    reflection.opacity=1-T.MathUtils.smoothstep(beat,349,350.38);
  }};
};
