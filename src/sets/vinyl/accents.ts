import * as T from 'three';
import {TAU,sin,cos,seed,sat,frac,texture} from './studio';

// A flat printed sunburst beyond the miniature set. The angle and the pitch
// of the halftone screen are fixed in output space, independent of resolution.
export function backdrop(parent:T.Group){
  const uniforms={
    primary:{value:new T.Color()},secondary:{value:new T.Color()},
    reveal:{value:0},phase:{value:0},strength:{value:0},halftone:{value:0},
    origin:{value:new T.Vector2(0,0)},ratio:{value:16/9},
  };
  const background=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
    uniforms,depthWrite:false,depthTest:false,
    vertexShader:`
      varying vec2 coord;
      void main(){
        coord=position.xy;
        gl_Position=vec4(position.xy,1.,1.);
      }`,
    fragmentShader:`
      varying vec2 coord;
      uniform float phase,ratio,strength,halftone,reveal;
      uniform vec2 origin;
      uniform vec3 primary,secondary;
      void main(){
        vec2 p=(coord-origin)*vec2(ratio,1.);
        float radius=length(p);
        float angle=atan(p.y,p.x);
        float d=sin(angle*21.+phase);
        float aa=max(fwidth(d),.001);
        float rays=smoothstep(-aa,aa,d)*smoothstep(.20,1.,radius);
        vec2 grid=mat2(.866,.5,-.5,.866)*(coord*vec2(ratio,1.))*46.;
        float dist=length(fract(grid)-.5);
        float threshold=smoothstep(.4,2.13,radius)*.391;
        float dots=1.-smoothstep(threshold-.052,threshold+.052,dist);
        vec3 c=mix(primary,secondary,.07*radius+rays*strength+dots*halftone);
        c*=1.17-.142*radius;
        if(reveal>0.){
          float edge=length(p-vec2(0.,.13))-2.18*reveal;
          if(edge<0.) discard;
          float rim=1.-smoothstep(.018,.024,edge);
          vec3 gold=mix(vec3(.88,.33,.02),vec3(1.,.94,.67),.5+.5*sin(edge*340.+angle*3.));
          c=mix(c,gold,rim);
        }
        gl_FragColor=vec4(c,1.);
        #include <colorspace_fragment>
      }`,
  }));
  background.frustumCulled=false;
  background.renderOrder=-1000;
  parent.add(background);
  return (color:string,shade:string,time:number,strength=.23,halftone=.16,x=0,y=0,reveal=0)=>{
    uniforms.primary.value.set(color);
    uniforms.secondary.value.set(shade);
    uniforms.reveal.value=reveal; uniforms.phase.value=time; uniforms.strength.value=strength;
    uniforms.halftone.value=halftone; uniforms.origin.value.set(x,y);
  };
}

export function glints(parent:T.Group,count:number){
  const map=texture(192,c=>{
    const flare=c.createRadialGradient(500,500,0,500,500,463);
    flare.addColorStop(0,'rgba(255,245,199,.92)');
    flare.addColorStop(.3,'rgba(255,225,165,.29)');
    flare.addColorStop(1,'rgba(255,194,70,0)');
    c.fillStyle=flare; c.fillRect(0,0,1000,1000);
    c.translate(500,500);
    for(let i=0;i<4;i++){
      c.beginPath(); c.moveTo(0,-491);
      c.quadraticCurveTo(26,-37,117,-26); c.lineTo(117,0); c.lineTo(0,0); c.lineTo(-117,0);
      c.quadraticCurveTo(-24,-33,0,-491); c.closePath();
      c.fillStyle='#fffbe8';c.fill();c.rotate(TAU*.25);
    }
  });
  const stars=Array.from({length:count},()=>{
    const sprite=new T.Sprite(new T.SpriteMaterial({map,depthWrite:false,blending:T.AdditiveBlending}));
    parent.add(sprite);
    return sprite;
  });
  return (i:number,p:T.Vector3,b:number,scale:number,signal=1)=>{
    const t=frac(b*.64+seed(i+9));
    const life=sat(1-Math.abs(t-.5)*6.2);
    const obj=stars[i]!;
    obj.visible=life>.018&&signal>0;
    obj.position.copy(p);
    obj.scale.setScalar(scale*life*signal);
    obj.material.opacity=sin(life*1.57);
    obj.material.rotation=.46*cos(3*t+i);
  };
}
