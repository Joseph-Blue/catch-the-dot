// Match the frame clock in src/time.ts for offline and partial Remotion takes.
import {readFileSync} from 'node:fs';
const load = name => JSON.parse(readFileSync(new URL('../src/data/'+name+'.json',import.meta.url),'utf8'));
export const FPS=load('film').fps;
export const DURATION=load('features').duration;
export const FRAMES=Math.round(FPS*DURATION);
