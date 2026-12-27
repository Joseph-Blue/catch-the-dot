// The page loads this module only for real-time playback. Preview workers
// start at the same URL via import.meta.url in preview.ts.
if(typeof document==='undefined')await import('./worker');
export {createPreview} from './preview';
