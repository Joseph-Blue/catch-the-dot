import * as T from 'three';
import {Studio,group,dome,cylinder,turn,ring,mesh,box,paint,flat,weld,tube,TAU,PI,sin,cos,XYZ} from '../vinyl/studio';
import {TypeCase} from '../keys/type';
import {Finishes,chars,HIT,step} from './shared';

const lamps=['#ff4a82','#44c9ff','#ffb727','#31ffd4'];
const glazes=['#ab104a','#0847ba','#c86406','#07877f'];
const teeth=[6,4,10,5];

// Each escutcheon has a distinct profile. The outer points double as
// jewel seats. Local X runs from the axle to the tip of the blade.
function petal(n:number){
 const s=new T.Shape();
 if(n===0){
  s.moveTo(.422,-.127);
  s.bezierCurveTo(.579,-.318,.768,-.274,.77,0);
  s.bezierCurveTo(.768,.274,.579,.318,.422,.127);
 }else if(n===1){
  s.moveTo(.385,-.319);s.lineTo(.606,-.19);s.lineTo(.785,0);
  s.lineTo(.606,.19);s.lineTo(.385,.319);
 }else if(n===2){
  s.moveTo(.443,-.124);s.lineTo(.662,-.13);s.lineTo(.665,-.067);
  s.lineTo(.763,-.06);s.lineTo(.763,.064);s.lineTo(.658,.075);
  s.lineTo(.655,.125);s.lineTo(.443,.124);
 }else{
  s.moveTo(.41,-.21);
  s.bezierCurveTo(.54,-.08,.746,-.123,.766,.043);
  s.quadraticCurveTo(.788,.192,.65,.314);
  s.quadraticCurveTo(.625,.16,.426,.135);
 }
 s.closePath();
 return new T.ExtrudeGeometry(s,{depth:.058,steps:1,bevelEnabled:true,bevelSegments:2,bevelThickness:.015,bevelSize:.014,curveSegments:10}).rotateX(-PI*.5);
}

function crown(s:Studio,parent:T.Group,index:number,enamel:T.Material,light:T.Material){
 const petals=group(parent);
 const geo=petal(index);
 for(let j=0;j<teeth[index];j++){
  const arm=group(petals);
  arm.rotation.y=j*TAU/teeth[index]+(index===1?.25*PI:0);
  mesh(arm,geo,s.gold);
  const gem=mesh(arm,geo,enamel,.044,.052,0);gem.scale.set(.875,.44,.79);
  if(index===3){
   const feather=box(arm,light,[.677,.082,-.078],[.136,.022,.038],.012);
   feather.rotation.y=1.23;
  }else if(index===2){
   box(arm,light,[.689,.081,0],[.058,.019,.066],.007);
  }else{
   const socket=dome(arm,s.gold,[.677,.081,0],index===1?.063:.059,14);
   socket.scale.y=.45;
   const gem=dome(arm,light,[.678,.094,0],index===1?.045:.04,14);
   gem.scale.y=.56;
   if(index===1){
    for(const sign of [-1,1]){
     const ray=box(arm,s.gold,[.575,.085,sign*.138],[.177,.012,.024],.005);
     ray.rotation.y=sign*.85;
    }
   }
  }
 }
 return weld(petals);
}

// Navy vitreous enamel over a reflective foil. A brass wave travels from
// the impact point through the dial on its last strike and leaves it lit.
function vitreous(parent:T.Group,index:number){
 const lamp=new T.Color(lamps[index]),ink=new T.Color(glazes[index]);
 const u={lamp:{value:lamp},ink:{value:ink},progress:{value:0},charge:{value:0},azimuth:{value:index*.68}};
 const mat=new T.ShaderMaterial({uniforms:u,
  vertexShader:`
    varying vec2 st;
    void main(){st=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}
  `,
  fragmentShader:`
    varying vec2 st;
    uniform vec3 lamp,ink;
    uniform float progress,charge,azimuth;
    void main(){
     float r=length(st);
     float detail=atan(st.y,st.x);
     float refraction=.5+.5*sin(detail*30.+r*4.+azimuth);
     float rim=smoothstep(.36,1.,r);
     float scroll=smoothstep(.38,.97,dot(st,vec2(-.35,.94)));
     float pass=st.x*(lamp.b>.45?-1.:1.)+st.y*.25+1.14-2.28*progress;
     float locked=1.-smoothstep(-.13,.13,pass);
     vec3 ground=vec3(.003,.006,.03)+ink*(.087+.45*rim+.075*charge);
     ground+=lamp*(.065*rim*refraction+.034*scroll);
     vec3 bright=mix(lamp,vec3(1.,.943,.746),.10+.21*scroll);
     bright*=1.-rim*(.1+.18*refraction);
     vec3 c=mix(ground,bright,locked);
     c+=vec3(1.,.633,.295)*exp2(-pass*pass*315.);
     c+=vec3(.54,.86,1.)*.08*scroll*scroll;
     c+=.4*lamp*pow(r,8.);
     // Four-point star facets are cut into the sapphire rim.
     float a=detail-azimuth*.33;
     float diamond=sqrt(abs(sin(a*4.)))+sqrt(abs(r-.865)*4.);
     float star=1.-smoothstep(.53,.69,diamond);
     c=mix(c,vec3(1.,.76,.39),star*(.55+.38*charge));
     gl_FragColor=vec4(c,1.);
     #include <colorspace_fragment>
    }
  `});
 const face=mesh(parent,new T.CircleGeometry(.514,80).rotateX(-PI*.5),mat,0,.124,0);
 face.castShadow=false;
 return u;
}

