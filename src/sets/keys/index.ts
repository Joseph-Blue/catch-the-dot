import * as T from 'three';
import type {FrameState} from '../../types';
import {Studio} from '../vinyl/studio';
import {mkKeyboard,TypeCase} from './type';
import {response,typing,pistons,cascade} from './response';
import {makeCatch} from './catch';

export function createKeys(renderer:T.WebGLRenderer){
 const s=new Studio(renderer),type=new TypeCase(),keys=mkKeyboard(s);
 const keyboard={stage:keys.stage,draw:(f:FrameState)=>keys.draw(f.beat,f.kick)};
 const shots=[keyboard,response(s,type),typing(s),pistons(s,type),cascade(s,type),makeCatch(s,type)];
 const paper=new T.Color('#fff4d6');
 return {
  draw(f:FrameState){
   const {beat:b,t}=f;
   const selected=b<3.8?0:b<8.62?1:b<11.76?2:t<7.28?3:t<9.86?4:5;
   for(const [i,set] of shots.entries())set.stage.visible=selected===i;
   s.key.position.set(-4,selected===0?10:7,selected===0?4:8);s.key.target.position.set(0,0,0);
   s.world.background=paper;
   shots[selected].draw(f);
   s.draw(renderer,f);
  },
  dispose(){s.dispose()}
 };
}
