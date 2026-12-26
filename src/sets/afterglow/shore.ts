import type {Vector3} from 'three';
import {V,ease,lerp,progress} from './helpers';

// These camera positions are on the same sea. Carry the lens through
// them in world space, leaving the projection of the three lamps untouched.
type Lens={
  aim:Vector3,yaw:number,tilt:number,range:number,fov:number,
  x:number,y:number,roll:number,aperture:number,
  sun:number,height:number,radius:number,lift:number
};
export function travel(a:Lens,b:Lens,q:number):Lens{
  if(q<=0)return a;
  if(q>=1)return b;
  const mix=(key:Exclude<keyof Lens,'aim'>)=>lerp(a[key],b[key],q);
  return {
    aim:a.aim.clone().lerp(b.aim,q),yaw:mix('yaw'),tilt:mix('tilt'),
    // A constant fractional change of scale reads as a steady dolly.
    range:a.range*Math.pow(b.range/a.range,q),fov:mix('fov'),
    x:mix('x'),y:mix('y'),roll:mix('roll'),aperture:mix('aperture'),
    sun:mix('sun'),height:mix('height'),radius:mix('radius'),lift:mix('lift')
  };
}
// One celestial direction for the paper fold, the splash and the first
// portrait. Only the lens moves, for both the direct and reflected views.
export const sunsetLight={sun:.126,height:.117,radius:.059};
// Allow negative lead time while moving into the portrait. Blend the
// complete pose, including its velocity, so no lead term can leak at 492.
function firstPortrait(t:number,ball:Vector3):Lens{
  const a=Math.min(1,(t-203.0765)/(205.424-203.0765));
  return {aim:ball.clone().add(V(0,-.045,0)),yaw:-.48+.21*a,tilt:.068-.072*a,
    range:2.13+.29*a,fov:38,x:.684,y:.584+.049*a,roll:-.047+.062*a,
    ...sunsetLight,aperture:.014,lift:0};
}
export function descent(t:number,b:number,mast:Vector3,seat:Vector3):Lens{
  // One level horizon through both impacts. The downward tilt eases out as
  // the mast drops away, leaving enough space above the sail for the catch.
  const pull=ease(481.48,485.26,b),zoom=ease(488,492,b);
  const fall=progress(488,492,b);
  const level=b<488?2.25+.49*(488-b):.68+(1-fall)**2*(1.57+1.18*fall);
  const aim=mast.clone().lerp(V(.01-.2*zoom,level,0),ease(481.66,484,b));
  const landing={aim,yaw:-.443-.036*zoom,tilt:.112-.022*pull+.01*zoom,
    range:5.4+.63*ease(480,482,b)+5.59*pull-5.62*zoom,fov:42,
    x:.5-.008*zoom,y:.512-.019*pull+.049*zoom,roll:0,
    ...sunsetLight,aperture:.004-.0027*pull+.0015*zoom,lift:0};
  if(b<=492)return landing;
  const close=ease(492,496,b),portrait=firstPortrait(t,seat);
  const lens=travel(landing,portrait,close);
  // The dolly runs on a straight rail until the portrait takes over.
  lens.range=lerp(landing.range,portrait.range,close);
  return lens;
}
export function shore(t:number,ball:Vector3):Lens{
  const portrait=firstPortrait(t,ball);
  const b=progress(205.424,208.675,t);
  const wide={aim:V(0,.59,0),yaw:-.115+.16*b,tilt:.16-.075*b,
    range:10.78+5.98*b,fov:38,x:.744-.121*ease(.02,1,b),y:.634+.049*ease(.02,1,b),
    roll:.016-.025*b,sun:.126,height:.141,radius:.067,aperture:.00046,lift:0};
  if(t<207.99)return travel(portrait,wide,ease(204.91,205.86,t));

  const c=progress(208.675,216.03,t),drift=1-ease(208.675,210.55,t);
  const overhead={aim:V(0,.34,0),yaw:-.53+.97*c,tilt:.916+.38*c,
    range:6.8+4.7*c+6.46*drift,fov:39,x:.309+.18*ease(.58,1,c)+.315*drift,
    y:.494+.177*drift+.036*ease(213.45,214.42,t),roll:.08,
    sun:.12,height:.127,radius:.061,aperture:.003,lift:0};
  if(t<209.9){
    const lens=travel(wide,overhead,ease(207.99,209.25,t));
    // Keep the glint just beyond the probability column during the crane.
    lens.sun+=.177*ease(207.99,208.55,t)*(1-ease(208.63,209.23,t));
    return lens;
  }

  // Lean over the near fold on 说, then ride the first ripple upwards.
  // Blend the actor's lift too, otherwise its face pops up behind the rail.
  const d=progress(210.55,213.45,t);
  const low={aim:V(-.24,.47,0),yaw:-1.11+.23*d,tilt:.054-.085*d,
    range:8.12-1.24*d,fov:30,x:.261+.0535*d,y:.533-.019*d,roll:0,
    sun:.958,height:.123,radius:.044,aperture:.004,
    lift:(.138+.02*ease(210.55,211.84,t))*(1-ease(212.08,213.45,t))};
  if(t<215.68)return travel(overhead,low,ease(209.9,211.1,t)*(1-ease(212.42,213.45,t)));

  // Once the selected token leaves its lamp, descend with the delivery.
  const e=progress(216.03,219.22,t);
  const catchShot={aim:V(0,.6,0),yaw:.29-.29*e,tilt:.086+.091*e,
    range:8.86-1.85*e,fov:42,x:.503+.017*ease(0,.69,e),y:.488+.173*ease(0,.69,e),
    roll:-.046+.052*e,sun:.416-.259*ease(217.12,219.202,t),height:.128,radius:.062,aperture:.004,lift:0};
  if(t<218.42)return travel(overhead,catchShot,ease(215.68,216.56,t));

  const f=progress(219.22,222.49,t);
  const bow={aim:V(-.42,.77,0),yaw:-.59+.37*f,tilt:.281-.26*f,
    range:4.94+.53*f,fov:43,x:.482,y:.681,roll:.088-.15*f,
    sun:.038,height:.092,radius:.066,aperture:.0062,lift:0};
  if(t<222)return travel(catchShot,bow,ease(218.42,219.98,t));

  const g=progress(222.49,226.6217,t),jump=progress(226.6217,229.013,t);
  const lift=g*g*.87+3.65*jump*jump;
  const launch={aim:V(0,.78+.76*g*g,0),yaw:-.116+.306*g,tilt:.378-.315*g,
    range:8.6+3.93*g,fov:43,x:.54,y:.625,roll:-.11+.17*g,
    sun:.27-.306*g+.315*ease(225.88,226.83,t),height:.112+.055*ease(223.25,224.31,t),radius:.064,aperture:.001,lift};
  if(t<226.22)return travel(bow,launch,ease(222,223.13,t));

  // Pull through the blink into the rising close-up. The jump itself
  // stays on the downbeat, independent of the dolly and the lens.
  const airborne={aim:ball.clone().add(V(0,lift,0)),yaw:.27-1.27*jump,tilt:.097-.7*jump,
    range:4.612-.48*jump,fov:43,x:.5-.015*ease(.27,1,jump),
    y:.553-.173*ease(.27,1,jump),roll:-.026-.67*jump*jump,
    sun:.14,height:.211,radius:.059,aperture:.0021,lift};
  return travel(launch,airborne,ease(226.22,226.97,t));
}