// A shallow anti-reflective glass crystal; highlights are edge-biased
// so the raised characters remain legible even at the flipper camera.
function crystal(parent:T.Group){
 const mat=new T.ShaderMaterial({
  transparent:true,depthWrite:false,
  uniforms:{},
  vertexShader:`
    varying vec3 normalEye,toEye;
    varying vec2 p;
    void main(){
     vec4 v=modelViewMatrix*vec4(position,1.);
     normalEye=normalMatrix*normal;toEye=-v.xyz;
     p=position.xz;
     gl_Position=projectionMatrix*v;
    }`,
  fragmentShader:`
    varying vec3 normalEye,toEye;
    varying vec2 p;
    void main(){
     vec3 view=normalize(toEye),n=normalize(normalEye);
     float f=pow(1.-max(0.,dot(view,n)),2.);
     vec3 reflected=reflect(-view,n);
     float rim=smoothstep(.67,.97,length(p));
     float light=1.-smoothstep(.12,.19,abs(reflected.y-.48));
     float strip=exp2(-24.*abs(reflected.x+.22));
     float gloss=.008+rim*(.19*light+.28*strip+.11*f)+.022*light;
     gl_FragColor=vec4(.81,.92,1.,gloss);
     #include <colorspace_fragment>
    }`,
 });
 const cap=mesh(parent,new T.SphereGeometry(1,64,12,0,TAU,0,PI*.49),mat,0,.144,0);
 cap.scale.set(.511,.089,.511);cap.castShadow=cap.receiveShadow=false;
}

function press(s:Studio,parent:T.Group,bezel:T.Material,light:T.Material){
 const casing=group(parent),body=group(casing);
 turn(body,s.brass,0,0,[[.33,.018],[.734,.018],[.802,.047],[.802,.079],[.74,.115],[.35,.115]],64);
 cylinder(body,s.ebony,[0,.143,0],.676,.088,56);
 cylinder(body,bezel,[0,.268,0],.591,.273,56);
 ring(body,s.chrome,[0,.204,0],.648,.048,56,9);
 // Rubber collision rail, centred at the passing ball's equator.
 ring(body,s.ebony,[0,.341,0],.639,.081,56,10);
 ring(body,light,[0,.342,0],.705,.018,56,7);
 ring(body,s.gold,[0,.421,0],.626,.037,56,9);
 cylinder(body,s.ebony,[0,.492,0],.377,.233,48);
 cylinder(body,light,[0,.513,0],.4,.168,48);
 for(let j=0;j<12;j++){
  const mount=group(body);mount.rotation.y=TAU*j/12;
  box(mount,j%3===0?s.gold:light,[.729,.107,0],[.041,.026,j%3===0?.185:.103],.01);
  if(j%3===0){
   cylinder(mount,s.chrome,[.549,.483,0],.054,.221,14);
   cylinder(mount,s.gold,[.549,.45,0],.066,.079,14);
  }
 }
 weld(body);
 const bellows=group(casing,0,.42,0);
 // A continuous two-and-a-half-turn helix seated in a chrome collar.
 const coil=Array.from({length:91},(_,i):XYZ=>{
  const t=i/90,a=TAU*2.5*t;
  return [.45*cos(a),.023+.197*t,.45*sin(a)];
 });
 tube(bellows,s.gold,coil,.031,108,8);
 ring(bellows,s.chrome,[0,.213,0],.446,.03,48,7);
 weld(bellows);
 return bellows;
}

