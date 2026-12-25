import {cast} from '../../src/acting/eyes';
// A dedicated still camera in the paper-plane galaxy. Geometry, flight paths,
// lighting, optical bloom, and the red period are all shared with the MV.
import * as T from 'three';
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
import {title} from './title';
declare const FONT:string;
declare global {interface Window {poster:(w:number)=>Promise<string>}}

window.poster=async function(w){
 const h=w*9/16;
 const font=new FontFace('Page','url(data:font/woff2;base64,'+FONT+')',{weight:'600'});
 document.fonts.add(await font.load());
 const t=244.4;
 const f=frameState(t,w,h), u=makeUniforms();
 const renderer=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true,powerPreference:'high-performance'});
 renderer.setSize(w,h,false);
 const cam=new T.PerspectiveCamera(46,16/9,.04,1250);
 cam.position.set(-3.1,-1.2,12.4);
 cam.lookAt(0,0,0);
 cam.rotateZ(-.18);
 cam.setViewOffset(w,h,(.5-.742)*w,(.50-.445)*h,w,h);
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
 u.aperture.value=.004;
 u.exposure.value=1;
 u.invProj.value.copy(cam.projectionMatrixInverse);
 u.invView.value.copy(cam.matrixWorld);
 const world=new T.Scene(),release=tables(renderer,u);
 const {dome,water}=sea(u);free(water);
 const {boat,ruby}=vessel(u);free(boat);
 ruby.scale.setScalar(1.26);u.heart.value=ruby.scale.x;
 const flight=migration(u),field=galaxy(u);
 flight.draw(t);field.draw(t);
 const flock=flight.cluster.children[0] as T.InstancedMesh;
 const m=new T.Matrix4();
 for(let i=0;i<flock.count;i++){
  flock.getMatrixAt(i,m);
  for(let k=0;k<3;k++)m.elements[12+k]+=.32*(m.elements[12+k]-cam.position.getComponent(k));
  m.scale(V(1.25,1.25,1.25));
  flock.setMatrixAt(i,m);
 }
 const lead=planes({...u,flight:{value:0},heart:{value:1.26}},1,[.37]);
 const plane=new T.Matrix4().makeRotationFromEuler(new T.Euler(.44,-1.35,-.265,'YXZ'));
 plane.scale(V(2.62,2.62,2.62));plane.setPosition(V(.05,-1.64,.24));
 lead.setMatrixAt(0,plane);
 world.add(dome,ruby,lights(u),flight.cluster,field.group,lead,passengers(u,lead));
 cast(ruby.material).apply(world,cam,f,{x:-.38,y:.12,open:1.06,tilt:-.1,smile:0,squeeze:0,glint:1.19,stretch:1});
 const buffer=target(w,h,true,4);
 buffer.depthTexture=new T.DepthTexture(w,h,T.UnsignedIntType);
 const film=grade(renderer,u);
 for(let j=0;j<2;j++){
   renderer.setRenderTarget(buffer);renderer.render(world,cam);film.draw(buffer,null);
 }
 const poster=document.createElement('canvas');poster.width=w;poster.height=h;
 const c=poster.getContext('2d',{alpha:false})!;
 c.drawImage(renderer.domElement,0,0);
 c.scale(w/1920,h/1080);
 title(c);
 const url=poster.toDataURL('image/jpeg',.987);
 buffer.dispose();film.dispose();free(world);release();renderer.dispose();
 return url;
};
