import * as T from 'three';
import data from '../../data/foil.json';

// Same Noto Sans CJK SC Black outlines and 1000-unit em as the opening credits.
const glyphs=data as Record<string,{width:number,path:(number|string)[][]}>;
const finishes=[
 ['#ffb416','#fffddf','#c74b15'],
 ['#ff769c','#fff0fb','#ad2256'],
 ['#39deda','#efffff','#1441ac'],
];

/** A single two-unit-wide casting. The caller moves the entire word inside its film. */
export function foil(parent:T.Group,label:string,tint:number):T.Group{
 const root=new T.Group();
 parent.add(root);
 const shapes:T.Shape[]=[];
 // Keep the qualification above the amount; at six characters a single
 // row would make the counters disappear on smaller bubbles.
 const stacked=label.endsWith('千亿美元')&&label.length>4;
 for(const ch of label)if(!glyphs[ch])throw new Error('Missing foil glyph '+ch);
 const rows=stacked?[label.slice(0,-4),label.slice(-4)]:[label];
 rows.forEach((row,i)=>{
  const qualifier=stacked&&i===0;
  const size=qualifier ? .76 : 1,base=qualifier ? .96 : 0;
  let cursor=-.5*size*([...row].reduce((sum,ch)=>sum+glyphs[ch].width*.001+.037,0)-.037);
  for(const ch of row){
   const letter=glyphs[ch];
   const outline=new T.ShapePath();
   const x=(u:number)=>cursor+u*.001*size,y=(v:number)=>(v*.001-.378)*size+base;
   for(const [action,...args] of letter.path){
    const n=args as number[];
    if(action==='M')outline.moveTo(x(n[0]),y(n[1]));
    else if(action==='L')outline.lineTo(x(n[0]),y(n[1]));
    else if(action==='C'&&n.length===6)outline.bezierCurveTo(
     x(n[0]),y(n[1]),x(n[2]),y(n[3]),x(n[4]),y(n[5]));
    else outline.currentPath?.closePath();
   }
   if(letter.path.length)shapes.push(...outline.toShapes());
   cursor+=size*(letter.width*.001+.037);
  }
 });
 const geo=new T.ExtrudeGeometry(shapes,{depth:.138,steps:1,curveSegments:5,
  bevelSize:.006,bevelThickness:.011,bevelSegments:2});
 const [foot,top,side]=finishes[tint].map(c=>new T.Color(c));
 const pos=geo.attributes.position;
 const colors=new T.BufferAttribute(new Float32Array(pos.count*3),3);
 const c=new T.Color();
 // A slight rear offset keeps a sliver of lacquer visible even head-on.
 for(let i=0;i<pos.count;i++){
  const h=pos.getY(i),z=pos.getZ(i);
  c.lerpColors(foot,top,T.MathUtils.smoothstep(stacked&&h>.54?h-.87:h,-.38,.34));
  if(z<.138)c.copy(side).multiplyScalar(.72);
  else if(z<.148)c.lerp(top,.67).multiplyScalar(1.45);
  else c.multiplyScalar(1.65);
  colors.setXYZ(i,c.r,c.g,c.b);
  pos.setXYZ(i,pos.getX(i)+.053*h+.095*z,h+.305*z,z);
 }
 geo.setAttribute('color',colors);
 geo.computeVertexNormals();
 geo.center();
 const scale=2/(geo.boundingBox!.max.x-geo.boundingBox!.min.x);
 geo.scale(scale,scale,scale);
 const face=new T.MeshStandardMaterial({vertexColors:true,roughness:.235,metalness:.25,
  emissive:foot,emissiveIntensity:.075});
 root.add(new T.Mesh(geo,face));
 return root;
}