function target(s:Studio,parent:T.Group,glow:T.Texture,index:number,letters:TypeCase,times:number[]){
 const enamel=paint(glazes[index],.24,.2);
 const light=flat(lamps[index]);
 const bellows=press(s,parent,enamel,light);
 const head=group(parent,0,.717,0);
 const rotor=crown(s,head,index,enamel,light);
 const lid=group(head);
 cylinder(lid,enamel,[0,-.038,0],.628,.107,52);
 ring(lid,s.chrome,[0,-.079,0],.613,.035,64,8);
 ring(lid,light,[0,-.014,0],.622,.03,64,8);
 cylinder(lid,s.ebony,[0,.047,0],.555,.143,64);
 ring(lid,s.gold,[0,.103,0],.556,.038,72,10);
 ring(lid,light,[0,.135,0],.535,.024,72,9);
 ring(lid,s.gold,[0,.146,0],.508,.011,72,7);
 weld(lid);
 const dial=vitreous(head,index);
 crystal(head);
 // Solid ivory letterforms over a chamfered brass undercut.
 const face=paint('#fff8e0',.33,.07);
 const bevel=paint('#d29843',.24,.48);
 const glyph=new T.Mesh(letters.glyph(chars[index]),[face,bevel]);
 glyph.position.y=.128;glyph.castShadow=true;head.add(glyph);
 glyph.rotation.x=-PI*.5;
 const size=[.718,.723,.726,.723][index];
 glyph.scale.set(size,size,.174);
 // Sweep the ink across the raised type in the same coordinates as the
 // vitreous dial, so it never loses contrast while the postmark appears.
 face.onBeforeCompile=program=>{
  program.uniforms.stamp=dial.progress;
  program.uniforms.dialScale={value:size/.514};
  program.uniforms.direction={value:dial.lamp.value.b>.45?-1:1};
  program.vertexShader='varying vec2 pen;\n'+program.vertexShader.replace('#include <begin_vertex>',
   '#include <begin_vertex>\npen=position.xy;');
  program.fragmentShader='varying vec2 pen;uniform float dialScale,direction,stamp;\n'+program.fragmentShader.replace('#include <opaque_fragment>',
   `float pass=dot(pen,vec2(direction,.25))*dialScale+1.14-2.28*stamp;
    outgoingLight=mix(vec3(.005,.01,.042),outgoingLight,smoothstep(-.03,.064,pass));
    #include <opaque_fragment>`);
 };
 const beam=new T.Mesh(new T.PlaneGeometry(1,1).rotateX(-PI*.5),
  new T.MeshBasicMaterial({map:glow,color:lamps[index],transparent:true,blending:T.AdditiveBlending,depthWrite:false}));
 beam.position.y=.026;
 parent.add(beam);
 const tint=new T.Color(lamps[index]),lightTip=new T.Color('#fff5cf');
 const ivory=new T.Color('#fff8e0');
 const sign=index%2?-1:1;
 return (b:number)=>{
  const final=HIT[0][index];
  let close=0,open=0,dip=0,pulse=0,clicks=0;
  for(const onset of times){
   const d=b-onset;
   close+=step(d,-.12,.045)-step(d,.047,.27);
   open+=step(d,.02,.29)-step(d,.42,.96);
   dip+=d>0?Math.exp(-d*4.83)*sin(d*15.7):0;
   pulse+=step(d,-.091,.018)-step(d,.045,.69);
   clicks+=step(d,-.06,.53);
  }
  const before=step(b,final-.81,final-.21)*(1-step(b,final,final+.18));
  const lock=step(b,final+.026,final+.427);
  const lightup=step(b,final+.14,final+.33);
  const latch=step(b,HIT[0][3]+.06,HIT[0][3]+.37);
  const h=.711-.148*close+.053*open+.023*dip+.023*lock;
  head.position.y=h;
  bellows.scale.y=(h-.45)/.255;
  rotor.rotation.y=sign*((b-280)*.111+.44*dip+clicks*TAU*(1+index*.09)/teeth[index]);
  const r=.852+.079*open+.081*lock+.024*before-.084*close;
  rotor.scale.set(r,1,r);
  rotor.position.y=.011*open+.008*lock;
  light.color.copy(tint).lerp(lightTip,.17*before+.51*pulse+.27*latch).multiplyScalar(.68+.55*pulse+.33*lock+.27*before);
  face.emissive.copy(ivory).multiplyScalar(.246+.37*before+.29*pulse);
  glyph.scale.z=.174-.114*lightup;
  bevel.color.set('#ce9041').lerp(tint,.66*lightup);
  dial.charge.value=pulse+.72*before;
  dial.progress.value=lock;
  dial.azimuth.value=rotor.rotation.y*3;
  beam.material.opacity=.18+before*.37+pulse*.72+.09*lock;
  beam.scale.setScalar(2.65+pulse*1.69);
 };
}

export function makeTargets(s:Studio,base:T.Group,_m:Finishes,glow:T.Texture,caps:[number,number][],times:number[][]){
 const letters=new TypeCase();
 const actuators=caps.map(([x,z],index)=>target(s,group(base,x,0,z),glow,index,letters,times[index]));
 return (b:number)=>{for(const actuate of actuators)actuate(b)};
}
