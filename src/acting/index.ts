import {emotion} from '../sets/emotion';
import {act as keys} from './keys';
import {act as band} from './band';
import {act as theatre} from './theatre';
import {act as brick} from './brick';
import {act as sorter} from './sorter';
import {act as parcel} from './parcel';
import {act as affirm} from './affirm';
import {act as tower} from './tower';
import {act as groove} from './groove';
import {act as turbine} from './turbine';
import {act as transfer} from './transfer';
import {act as pin} from './pin';
import {act as sling} from './sling';
import {act as counter} from './counter';
import {act as launch} from './launch';
import {act as sea} from './sea';
import {act as coda} from './coda';
import type {Act} from './pose';
const takes:[number,Act|null][]=[
 [-2,keys],[36,band],[56,theatre],[68,brick],[80.4,sorter],[90.78,parcel],[100,affirm],
 [120,tower],[161,groove],[204,turbine],[232,transfer],[280,pin],[320,sling],[328,counter],
 [360,null],[440,launch],[496,sea],[624,coda],
];
export function perform(t:number,b:number) {
 const p=emotion(t,b);
 takes.findLast(([a])=>a<=b)?.[1]?.(p,b,t);
 return p;
}
