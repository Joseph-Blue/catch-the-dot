// Bundle the page and its renderer at one URL, including in the portable ZIP.
if(typeof document==='undefined')await import('./worker');
else await import('./live');
export {};
