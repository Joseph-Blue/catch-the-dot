import * as T from 'three';
import { Studio, group, mesh, box, paint, flat, dome, weld, tube, PI, TAU, type XYZ, type XY } from '../vinyl/studio';
import { createBreakout,landingView } from '../breakout';
import { envelope,deliver } from './delivery';
import { makeDrums } from '../vinyl/drums';
import { TypeCase } from '../keys/type';
import { smooth, lerp, arc, ramp, pop, hash } from '../../time';
import type { FrameState, SetInstance } from '../../types';

// A hand-cranked paper theatre. One opening, one closing, no changes of lens.
export function createTheatre(renderer:T.WebGLRenderer):SetInstance {
  const s=new Studio(renderer), base=group(s.world);
  s.key.position.set(-4,6,10);
  const blueBlack=new T.Color('#111947');
  s.world.background=blueBlack;
  const apron=group(s.world),drapes=group(apron),rear=new T.WebGLRenderTarget(1,1);
  const plate=new T.WebGLRenderTarget(1,1,{samples:4});
  const landing=landingView(.48);
  const bounceLight=new T.PointLight('#ff2910',.884,2.76);
  s.world.add(bounceLight);
  let field:SetInstance|undefined;
  let drums:ReturnType<typeof makeDrums>|undefined;
  const carry=new T.Vector3(),squash=new T.Vector3(),straight=new T.Quaternion();
  const blue=paint('#153fea',.49), night=paint('#081347',.68), sky=paint('#49bcfc',.48),
    jade=paint('#30dccc',.47), satin=paint('#ed2118',.51), crimson=paint('#ba0610',.5),
    ochre=paint('#e9901d',.36), butter=paint('#ffdd66',.42), white=paint('#fff6df',.47),
    lamp=flat('#fff5b4'), ice=flat('#78ebff');
  const poses:((b:number)=>void)[]=[];
  function cut(g:T.Object3D,m:T.Material,outline:T.Shape|XY[],z:number,depth=.06){
    const path=outline instanceof T.Shape?outline:new T.Shape(outline.map(([x,y])=>new T.Vector2(x,y)));
    return mesh(g,new T.ExtrudeGeometry(path,{depth,bevelEnabled:true,bevelSegments:1,curveSegments:10,bevelSize:.012,bevelThickness:.012}),m,0,0,z);
  }
  function star(g:T.Object3D,m:T.Material,x:number,y:number,z:number,r:number,n=4){
    const body=cut(g,m,Array.from({length:n*2},(_,i)=>{
      const a=i*PI/n,d=i%2?r*(n===4?.28:.47):r;
      return [d*Math.sin(a),d*Math.cos(a)] as XY;
    }),z);
    body.position.set(x,y,z);
    return body;
  }
  // Depth behind the fly bars: star cloth, slivers of light and suspended stars.
  const backdrop=group(base);
  box(backdrop,night,[0,0,-3.8],[34,23,.15],0);
  for(let i=0;i<22;i++){
    const a=TAU*i/22;
    const ray=cut(backdrop,i%2?blue:s.ultramarine,[[-.15,0],[.15,0],[1.76,13],[-1.76,13]],-3.5);
    ray.position.y=-.1; ray.rotation.z=a;
  }
  for(let i=0;i<102;i++){
    const x=hash(i+88)*21-10.5,y=hash(i+412)*12-6;
    if(Math.abs(x)<4.6&&Math.abs(y)<3.1)continue;
    const r=hash(i+714);
    if(r>.78)star(backdrop,i%2?ice:lamp,x,y,-2.94,.15+(r-.78)*.61);
    else dome(backdrop,i%2?lamp:ice,[x,y,-2.95],.018+.055*r,8);
  }
  weld(backdrop);
  const skyPanel=group(base);
  const fan=new T.Shape();
  for(let j=0;j<16;j++){
    const a=j*TAU/16,b=(j+.5)*TAU/16,c=(j+1)*TAU/16;
    if(!j)fan.moveTo(5.82,0);
    fan.quadraticCurveTo(7.6*Math.cos(b),5.38*Math.sin(b),5.82*Math.cos(c),4.2*Math.sin(c));
  }
  cut(skyPanel,night,fan,-2.64,.1);
  for(let j=0;j<16;j++){
    const a=(j+.5)*TAU/16;
    dome(skyPanel,ice,[6.27*Math.cos(a),4.44*Math.sin(a),-2.49],.052,8);
  }
  weld(skyPanel);
  for(const obj of skyPanel.children) obj.receiveShadow=false;
  // Pinhole lights show through the closing gap when the type folds away.
  const pinholes=group(base,0,0,-2.41),twilight=flat('#667bd1');
  for(let i=0;i<44;i++){
    const x=hash(114+i)*8.4-4.2, y=hash(879+i)*6.2-2.1;
    const size=hash(624+i);
    if(size>.87)star(pinholes,twilight,x,y,0,.087+.64*(size-.87));
    else dome(pinholes,twilight,[x,y,0],.012+.025*size,8);
  }
  weld(pinholes);
  for(const obj of pinholes.children) obj.castShadow=false;
  poses.push(b=>twilight.color.set('#667bd1').multiplyScalar(1-.95*(smooth(56.45,57.15,b)-smooth(65.1,65.78,b))));
  const crest=group(base,0,-3.47,1.08);
  for(const d of [-1,1]){
    const braid=group(crest);braid.scale.x=d;
    cut(braid,ochre,[[.32,.15],[1.39,.27],[1.14,.04],[1.29,-.13],[.32,-.13]],0);
    cut(braid,s.canary,[[.3,.14],[1.01,.26],[1.01,-.06],[.3,-.13]],.11);
  }
  star(crest,ochre,0,0,.09,.52,5);
  star(crest,s.canary,0,0,.18,.42,5);
  star(crest,lamp,0,0,.26,.23);
  weld(crest);
  poses.push(b=>{
    crest.position.y=-4.9+1.56*(pop((b-57.2)/1.6)-smooth(64.1,65.52,b));
    crest.rotation.z=.07*Math.sin((b-56)*2.35);
  });
  // Paper scenery is hinged along the foot of the stage.
  for(const d of [-1,1]){
    for(let j=0;j<3;j++){
      const g=group(base,d*(4.62+j*.81),5.9,-.95+j*.61);
      const l=[2.21,3.61,2.7][j]+d*.38,r=[.35,.62,.4][j];
      box(g,s.gold,[0,-l/2,0],[.025,l,.026],0);
      dome(g,ochre,[0,-l+r*.75,0],.1,14);
      star(g,ochre,0,-l,.03,r,5);
      star(g,s.canary,0,-l,.126,r*.86,5);
      star(g,lamp,0,-l,.22,r*.31);
      weld(g);
      poses.push(b=>{
        g.rotation.z=.065*Math.sin((b-56)*1.39+j+d*.7);
        g.rotation.y=.45*Math.cos((b-56)*1.61+j);
      });
    }
    // The ivory folded wings pull the sides of the envelope clear.
    const wing=group(base),paper=group(wing);
    cut(paper,white,[[-1.33,.32],[1.37,0],[-.5,-.74]],0);
    cut(paper,ochre,[[-.5,-.74],[1.37,0],[-.44,-.14]],.085);
    cut(paper,butter,[[-.45,-.14],[1.37,0],[-.98,.02]],.16);
    cut(paper,white,[[-.99,.02],[1.37,0],[-1.49,-.5]],.24);
    for(let i=0;i<3;i++)box(paper,i===1?lamp:s.canary,[-1.7-.26*i,.36-.33*i,.02],[.18+.21*i,.042,.04],.018);
    weld(paper);paper.scale.x=d;
    poses.push(b=>{
      const t=b-56,u=smooth(0,2.15,t),v=smooth(8.54,10.56,t);
      wing.position.set(d*(2.4+u*3.41+v*4),.16+.47*arc(t/2.3)+.58*Math.sin(t*1.17+d*.54)+v*3,-.08+.13*Math.cos(t*.82));
      wing.rotation.z=d*(.3+.25*Math.cos(1.18*t+d*.41)+.22*v);
      wing.rotation.x=.39*Math.sin(t*1.38);
      wing.scale.setScalar(.636+.13*arc(t/4));
    });
    for(let j=0;j<4;j++){
      const x=d*(4.25+.39*j),z=-1.12+j*.66,y=-4.2;
      const scenery=group(base,x,y,z);
      const h=[3.32,2.95,2.45,1.5][j];
      const p=new T.Shape();
      p.moveTo(-3,-1);p.lineTo(-3,.28);
      p.bezierCurveTo(-2.5,1.3,-1.78,h-.63,-1.06,h-.84);
      p.bezierCurveTo(-1.05,h+.31,.53,h+.3,.63,h-.29);
      p.bezierCurveTo(1.28,h+.49,2.31,h+.04,2.4,h-.86);
      p.bezierCurveTo(2.91,h-.92,3.35,h-1.3,3.55,0);
      p.lineTo(3.55,-1);p.closePath();
      const m=[white,sky,jade,blue][j];
      cut(scenery,m,p,0,.115);
      if(j>0){
        const line:XYZ[]=[[-2.35,.55,.17],[-1.5,h-.99,.17],[-.85,h-1,.17],[-.34,h-.37,.17],[.22,h-.5,.17],[.14,h-.79,.17],[-.15,h-.71,.17]];
        tube(scenery,j===3?sky:white,line,.042,28,6);
      }
      weld(scenery);scenery.scale.x=d*.96;
      poses.push(b=>{
        const t=b-56;
        scenery.rotation.x=-(1-pop((t-j*.14)/1.95))*1.53-smooth(8.42+.12*j,10.48,t)*1.51;
        scenery.position.x=x+d*.28*Math.sin(t*1.09+j);
        scenery.position.y=y+.15*Math.sin(t*1.7+j-d*.64);
      });
    }
  }
  // Cast type, with each line emerging from a separate fold of the book.
  const type=new TypeCase();
  ['稳稳地','接住你'].forEach((text,i)=>{
    const line=type.line(base,text,i?s.canary:white,i?ochre:s.ultramarine);
    const d=i?1:-1;

    line.root.rotation.z=.047;
    poses.push(b=>{
      const t=b-56,v=smooth(8.48+i*.18,10.1,t),u=pop((t-.26-i*.42)/1.68);
      line.root.scale.setScalar(2.57+.22*smooth(.75,8.5,t));
      line.root.position.set(d*(.31+1.57*(1-u)-.21*v),-d*(1.405-.15*(1-u))+.07+.035*Math.sin(t*1.42),-.16+u*.41-.39*v);
      line.root.rotation.x=d*((1-u)*1.36+v*PI*.47);
      line.root.rotation.y=.035*Math.sin(.72*t+i);
      line.chars.forEach((c,j)=>{
        const q=pop((t-.36-i*.36-j*.13)/1.35);
        c.visible=q*(1-v)>.165;
        c.scale.setScalar(Math.max(.001,q*(1-v)));
        c.position.z=.015*Math.sin(1.74*t-j*.61+i);
      });
    });
  });
  // Tonal relief woven into the main drape, spaced one pleat apart.
  const brocade=paint('#942123',.5,.26),silk=paint('#ff8139',.38,.38);
  // Pleated valances slide on brass tracks. The fronts gather at their ties.
  for(const d of [-1,1]){
    const leaf=group(drapes),rig=group(leaf);
    for(let j=0;j<13;j++){
      const x=j*.639;
      const m=j%2?satin:crimson;
      const pleat=box(rig,m,[x+.28,0,0],[.82,11,.54],.265,4);
      pleat.rotation.y=-.32;
      box(rig,j===0?butter:crimson,[x+.012,0,.187],[.05,11,.043],.02);
      if(j>0){
        const motif=group(rig,x+.29,j%2?1.82:2.56,.284);
        motif.rotation.y=-.32;
        const a=j%2?.154:.23;
        star(motif,brocade,0,0,0,a).scale.y=1.46;
        star(motif,silk,0,0,.067,a*.47).scale.y=1.46;
        for(const v of [-1,1]){
          dome(motif,silk,[0,v*a*1.93,.033],.033,8);
          dome(motif,brocade,[0,v*a*2.54,.029],.024,8);
        }
        if(j%2===0){
          const hem=group(rig,x+.29,-2.66,.284);
          hem.rotation.y=-.32;
          box(hem,brocade,[0,.73,.01],[.023,1.47,.029],0);
          star(hem,silk,0,0,.02,.1).scale.y=1.36;
        }
      }
      if(j===0)box(rig,s.gold,[x+.096,0,.201],[.038,11,.041],.018);
      for(let v=0;v<3;v++)box(rig,v===1?ochre:butter,[x+.32,-1.11+v*.087,.338],[.678,.091,.107],.037);
    }
    tube(rig,s.gold,[[.08,-1,.42],[.31,-1.55,.56],[.46,-2,.44]],.049,18,7);
    star(rig,butter,.46,-2.1,.51,.27,5);
    weld(rig);rig.scale.x=d;
    poses.push(b=>{
      const t=b-56,u=smooth(-.15,1.94,t)-smooth(8.78,10.94,t)+1.33*(1-smooth(-1,-.02,t));
      leaf.position.set(d*(-.055+6.29*u),0,1.95);
      leaf.rotation.z=d*.041*u;
    });
  }
  const arch=group(drapes);
  for(let i=-4;i<=4;i++){
    const x=i*1.76,h=.3*Math.abs(i);
    const flap=group(arch,x,4.39-h*.37,2.63);
    const p=new T.Shape();p.moveTo(-1.15,1.5);p.lineTo(-1.15,0);
    p.bezierCurveTo(-.78,-.97,.78,-.97,1.15,0);p.lineTo(1.15,1.5);p.closePath();
    cut(flap,ochre,p,-.04);cut(flap,satin,p,.05).position.y=.11;
    for(let j=-2;j<=2;j++){
      const xx=j*.34;
      dome(flap,lamp,[xx,-.45+xx*xx*.42,.19],.064,10);
    }
  }
  box(arch,crimson,[0,-4.14,2.76],[19,1.31,.31],.055);
  box(arch,ochre,[0,-3.55,2.94],[19,.082,.12],.034);
  for(let j=-21;j<=21;j++)dome(arch,lamp,[j*.36,-3.77,2.982],.062,12);
  weld(arch);
  const {mail,flap}=envelope(apron);
  const ball=dome(apron,s.dotPaint,[0,0,3.8],.48,64);
  // Pull the actual theatre curtains across the drum kit. The rear pass
  // omits the ball: its projected pose now belongs to the foreground seal.
  function playBehind(f:FrameState){
    const kit=drums??=makeDrums(s);
    const previous=renderer.getRenderTarget(),cam=s.camera;
    base.visible=apron.visible=false;kit.base.visible=true;
    s.key.position.set(-4,10,4);
    kit.draw(f,'crane',ramp(50,56,f.beat));
    cam.aspect=f.aspect;cam.updateProjectionMatrix();cam.updateMatrixWorld();
    const dot=kit.dot;
    dot.getWorldPosition(carry).applyMatrix4(cam.matrixWorldInverse);
    const radius=(dot.geometry as T.SphereGeometry).parameters.radius;
    const extent=radius/(-carry.z*Math.tan(cam.fov*PI/360));
    carry.applyMatrix4(cam.projectionMatrix);
    squash.copy(dot.scale);
    dot.visible=false;
    rear.setSize(f.width,f.height);
    try{
      renderer.setRenderTarget(rear);
      s.draw(renderer,f);
    }finally{
      renderer.setRenderTarget(previous);
      s.key.position.set(-4,6,10);
      kit.base.visible=false;dot.visible=true;apron.visible=true;
    }
    s.world.background=rear.texture;
    return extent;
  }
  return {
    draw(f:FrameState){
      const t=f.beat-56, open=smooth(0,1.82,t),close=smooth(8.25,10.81,t),lift=smooth(11.04,11.98,t);
      s.world.background=blueBlack;
      base.visible=t>=0&&t<11.04;
      // Raise the closed red drapes like a stage flat. The next set is
      // already moving behind them, with the letter still in front.
      drapes.position.set(0,11.8*lift,-.95*smooth(11.02,11.41,t));
      drapes.rotation.z=-.127*lift;
      drapes.scale.x=1+.27*lift;
      const sun=smooth(11.38,11.97,t);
      s.key.position.set(-4,6,10).lerp(landing.key,sun);
      bounceLight.visible=sun>0;
      bounceLight.intensity=.884*sun;
      if(t>=11.04){
        field??=createBreakout(renderer);
        plate.setSize(f.width,f.height);
        const saved=renderer.getRenderTarget();
        try{
          renderer.setRenderTarget(plate);
          field.draw(f);
        }finally{renderer.setRenderTarget(saved)}
        s.world.background=plate.texture;
      }
      const extent=t<0?playBehind(f):1;
      arch.scale.y=1+.34*(1-smooth(-.91,-.2,t));
      mail.scale.setScalar(smooth(-.52,-.04,t));
      poses.forEach(p=>p(f.beat));
      const y=-4.82*(open-close);
      mail.position.set(0,y-.1,3.15);
      mail.rotation.set(0,0,.045*Math.sin(t*1.6));
      flap.rotation.x=-2.7*(smooth(8.01,9.74,t)-smooth(10,11.03,t));
      // The seal clears the folding flap, lands with a short squash,
      // then makes a shallow arc into the first bounce of the game.
      const fold=smooth(10,11.03,t);
      const rise=Math.sin(Math.PI*fold);
      ball.position.set(.09*Math.sin(t*2)*(1-close),y-.15+arc((t-8.4)/2.68)*.75,
        3.98+.064*fold+.81*rise);
      if(t>=11.03){
        const u=ramp(11.03,12,t),fly=smooth(0,1,u),v=.97*u*u*(u-1);
        // The endpoint and tangent are the opening ball's camera-space
        // coordinates, measured in theatre seal radii.
        ball.position.set(0,-.15,4.044).lerp(landing.end,fly).addScaledVector(landing.velocity,v);
        ball.position.z+=(13.84+(12-t)*.82/12)*fly;
        bounceLight.position.copy(ball.position).add(new T.Vector3(0,.12,.167));
        deliver(mail,f.beat,ball.position,straight,1);
      }
      // The seal passes under the stage, peeks over the starboard wave,
      // then slips back inside the envelope before the curtain closes.
      const below=smooth(2.2,3.04,t)-smooth(7.92,8.24,t);
      if(below>0){
        const peek=smooth(3.06,4.15,t)-smooth(7.11,7.92,t);
        const lean=smooth(4.16,5.82,t)-smooth(6.78,7.72,t);
        const crest=-5.72+3.34*peek+.24*arc((t-4.86)/1.29);
        ball.position.set(lerp(ball.position.x,5.62-.48*lean,below),
          lerp(ball.position.y,crest,below),lerp(ball.position.z,.51,below));
      }
      const stamp=.127*arc((t-10.89)/.33);
      ball.scale.set(1+stamp,1-.84*stamp,1);
      const eye=lerp(14.66,13.84,ramp(0,12,t));
      s.aim([.55*Math.sin(Math.max(0,t)*.49)*(1-close),.28*(1-close),eye],[0,0,0],38+8.9*lift,0,.3*(1-lift),0);
      if(t<0){
        const cam=s.camera,seal=smooth(-.37,0,t);
        cam.updateMatrixWorld();
        // Intersect the previous lens ray with the front of the envelope.
        carry.z=0;
        carry.unproject(cam).sub(cam.position);
        carry.multiplyScalar((3.98-cam.position.z)/carry.z).add(cam.position);
        const depth=-carry.clone().applyMatrix4(cam.matrixWorldInverse).z;
        ball.position.set(0,-.15+arc(-8.4/2.68)*.75,3.98).lerp(carry,1-seal);
        const scale=extent*depth*Math.tan(cam.fov*PI/360)/.48;
        ball.scale.lerp(squash.multiplyScalar(scale),1-seal);
      }
      s.draw(renderer,f);
    },
    dispose(){field?.dispose();plate.dispose();rear.dispose();s.dispose()}
  };
}
