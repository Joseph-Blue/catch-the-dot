import * as T from 'three';
import {
  type Studio, type Material, TAU, PI, box, cylinder, dome, group, mesh, ring,
  tube, turn, weld, sin, cos, frac, exp, paint,
} from '../vinyl/studio';

const radial=(parent:T.Group,a:number,r:number,y:number)=>{
  const q=group(parent,r*sin(a),y,r*cos(a));
  q.rotation.y=a;
  return q;
};

// Teeth and web are cut from one piece, leaving six open windows in the wheel.
function escapement(n:number){
  const r=.041*n, outline=new T.Shape();
  let first=true;
  for(let i=0;i<n;i++){
    for(const [offset,dr] of [[-.47,-.056],[-.29,-.056],[-.15,.044],[.15,.044],[.29,-.056]]){
      const a=TAU*(i+offset)/n, x=(r+dr)*cos(a), y=(r+dr)*sin(a);
      if(first)outline.moveTo(x,y);
      else outline.lineTo(x,y);
      first=false;
    }
  }
  outline.closePath();
  for(let i=0;i<6;i++){
    const hole=new T.Path(),a=i*TAU/6;
    hole.absarc(0,0,r*.71,a+.09,a+TAU/6-.09);
    hole.absarc(0,0,r*.36,a+TAU/6-.18,a+.18,true);
    hole.closePath();outline.holes.push(hole);
  }
  return new T.ExtrudeGeometry(outline,{depth:.117,curveSegments:8,bevelThickness:.012,bevelSize:.009,bevelSegments:1}).translate(0,0,-.0585);
}

