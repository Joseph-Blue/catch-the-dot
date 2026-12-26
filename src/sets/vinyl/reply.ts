import * as T from 'three';
import {font, type Ctx} from '../../art/draw';
import {circle, ink, milk, paper, print, range, red, smooth, TAU, texture} from './studio';

// One last token follows the imprint. The cursor pulses without disappearing.
const signoff='<|endoftext|>|';
export function endToken(c:Ctx,beat:number){
  const alpha=smooth(range(beat,658,658.29));
  const cursor=signoff.slice(-1);
  c.save();
  c.font=font(34,'mono');
  c.textAlign='right';
  c.textBaseline='alphabetic';
  c.shadowColor='#08061b';
  c.shadowBlur=5*c.getTransform().a;
  c.fillStyle=milk;
  c.globalAlpha=.93*alpha;
  c.fillText(signoff.slice(0,-1),1836-c.measureText(cursor).width,1006);
  c.fillStyle='#ff6340';
  c.globalAlpha=alpha*(.8+.2*Math.cos(Math.PI*(beat-658.3)));
  c.fillText(cursor,1836,1006);
  c.restore();
}

// The last bounce irons out the original impression. Only the paper inside
// the red timing ring slips on the spindle. The outer grooves coast normally.
function pressing(platter:T.Group){
  const wash={value:0},imprint={value:0};
  const stock=texture(1536,c=>{
    paper(c,milk);
    c.fillStyle=ink;
    c.textAlign='center';c.textBaseline='alphabetic';
    c.font=font(184,'Page');
    c.fillText('我',356,893);
    c.fillText('在',574,893);
    c.beginPath();c.arc(721,871,19,0,TAU);
    c.strokeStyle=red;c.lineWidth=12;c.stroke();
  });
  const mat=print(stock);
  mat.transparent=true;
  mat.depthWrite=false;
  mat.onBeforeCompile=shader=>{
    Object.assign(shader.uniforms,{wash,imprint,cream:{value:new T.Color(milk)}});
    shader.fragmentShader='uniform float wash,imprint; uniform vec3 cream;\n'+shader.fragmentShader.replace('#include <map_fragment>',`
      #include <map_fragment>
      float d=length(vMapUv-.5);
      float ripple=d-wash;
      float reflection=exp(-abs(ripple+.013)*60.);
      float echo=.18*exp(-abs(ripple+.045)*82.)+.09*exp(-abs(ripple+.118)*90.);
      float front=1.-smoothstep(-.030,.030,ripple);
      float stamp=smoothstep(-.14,.08,imprint-vMapUv.x);
      diffuseColor.rgb=mix(cream,diffuseColor.rgb,stamp);
      diffuseColor.rgb+=reflection*vec3(.44,.19,.045)-echo*vec3(.1,.95,.67);
      diffuseColor.a*=front;
    `).replace('#include <opaque_fragment>',`
      outgoingLight*=mix(vec3(1.),vec3(.43,.13,.074),exp(-d*d*19.14));
      #include <opaque_fragment>
    `);
  };
  mat.customProgramCacheKey=()=>'reply';
  const sheet=circle(platter,mat,[0,.0105,0],.959,152);
  sheet.castShadow=false;
  return {sheet,wash,imprint};
}

export function makeReply(platter:T.Group){
  // The earlier scratch shots and the music-box handoff use this same deck.
  // Defer allocating the second label until it actually enters the frame.
  let reply:ReturnType<typeof pressing>|undefined;
  return (beat:number)=>{
    const t=range(beat,655.65,657.54);
    if(!t){
      if(reply)reply.sheet.visible=false;
      return;
    }
    const {sheet,wash,imprint}=reply??=pressing(platter);
    sheet.visible=true;
    wash.value=.135+.595*t;
    imprint.value=range(beat,656.67,657.56);
    sheet.rotation.y=-.79*platter.rotation.y;
  };
}
