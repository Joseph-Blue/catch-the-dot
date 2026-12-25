import * as T from 'three';
import {smooth,lerp} from '../../time';
import {
  type Studio, type XY, group, mesh, turn, ring, cylinder, dome, tube, weld, paint, flat,
  TAU, PI, sin, cos, frac, sat, seed,
} from '../vinyl/studio';

// The nose socket is open. The punctuation mark is the last piece of the
// assembly and lives on the caller's rig, so it can detach again in flight.
function socket(s: Studio, hull: T.Group) {
  const {chrome, ebony, gold, canary, lacquer, ultramarine} = s;
  turn(hull, ultramarine, 0, 0, [
    [.966,1.38],[.953,1.48],[.867,1.818],[.802,2.015],[.75,2.117],[.711,2.14]
  ]);
  ring(hull, chrome, [0,1.445,0], .958,.026);
  ring(hull, canary, [0,1.563,0], .935,.022);
  turn(hull, lacquer, 0, 0, [[.837,1.939],[.78,2.095],[.772,2.183],[.669,2.196]]);
  ring(hull, chrome, [0,1.943,0], .839,.026);
  ring(hull, gold, [0,2.223,0], .734,.097,96,20);
  ring(hull, ebony, [0,2.154,0], .63,.024);
  turn(hull, gold, 0, 0, [[.664,2.24],[.604,2.125],[.594,2.038],[.567,1.99],[.52,1.968]]);
  turn(hull, ebony, 0, 0, [[.531,1.97],[.46,1.87],[0,1.862]]);
  for(let i=0;i<20;i++) {
    const a=TAU*i/20;
    dome(hull, chrome, [.889*sin(a),1.718,.889*cos(a)],.036,10);
  }
}

function windowFrame(s: Studio, parent: T.Group, angle:number, emblem:boolean) {
  const {chrome, gold, ivory, ebony, canary} = s;
  const socket=group(parent);
  socket.rotation.y=angle;
  const pod=group(socket,0,.518,1.041);
  pod.rotation.x=PI/2;
  const azure=emblem?.5:.415;
  pod.scale.setScalar(azure/.5);
  turn(pod, ebony, 0, 0, [[.55,-.201],[.548,-.009],[.52,.057],[.41,.072]]);
  turn(pod, gold, 0, 0, [[.526,-.08],[.528,.014],[.516,.066],[.488,.092],[.414,.092],[.389,.076],[.38,.04]]);
  ring(pod, chrome,[0,.026,0],.523,.019,60,8);
  ring(pod, ebony,[0,.086,0],.388,.02,64,8);
  const glass=paint(emblem?'#1430dd':'#00afdf',.14,.195);
  const lens=dome(pod,glass,[0,.042,0],.382,44);
  lens.scale.y=.241;
  for(let j=0;j<10;j++) {
    const a=j*TAU/10;
    dome(pod,chrome,[.457*cos(a),.093,.457*sin(a)],.026,10);
  }
  if(emblem){
    // Three enamel facets of a folded paper plane. The seams stay navy.
    const stamp=group(pod,0,.148,0);
    stamp.rotation.x=-PI/2;
    stamp.rotation.z=.128;
    function facet(points:XY[],mat:T.Material) {
      const stencil=new T.Shape(points.map(([x,y])=>new T.Vector2(x,y)));
      mesh(stamp,new T.ExtrudeGeometry(stencil,{
        depth:.011,bevelThickness:.004,bevelSize:.002,bevelSegments:1
      }),mat);
    }
    facet([[-.303,.019],[.22,.224],[-.114,-.055]],ivory);
    facet([[-.074,-.066],[.231,.21],[.088,-.245]],ivory);
    facet([[-.107,-.088],[-.05,-.132],[-.087,-.197]],canary);
  }else{
    // Twin little reflections are built into the toy's side windows.
    const gleam=dome(pod,s.bright,[-.113,.122,-.185],.094,14);
    gleam.scale.set(1,.19,.36);gleam.rotation.y=-.51;
    dome(pod,s.bright,[.021,.116,-.237],.028,10);
  }
}

function fins(s: Studio, hull:T.Group) {
  const shape=new T.Shape();
  shape.moveTo(.767,-.437);
  shape.bezierCurveTo(1.524,-.719,1.87,-1.561,1.798,-2.325);
  shape.quadraticCurveTo(1.79,-2.405,1.685,-2.374);
  shape.bezierCurveTo(1.47,-1.934,1.25,-1.597,.608,-1.544);
  shape.closePath();
  const foil=new T.ExtrudeGeometry(shape,{
    depth:.128,bevelSize:.062,bevelThickness:.059,bevelSegments:4,curveSegments:22
  }).translate(0,0,-.064);
  for(let i=0;i<4;i++){
    const fin=group(hull);
    fin.rotation.y=i*PI/2;
    mesh(fin,foil,s.lacquer);
    for(const side of [-1,1]){
      const z=.121*side;
      tube(fin,s.ivory,[[1.041,-.814,z],[1.271,-1.012,z],[1.484,-1.321,z],[1.616,-1.688,z]],.037,18,8);
      tube(fin,s.gold,[[1.004,-.962,z],[1.197,-1.115,z],[1.347,-1.317,z]],.022,12,8);
    }
    // Rounded spun-metal wing tips double as landing feet.
    turn(fin,s.chrome,1.732,0,[[.041,-2.54],[.117,-2.486],[.141,-2.38],[.123,-2.194],[.089,-2.105],[0,-2.063]],28);
    ring(fin,s.gold,[1.732,-2.413,0],.138,.023,28,7);
  }
}

