import type { Act } from './pose';
import { smooth } from '../time';

// The seal looks back from the waves while the title is open.
// Its final close-up starts at 67.15 and the lens fills before 68.
export const act: Act = (p,b) => {
  const hold = (a:number,inEnd:number,outStart:number,z:number) =>
    smooth(a,inEnd,b) - smooth(outStart,z,b);

  // Follow the first ivory letter up and left as the curtain parts.
  const peek = hold(56.04,56.44,57.23,57.65);
  const sink = hold(56.53,56.89,57.15,57.54);
  // The envelope rises. Look up at the last letter, then meet the audience.
  const read = hold(64.34,64.88,65.52,65.88);
  const catchEye = hold(65.54,65.88,66.31,66.64);
  const dip = hold(66.23,66.51,66.54,66.84);
  const jump = hold(66.55,66.93,67.04,67.37);
  // A bright, open stare breaks into two happy crescents at the camera.
  const beam = hold(67.00,67.29,67.71,67.985);
  p.x = -.54*peek + .39*read;
  p.y = .76*peek + .65*read - .25*dip + .08*jump;
  p.tilt = -.16*peek - .19*read + .26*dip;
  p.stretch = 1 + .053*sink - .084*dip + .082*jump - .038*beam;
  p.glint = 1 + .21*peek + .18*read + .42*catchEye + .48*jump;
  p.open *= 1 + .18*peek + .12*read + .16*catchEye - .53*dip + .23*jump;
  // Read the last glyph from the right, nod, then duck behind the wave.
  const wave=hold(59.14,59.8,61.02,61.56);
  const nod=hold(61.09,61.36,61.74,62.30);
  p.x-=.81*wave;
  p.y+=.47*wave-.32*hold(62.9,63.15,63.42,63.8);
  p.glint+=.16*wave;
  p.smile=Math.max(nod,beam);
};
