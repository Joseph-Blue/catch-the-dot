import type {SetFactory} from '../../types';
import {Studio} from '../vinyl/studio';
import {makeWheels} from './wheels';
import {makeAccordion} from './accordion';
import {makeStamp} from './stamp';
import {makeLine} from './line';
import {makeEject} from './eject';

export const createFineprint:SetFactory=renderer=>{
 const s=new Studio(renderer);
 const sets={wheels:makeWheels(s),accordion:makeAccordion(s),stamp:makeStamp(s),line:makeLine(s),eject:makeEject(s)};
 return {
   draw(f){
     const b=f.beat;
     const active=b<404 ? sets.wheels :
                  b<408 ? sets.stamp :
                  b<416 ? sets.line :
                  b<420 ? sets.accordion :
                  b<424 ? sets.stamp :
                  b<432 ? sets.line : sets.eject;
     for(const rig of Object.values(sets))rig.base.visible=rig===active;
     active.draw(f);
     s.draw(renderer,f);
   },
   dispose:()=>s.dispose()
 };
};
