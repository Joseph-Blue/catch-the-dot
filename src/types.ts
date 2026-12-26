import type * as THREE from 'three';

export interface FrameState {
  captions?: boolean;
  t: number;
  local: number;
  duration: number;
  u: number;
  beat: number;
  bpm: number;
  kick: number;
  high: number;
  energy: number;
  section: string;
  aspect: number;
  width: number;
  height: number;
}
// Live view behind the moving stage, with the soloist's position in NDC.
export type Orchestra = {image:THREE.Texture; rotation:THREE.Quaternion; x:number; y:number; rx:number; ry:number};
export type SetInstance = {
  overlay?:(ctx:CanvasRenderingContext2D,state:FrameState)=>void;
  orchestra?:(state:FrameState)=>Orchestra;
  draw(state:FrameState,rear?:Orchestra):void;
  dispose():void;
};
export type SetFactory = (renderer: THREE.WebGLRenderer) => SetInstance;
