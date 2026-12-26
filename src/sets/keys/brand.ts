import blossom from '../../data/blossom.json';

// Both official mono marks use the same path and square clear space.
// The hardware, speech badge and yellow tab use different screen ratios.
export function mark(c:CanvasRenderingContext2D,size:number,color:'black'|'white'){
 c.save();
 c.scale(size/blossom.size,size/blossom.size);
 c.fillStyle=color;
 c.fill(new Path2D(blossom.path));
 c.restore();
}
