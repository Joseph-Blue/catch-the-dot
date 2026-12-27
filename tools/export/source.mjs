import {access, constants, stat} from 'node:fs/promises';
import {join, resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {FPS, FRAMES} from '../settings.mjs';

const root = fileURLToPath(new URL('../../', import.meta.url));
const sampleStarts = [70, 117, 210]; // 唱片、弹珠台、落日纸船
const sampleFrames = 48;

async function localChrome() {
  try {
    const {browserExecutable, angleFlags} = await import('../chrome.mjs');
    const path = resolve(browserExecutable);
    if (!(await stat(path)).isFile()) throw new Error(path);
    await access(path, constants.X_OK);
    return {browserExecutable: path, angleFlags};
  } catch (cause) {
    if (cause.code === 'ERR_MODULE_NOT_FOUND') throw cause;
    throw new Error('找不到可运行的 Chrome。请安装 Chrome，或将环境变量 CHROME 设为浏览器可执行文件的完整路径。', {cause});
  }
}

// Only the source-rendering path needs Chrome and Remotion. Keep the same
// bundle for the timing sample and the export, inside this job's scratch dir.
export async function prepareSource(plan, {work, signal, report}) {
  signal.throwIfAborted();
  const {browserExecutable, angleFlags} = await localChrome();
  const [{bundle}, {selectComposition, renderMedia, makeCancelSignal}] = await Promise.all([
    import('@remotion/bundler'), import('@remotion/renderer'),
  ]);

  async function cancellable(run) {
    signal.throwIfAborted();
    const {cancelSignal, cancel} = makeCancelSignal();
    signal.addEventListener('abort', cancel, {once: true});
    try {
      return await run(cancelSignal);
    } finally {
      signal.removeEventListener('abort', cancel);
      signal.throwIfAborted();
    }
  }

  signal.throwIfAborted();
  report('正在打包画面代码和素材…');
  const serveUrl = await bundle({
    entryPoint: join(root, 'src/index.ts'), outDir: join(work, 'bundle'),
    enableCaching: process.env.NO_CACHE !== '1',
  });
  signal.throwIfAborted();
  const id = (plan.source === 'clean' ? 'Clean' : 'MV') + (plan.height === 2160 ? '-4K' : '');
  const shared = {
    serveUrl, browserExecutable, chromeMode: 'chrome-for-testing',
    chromiumOptions: {
      gl: 'angle', enableMultiProcessOnLinux: true,
      flags: {...angleFlags, 'enable-gpu': true, 'disable-gpu-vsync': true, 'disable-frame-rate-limit': true},
    },
    inputProps: {}, logLevel: 'warn', timeoutInMilliseconds: 120_000,
  };
  report('正在检查合成 ' + id + '…');
  const base = await cancellable(cancelSignal => selectComposition({...shared, id, cancelSignal}));
  const step = FPS / plan.fps;
  if (base.fps !== FPS || base.durationInFrames !== FRAMES || !Number.isInteger(step)) {
    throw new Error('合成的时长或帧率与导出设置不符。');
  }
  // Set the actual WebGL canvas size. everyNthFrame keeps the original 60 Hz
  // timeline intact and skips odd-numbered frames when exporting at 30 fps.
  const composition = {...base, width: plan.height * 16 / 9, height: plan.height};
  return async function render(output, trial, progress) {
    // A timing pass can be followed by either a sample or the full film.
    const frames = plan.seconds * plan.fps;
    if (!Number.isInteger(frames) || frames < 1 || frames * step > FRAMES)
      throw new Error('导出时长超出合成范围。');
    const total = trial ? sampleStarts.length * sampleFrames : frames;
    const frameRange = trial
      ? sampleStarts.map(s => [s * FPS, s * FPS + sampleFrames * step - 1])
      : [0, frames * step - 1];
    let drawn = -1;
    await cancellable(cancelSignal => renderMedia({
      ...shared, composition, cancelSignal, outputLocation: output, overwrite: false,
      frameRange, everyNthFrame: step, concurrency: plan.jobs,
      muted: true, codec: 'h264', colorSpace: 'bt709', pixelFormat: 'yuv420p',
      imageFormat: 'jpeg', jpegQuality: 100, crf: plan.crf, gopSize: 2 * plan.fps,
      x264Preset: plan.quality === 'lite' ? 'veryfast' : 'fast',
      ...(plan.maxrate ? {encodingMaxRate: plan.maxrate + 'k', encodingBufferSize: 2 * plan.maxrate + 'k'} : {}),
      onProgress({renderedFrames}) {
        if (!signal.aborted && renderedFrames > drawn) {
          drawn = renderedFrames;
          progress(drawn, total);
        }
      },
    }));
  };
}