function turbine(s:Studio,hull:T.Group) {
  const {gold, ebony, chrome, ultramarine, steel, ivory}=s;
  turn(hull,ultramarine,0,0,[[.644,-1.724],[.731,-1.506],[.841,-1.231],[.954,-.831],[.998,-.623]]);
  ring(hull,chrome,[0,-1.514,0],.733,.036);
  turn(hull,ebony,0,0,[[.454,-2.147],[.575,-1.897],[.714,-1.628],[.685,-1.546]]);
  for(let i=0;i<4;i++)ring(hull,i===0?gold:steel,[0,-1.652-i*.097,0],.686-i*.05,.046,60,8);
  turn(hull,chrome,0,0,[[.581,-2.549],[.734,-2.535],[.745,-2.458],[.669,-2.366],[.528,-2.256],[.463,-2.158],[.454,-2.091],[.468,-1.971]]);
  turn(hull,ebony,0,0,[[.2,-2.132],[.598,-2.525],[.659,-2.55]]);
  cylinder(hull,ebony,[0,-2.18,0],.281,.11);
  ring(hull,gold,[0,-2.522,0],.694,.069);
  ring(hull,gold,[0,-2.089,0],.461,.023);
  for(let i=0;i<4;i++) {
    const plate=group(hull);
    plate.rotation.y=(i+.5)*PI/2;
    for(let j=0;j<3;j++){
      const y=-.926-.123*j;
      const r=.929-.035*j;
      const slit=dome(plate,ivory,[0,y,r],.046,16);
      slit.scale.set(3.71,.7,.59);
    }
  }
}

