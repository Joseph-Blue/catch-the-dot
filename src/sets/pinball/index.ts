import * as T from 'three';
import {SetInstance} from '../../types';
import {Studio,group,dome} from '../vinyl/studio';
import {fluorescent,step,R,glowTexture,halo} from './shared';
import {makeSkyRail,railPosition} from './skyrail';
import {makeOrbit,orbitPosition} from './orbit';
import {flashes,positionAt} from './motion';
import {impactPose} from './impactPose';
import {portals} from './portals';
import {makeTable} from './table';

export function createPinball(renderer:T.WebGLRenderer):SetInstance{
 const s=new Studio(renderer);
 const m=fluorescent(s),glow=glowTexture();
 const table=makeTable(s,m,glow),rail=makeSkyRail(s,m,glow),orbit=makeOrbit(s,m,glow);
 const crossing=portals(s,renderer,table.exit,rail.exit);
 const ball=dome(s.world,s.dotPaint,[0,0,0],R,72);
 const contact=new T.PointLight('#ff3420',1.3,2.6,2);s.world.add(contact);
 const fire=flashes(s,glow);
 const {roughness,clearcoatRoughness}=s.dotPaint,env=s.world.environmentIntensity;
 const warm=halo(group(s.world),glow,0,0,0,'#ff4c1c',R*4.21,.34);
 return {
  draw(f){
   const b=f.beat;
   // Pick up the warm highlight on the incoming paper-desk wipe. Resolve
   // the cabinet reflections in the lacquer as the lens pulls out.
   const soft=1-step(b,280.02,280.196);
   s.world.environmentIntensity=env-.5*soft;
   s.dotPaint.emissive.setRGB(.65*soft,.047*soft,.012*soft);
   s.dotPaint.roughness=roughness+.18*soft;
   s.dotPaint.clearcoatRoughness=clearcoatRoughness+.25*soft;
   const portal=crossing.open(b);
   if(portal){
    const arriving=b<304?rail:orbit;
    arriving.base.visible=true;
    if(s.camera.view?.enabled)s.camera.clearViewOffset();
    const seat=b<304?railPosition(b):orbitPosition(b);
    // Approach the rim at the velocity of the first chord across the dial.
    if(arriving===orbit)seat[2]+=5.1*(312-b);
    contact.position.set(...seat);contact.position.y+=.17;
    arriving.draw(f,seat);
    crossing.capture(f,arriving.base);
   }
   const set=b<304?table:b<312?rail:orbit;
   table.base.visible=set===table;
   rail.base.visible=set===rail;
   orbit.base.visible=set===orbit;
   if(set!==table&&s.camera.view?.enabled)s.camera.clearViewOffset();
   const pos=positionAt(b);
   ball.position.set(...pos);
   impactPose(ball,b);
   contact.position.copy(ball.position);
   contact.position.y+=.17;
   warm.position.copy(ball.position);
   set.draw(f,pos);
   if(soft){
    const lamp=new T.Vector3(-.369,.43,.68).applyQuaternion(s.camera.quaternion).multiplyScalar(14);
    s.key.position.lerp(lamp,soft);
   }
   fire(b,portal?1-step(portal.q,.39,.83):1);
   // The real ball leads the camera through each projected opening.
   // Keep its silhouette in front as it crosses the projection surface.
   ball.renderOrder=portal?2:0;
   s.dotPaint.depthFunc=portal?T.AlwaysDepth:T.LessEqualDepth;
   if(portal)crossing.advance(portal);
   s.draw(renderer,f)
  },
  dispose(){crossing.dispose();s.dispose()}
 }
}
