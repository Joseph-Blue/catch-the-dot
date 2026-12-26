// Local capture and QA use installed Chrome. Preview itself needs no automation.
import puppeteer from 'puppeteer-core';

export const browserExecutable=process.env.CHROME || await puppeteer.executablePath('chrome');
// Keep the existing desktop GL setup on Linux. Let ANGLE select its native
// backend on Windows and macOS instead of forcing OpenGL on those platforms.
export const angleFlags=process.platform==='linux'?{'use-angle':'gl'}:{};
export const gpuArgs=[
  '--disable-dev-shm-usage','--use-gl=angle',
  ...Object.entries(angleFlags).map(([key,value])=>'--'+key+'='+value),
  '--ignore-gpu-blocklist','--enable-gpu',
];
