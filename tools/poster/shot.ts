// A dedicated camera in the MV’s paper-plane galaxy. The flight, cast,
// new rim lights and three stages of optical bloom stay in one lens.
import * as T from 'three';
import {cast} from '../../src/acting/eyes';
import {V,makeUniforms,free,target} from '../../src/sets/afterglow/helpers';
import {tables} from '../../src/sets/afterglow/tables';
import {sea} from '../../src/sets/afterglow/sea';
import {vessel} from '../../src/sets/afterglow/vessel';
import {galaxy} from '../../src/sets/afterglow/galaxy';
import {migration} from '../../src/sets/afterglow/flight';
import {lights} from '../../src/sets/afterglow/lights';
import {grade} from '../../src/sets/afterglow/grade';
import {passengers} from '../../src/sets/afterglow/riders';
import {planes} from '../../src/sets/afterglow/planes';
import {frameState} from '../../src/time';
import {title,imprint} from './title';
import {gate,enamel} from './light';
import {trails,escorts} from './trails';
import {classic,wide} from './layout';
declare const FONT:string;
declare global {interface Window {poster:(w:number,h:number)=>Promise<string>}}

window.poster=async function(w,h){
 const layout=w*3===h*4?classic:wide;
 const {height,heroX,heroY,zoom}=layout;
 const font=new FontFace('Block','url(data:font/woff2;base64,'+FONT+')',{weight:'900'});
 document.fonts.add(await font.load());
 const t=244.4;
 const f=frameState(t,w,h), u=makeUniforms();
 const renderer=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true,powerPreference:'high-performance'});
 renderer.setSize(w,h,false);
 const cam=new T.PerspectiveCamera(40,w/h,.04,1250);
 cam.zoom=zoom*1080/height;
 cam.position.set(0,0,8);
 cam.lookAt(0,0,0);
 cam.setViewOffset(w,h,(.5-heroX/1920)*w,(.50-heroY/height)*h,w,h);
 cam.updateMatrixWorld(true);
 u.epoch.value=t-203.0765;
 u.tempo.value=f.beat;
 u.pulse.value=f.kick;
 u.cloudPan.value=.167+.0116*(t-229.013);
 u.skyRoll.value=.14*u.epoch.value;
 u.dusk.value=1; u.flight.value=1;
 u.sun.value.set(.1,.16,-1).normalize();
 u.sunSize.value=.079;
 u.viewSize.value.set(w,h);
 u.focus.value=cam.position.length();
 u.aperture.value=.0038;
 u.exposure.value=1;
 u.invProj.value.copy(cam.projectionMatrixInverse);
 u.invView.value.copy(cam.matrixWorld);
 const world=new T.Scene(),release=tables(renderer,u);
 const {dome,water}=sea(u);free(water);
 const {boat,ruby}=vessel(u);free(boat);
 ruby.scale.setScalar(1.28);u.heart.value=ruby.scale.x;
 const flight=migration(u),field=galaxy(u);
 flight.draw(t,t);field.draw(t);
 const flock=flight.cluster.children[0] as T.InstancedMesh;
 const m=new T.Matrix4();
 for(let i=0;i<flock.count;i++){
  flock.getMatrixAt(i,m);
  for(let k=0;k<3;k++)m.elements[12+k]+=.32*(m.elements[12+k]-cam.position.getComponent(k));
  m.scale(V(1.25,1.25,1.25));
  flock.setMatrixAt(i,m);
 }
 const lead=planes({...u,flight:{value:0}},1,[.37]);
 const plane=new T.Matrix4().makeRotationFromEuler(new T.Euler(-.41,2.57,.57,'YXZ'));
 plane.scale(V(1.78,1.78,1.78));plane.setPosition(V(-.77,-1.53,-.91));
 lead.setMatrixAt(0,plane);

 // Expose only the far formation through the radial shutter.
 const sky=new T.Scene(),bg=target(w,h,true,2);
 sky.add(dome,lights(u),flight.cluster,field.group);
 renderer.setRenderTarget(bg);renderer.render(sky,cam);
 const horizon=gate(u,bg.texture,layout);horizon.renderOrder=-999;
 ruby.material.fragmentShader=enamel;
 const crew=passengers(u,lead);
 // Reserve a distinct silhouette for each face in the steeply banked view.
 // Each passenger is an analytic sphere bounded by a four-vertex billboard.
 const seats=crew.geometry.getAttribute('seat');
 const move=(index:number,x:number,z:number,r:number)=>{
   for(let corner=0;corner<4;corner++)seats.setXYZ(4*index+corner,x,z,r);
 };
 move(1,-.589,-.303,.166);
 move(2,-.81,.089,.155);
 move(5,.681,-.296,.138);
 move(6,.8,.605,.169);
 move(7,1.203,.545,.145);
 escorts(u,cam,world,layout);
 world.add(horizon,ruby,lead,crew,trails(layout));
 cast(ruby.material).apply(world,cam,f,{x:-.53,y:-.245,open:1.044,tilt:-.084,smile:0,squeeze:0,glint:1.06,stretch:1});

 const buffer=target(w,h,true,4);
 buffer.depthTexture=new T.DepthTexture(w,h,T.UnsignedIntType);
 const film=grade(renderer,u);
 for(let j=0;j<2;j++){
   renderer.setRenderTarget(buffer);renderer.render(world,cam);film.draw(buffer,null);
 }
 title(renderer,w,h,layout);
 const poster=document.createElement('canvas');poster.width=w;poster.height=h;
 const c=poster.getContext('2d',{alpha:false})!;
 c.drawImage(renderer.domElement,0,0);
 c.scale(w/1920,h/height);imprint(c,layout);

 const url=poster.toDataURL('image/jpeg',.987);
 buffer.dispose();bg.dispose();film.dispose();free(sky);free(world);release();renderer.dispose();
 return url;
};