export function makeDrive(s:Studio,g:T.Group){
  const {ivory,ultramarine,chrome,gold,brass,lacquer,ebony,canary,bright}=s;
  const body=group(g), trim=group(g);
  const pearl=paint('#fff7eb',.39,.08);pearl.emissive.set('#766957');
  const bronze=paint('#ffba31',.234,.79);bronze.emissive.set('#734009');
  const anim:((t:number)=>void)[]=[];
  // Turned enamel case, with copper slip rings and small marquee bulbs.
  turn(body,ultramarine,0,0,[[0,.128],[4.42,.128],[4.61,.01],[4.69,.05],[5.16,.12],[5.31,.22],[5.31,.35],[5.17,.47],[0,.47]],152);
  // The underside is a shallow second platter, visible during the vertical reveal.
  cylinder(body,ebony,[0,.106,0],4.394,.037,120);
  cylinder(body,pearl,[0,.071,0],1.44,.044,80);
  cylinder(body,lacquer,[0,.049,0],.54,.044,48);
  for(const r of [.58,1.36,1.56,4.25])ring(body,gold,[0,.074,0],r,.042,96,8);
  for(let i=0;i<40;i++){
    const p=radial(trim,TAU*i/40,3.81,.072);
    box(p,i%5===0?bronze:pearl,[0,0,0],[.066,.056,i%5===0?.69:.245],0);
  }
  for(const [r,y,w] of [[4.72,.067,.056],[5.23,.189,.075],[5.27,.395,.062],[5.06,.471,.043],[3.69,.478,.047]]){
    ring(body,gold,[0,y,0],r,w,132);
  }
  cylinder(body,ebony,[0,.482,0],4.89,.029,132);
  cylinder(body,ultramarine,[0,1.35,0],2.9,1.72,96);
  ring(body,lacquer,[0,2.288,0],4.71,.108,132);
  cylinder(body,ultramarine,[0,2.386,0],4.83,.156,132);
  ring(body,gold,[0,2.39,0],4.861,.084,144);
  ring(body,pearl,[0,2.47,0],4.73,.03,144);
  for(let i=0;i<80;i++){
    const a=i*TAU/80;
    dome(trim,i%4===0?lacquer:bright,[5.312*sin(a),.292,5.312*cos(a)],i%4===0?.11:.063,10);
  }
  for(let i=0;i<16;i++){
    const p=radial(body,i*TAU/16,3.16,.495);
    cylinder(p,chrome,[0,.91,0],.133,1.81,12);
    for(const y of [.12,1.69])cylinder(p,brass,[0,y,0],.21,.24,16);
    box(p,brass,[0,1.765,.57],[.192,.074,1.19],0);
  }
  for(let i=0;i<3;i++)ring(body,brass,[0,.8+.54*i,0],2.91,.075,96);
  weld(trim);

  // Pinned drum. Each comb tongue springs back on its corresponding pin.
  const drum=group(g,0,1.455,4.225);
  const axle=(p:T.Group,m:Material,x:number,h:number,r:number)=>cylinder(p,m,[x,0,0],r,h,48).rotateZ(PI/2);
  axle(drum,bronze,0,3.18,.637);
  axle(drum,chrome,0,3.89,.146);
  for(const sign of [-1,1]){
    axle(drum,lacquer,sign*1.562,.17,.685);
    axle(drum,gold,sign*1.667,.11,.709);
    axle(drum,ultramarine,sign*1.761,.095,.556);
    box(body,brass,[sign*1.885,.975,4.225],[.15,1.041,.416],.064);
    for(let i=0;i<8;i++){
      dome(drum,bright,[sign*1.818,.432*sin(i*PI/4),.432*cos(i*PI/4)],.043,8);
    }
  }
  const bed=group(body,0,.596,4.966);
  box(bed,lacquer,[0,0,0],[3.104,.213,.296],.055);
  box(bed,gold,[0,.08,.127],[3.051,.071,.076],.026);
  for(let i=0;i<15;i++){
    const x=.195*(i-7);
    ring(drum,brass,[x-.086,0,0],.637,.013,32,6).rotation.z=PI/2;
    const phase=((i*7+Math.floor(i/4))%12)/12;
    for(let j=0;j<5;j++){
      const pin=group(drum,x);pin.rotation.x=(j+phase)*TAU/5;
      cylinder(pin,chrome,[0,0,.674],.038,.118,8).rotation.x=PI/2;
    }
    const tongue=group(g,x,.679,4.983);
    box(tongue,i%3===0?canary:pearl,[0,.377,0],[.148,.776,.066],.019,1);
    dome(body,chrome,[x,.59,5.122],.036,8);
    anim.push(t=>{
      const gap=frac(t+phase);
      tongue.rotation.x=-.061+.21*exp(-5.93*gap)*cos(gap*12.8);
    });
  }
  weld(drum);anim.push(t=>{drum.rotation.x=t*TAU/5;});

  // Two stepped trains straddle the barrel. Opposite wheel speeds use the tooth ratio.
  const gears=[escapement(18),escapement(12)];
  for(const dir of [-1,1]){
    const flank=radial(g,dir*.789,4.333,1.379);
    const support=radial(body,dir*.789,4.333,1.379);
    for(const x of [-.965,.965]){
      cylinder(support,brass,[x,-.686,0],.089,.386,16);
      cylinder(support,chrome,[x,-.857,0],.141,.055,16);
    }
    box(support,ultramarine,[0,0,.042],[2.77,1.286,.251],.113);
    for(const n of [0,1]){
      const x=dir*(n===0?-.497:.733);
      const gear=group(flank,x,0,.421);
      mesh(gear,gears[n]!,n===0?bronze:chrome);
      const radius=n===0?.738:.492;
      ring(gear,gold,[0,0,.075],radius*.774,.018,48,6).rotation.x=PI/2;
      cylinder(gear,brass,[0,0,-.074],.136,.441,20).rotation.x=PI/2;
      cylinder(gear,lacquer,[0,0,.141],.102,.115,20).rotation.x=PI/2;
      box(gear,pearl,[0,0,.205],[.139,.027,.022],0);
      anim.push(t=>{gear.rotation.z=dir*t*TAU*(n===0?-.2:.3)+(n===0?0:PI/12);});
    }
    // Twin winding keys with counter-rotating, figure-eight handles.
    const carrier=radial(body,dir*PI/2,3.938,1.36);
    box(carrier,brass,[0,-.742,0],[1.018,.282,1.221],.048,1);
    cylinder(carrier,ultramarine,[0,0,0],.816,1.543,60).rotation.x=PI/2;
    for(const z of [.55,.775]){
      ring(carrier,gold,[0,0,z],.789,.058,64).rotation.x=PI/2;
    }
    cylinder(carrier,lacquer,[0,0,.81],.64,.067,52).rotation.x=PI/2;
    const wheel=radial(g,dir*PI/2,4.81,1.36);
    cylinder(wheel,chrome,[0,0,.136],.175,.452,24).rotation.x=PI/2;
    for(const sign of [-1,1])ring(wheel,bronze,[sign*.438,0,.386],.393,.113,40).rotation.x=PI/2;
    box(wheel,bronze,[0,0,.386],[.38,.52,.16],.077,2);
    dome(wheel,lacquer,[0,0,.486],.131,20);
    weld(wheel);
    anim.push(t=>{wheel.rotation.z=dir*(t*.94+.26*sin(PI*t));});
  }
  // A wave of spring-loaded jacks follows the last teeth around the back.
  for(let i=-5;i<=5;i++){
    const a=PI+i*.194;
    const seat=radial(body,a,4.416,.492);
    cylinder(seat,ivory,[0,.239,0],.313,.489,24);
    cylinder(seat,brass,[0,.432,0],.346,.127,24);
    cylinder(seat,chrome,[0,.875,0],.115,1.496,16);
    const cam=radial(g,a,4.416,1.708);
    cylinder(cam,i%2===0?lacquer:ultramarine,[0,0,0],.336,.389,24);
    cylinder(cam,gold,[0,.19,0],.358,.106,28);
    dome(cam,bright,[0,0,.346],.081,10);
    const coil=radial(g,a,4.416,.981);
    tube(coil,bronze,Array.from({length:65},(_,j)=>[.235*sin(j*PI/8),j/64,.235*cos(j*PI/8)]),.031,64,7);
    anim.push(t=>{
      cam.position.y=1.655+.302*cos(t*PI+i*.83);
      coil.scale.y=cam.position.y-1.165;
    });
  }
  weld(body);
  return (b:number)=>{
    const t=b-624;
    trim.rotation.y=-t*.234;
    for(const advance of anim)advance(t);
  };
}
