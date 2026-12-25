import type {emotion} from '../sets/emotion';
export type Pose=ReturnType<typeof emotion>;
// Apply the acting cues in-place on top of the natural blinks.
export type Act=(p:Pose,b:number,t:number)=>void;