// A lacquered drop of fire with a hot core. The profile is radial so the
// silhouette works when the camera swings around or under the engine.
function exhaust(root:T.Group){
  const plume=group(root,0,-2.488,0);
  const pressure={value:0},flow={value:0};
  const jet=new T.ShaderMaterial({
    uniforms:{pressure,flow},
    vertexShader:`
      uniform float pressure,flow;
      varying vec3 vNormal, vEye;
      varying float t,az;
      void main(){
        t=-position.y/3.55;
        az=uv.x*6.2831853;
        vNormal=normalMatrix*normal;
        vec3 p=position;
        if(pressure>0.){
          float neck=smoothstep(.0,.36,t);
          float cone=(.103+.042*sin(17.*t+.5))*neck;
          p.xz*=1.+pressure*(cone+.026*cos(3.*az-13.*t+flow));
          p.xz+=pressure*t*t*vec2(.074*sin(flow-6.*t),.06*cos(flow-6.*t));
        }
        vec4 eye=modelViewMatrix*vec4(p,1.);
        vEye=-eye.xyz;
        gl_Position=projectionMatrix*eye;
      }`,
    fragmentShader:`
      uniform float pressure,flow;
      varying vec3 vNormal,vEye;
      varying float t,az;
      void main(){
        float a=max(0.,dot(normalize(vNormal),normalize(vEye)));
        float heat=clamp(a-.52*t-.18*t*t,0.,1.);
        vec3 col=mix(vec3(1.,.047,.008),vec3(1.,.60,.002),smoothstep(.1,.31,heat));
        col=mix(col,vec3(1.,.98,.68),smoothstep(.57,.70,heat));
        if(pressure>0.){
          // Three bright, tapering compression cells in the jet. The pressure
          // nodes hold their shape while the surface streams past them.
          float r=sqrt(max(0.,1.-a*a));
          float streak=cos(12.*az-5.*t+1.9*sin(17.*t-flow+3.*az));
          float wave=cos(27.*t-1.5*flow+az);
          float cell=1.-abs(fract(2.94*t+.04*sin(flow))-.5)*2.;
          float core=(1.-.58*t)*(.31+.54*cell)+.036*wave+.034*streak;
          vec3 hot=mix(vec3(1.,.028,.004),vec3(1.,.47,.001),
            1.-smoothstep(.7,.97,r+.15*t+.043*streak));
          hot=mix(hot,vec3(1.,.90,.19),1.-smoothstep(core,core+.17,r));
          hot=mix(hot,vec3(1.,.995,.81),1.-smoothstep(core-.08,core+.03,r));
          hot=mix(hot,vec3(.46,.89,1.),(1.-smoothstep(.015,.18,t))*(1.-smoothstep(.34,.95,r)));
          col=mix(col,hot,pressure*(1.-smoothstep(.74,1.,t)));
        }
        gl_FragColor=vec4(col,1.);
        #include <colorspace_fragment>
      }`
  });
  const flare=turn(plume,jet,0,0,[
    [0,-3.55],[.132,-2.866],[.254,-2.447],[.393,-1.898],[.41,-1.584],
    [.5,-1.107],[.533,-.924],[.547,-.614],[.51,-.348],[.459,0],[.365,.157]
  ],56);
  flare.castShadow=false;flare.receiveShadow=false;
  const motes=group(plume);
  const ember=flat('#ffbc21'), white=flat('#fff673'), orange=flat('#ff521a');
  for(let i=0;i<19;i++){
    const a=TAU*seed(i+8),r=.443+.29*seed(i+63);
    const o=dome(motes,[ember,white,orange][i%3],[r*cos(a),-1.016-2.24*seed(i),r*sin(a)],.018+.026*seed(i+67),8);
    o.scale.y=2+seed(i+77)*7;
  }
  weld(motes);
  for(const child of motes.children)child.castShadow=false;
  // Local bounce on the bell, wing tips and the inside of the launch pad.
  const lamp=new T.PointLight(0xff8c24,0,3.65);
  lamp.position.set(0,-2.79,0);root.add(lamp);
  const lipMat=flat('#ffdf55');
  lipMat.transparent=true;lipMat.depthWrite=false;
  const lip=ring(root,lipMat,[0,-2.571,0],.696,.045,72,14);
  lip.castShadow=false;lip.receiveShadow=false;
  // Short annular pressure fronts are shed at the nozzle lip. Anchor them
  // to the engine axis, so their ellipses foreshorten as the rocket banks.
  const fronts=[366.34,367.03].map(start=>{
    const mat=flat('#ffefaf');mat.transparent=true;mat.depthWrite=false;
    const wave=ring(root,mat,[0,0,0],1,.037,80,10);
    wave.castShadow=false;wave.receiveShadow=false;
    return (b:number)=>{
      const u=sat((b-start)/.86);
      wave.visible=u>0&&u<1;
      if(!wave.visible)return;
      const r=.622+.83*(1-(1-u)**2);
      wave.position.y=-2.60-.82*u-1.91*u*u;
      wave.scale.set(r,.76+.41*u,r);
      mat.opacity=.91*smooth(0,.19,u)*(1-smooth(.25,1,u));
    };
  });
  plume.visible=false;
  return (b:number,power:number)=>{
    const p=sat(power);
    const launch=smooth(364,364.75,b)*(1-smooth(368.20,370,b));
    const pulse=launch*(.21+.45*smooth(364.86,365.31,b)+.34*smooth(365.63,365.99,b));
    const phase=(b-364)*9.35;
    pressure.value=pulse;
    flow.value=phase;
    lamp.visible=lip.visible=pulse>0;
    lamp.intensity=pulse*(5.67+.44*sin(phase)+1.69*(1-smooth(366.09,366.63,b)));
    lipMat.opacity=pulse*(.92+.08*sin(phase));
    for(const front of fronts)front(b);
    plume.visible=p>.002;
    if(!plume.visible)return;
    const width=lerp((.63+.37*p)*(.948+.046*cos(b*47)),1.14+.038*cos(phase),pulse);
    const length=lerp(.954+.081*sin(b*19)+.091*sin(b*37)+.07*(1-frac(b)),
      1.33+.17*(1-smooth(366.6,367.4,b))+.041*sin(phase*1.24),pulse);
    plume.scale.set(width,p*length,width);
    // Let the streaks follow the pressure wave without repeating the
    // short cruise loop several times during this close launch view.
    motes.rotation.y=b*8;
    motes.position.y=.15-.48*lerp(frac(b*4),.5-.47*cos(phase),pulse);
    motes.scale.setScalar(.93+lerp(.098*cos(b*26),.039*sin(phase),pulse));
  };
}

export function makeRocket(s: Studio) {
  const root=group(s.world);
  const hull=group(root);
  const {ivory,lacquer,chrome,ultramarine,gold}=s;
  turn(hull,ivory,0,0,[
    [.991,-.657],[1.032,-.447],[1.061,-.225],[1.082,.021],[1.087,.254],[1.081,.49],
    [1.067,.714],[1.042,.939],[1.007,1.186],[.965,1.418],[.941,1.467]
  ],96);
  turn(hull,lacquer,0,0,[[1.012,-.613],[1.044,-.45],[1.047,-.397]]);
  ring(hull,chrome,[0,-.619,0],1.003,.032);
  ring(hull,gold,[0,-.395,0],1.043,.018);
  ring(hull,ultramarine,[0,-.272,0],1.051,.036);
  ring(hull,lacquer,[0,1.289,0],.99,.042);
  ring(hull,gold,[0,1.365,0],.978,.012);
  for(let k=0;k<4;k++)windowFrame(s,hull,k*PI/2,k%2===0);
  socket(s,hull);
  fins(s,hull);
  turbine(s,hull);
  weld(hull);
  return {root,fire:exhaust(root)};
}
