// Match the frame clock in src/time.ts for offline and partial Remotion takes.
import {readFileSync} from 'node:fs';
const load = name => JSON.parse(readFileSync(new URL('../src/data/'+name+'.json',import.meta.url),'utf8'));
const film=load('film');
export const FPS=film.fps;
export const AUDIO_DURATION=load('features').duration;
export const FRAMES=Math.round(FPS*AUDIO_DURATION)+film.tailFrames;
export const DURATION=FRAMES/FPS;
