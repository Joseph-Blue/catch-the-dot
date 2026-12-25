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
export type SetInstance = {overlay?:(ctx:CanvasRenderingContext2D,state:FrameState)=>void; draw(state: FrameState): void; dispose(): void};
export type SetFactory = (renderer: THREE.WebGLRenderer) => SetInstance;
