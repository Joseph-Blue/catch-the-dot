import type {WebGLRenderer} from 'three';

// A preview and an encoder can run in the same page. Keep caches and
// eager/lazy setup local to the renderer that owns the WebGL resources.
const previews=new WeakSet<WebGLRenderer>();
export const markPreview=(renderer:WebGLRenderer)=>previews.add(renderer);
export const isPreview=(renderer:WebGLRenderer)=>previews.has(renderer);

// Texture sheets use only the shared Canvas 2D API, never DOM layout.
export function makeCanvas():HTMLCanvasElement{
 return typeof document==='undefined'
  ? new OffscreenCanvas(1,1) as unknown as HTMLCanvasElement
  : document.createElement('canvas');
}
