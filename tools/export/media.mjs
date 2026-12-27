import {execFile, spawn} from 'node:child_process';
import {createInterface} from 'node:readline';
import {fileURLToPath} from 'node:url';
import {promisify} from 'node:util';
import {AUDIO_DURATION, FPS} from '../settings.mjs';

const audio = fileURLToPath(new URL('../../public/audio/master.m4a', import.meta.url));
const exec = promisify(execFile);
const timescale = String(FPS * 1000);
const timing = ['-video_track_timescale', timescale, '-movie_timescale', timescale];

// Some distributions ship ffmpeg without libx264. Check the features we
// use before starting a long export, then try Remotion's bundled tools.
async function locate(ffmpeg, ffprobe) {
  const options = {windowsHide: true, timeout: 10000};
  const [encoders, filters] = await Promise.all([
    exec(ffmpeg, ['-hide_banner', '-encoders'], options),
    exec(ffmpeg, ['-hide_banner', '-filters'], options),
    exec(ffprobe, ['-version'], options),
  ]);
  // Remotion's build omits fps. drop_even counts from 1, so it keeps
  // source frames 0, 2, 4… without blending or interlacing.
  const dropEven = /\btinterlace\s+V->V/.test(filters.stdout);
  if (!/\blibx264\b/.test(encoders.stdout) || !/\bscale\s+V->V/.test(filters.stdout) ||
      (!dropEven && !/\bfps\s+V->V/.test(filters.stdout))) {
    throw new Error('FFmpeg 缺少 libx264 或画面缩放、降帧所需的滤镜。');
  }
  return {ffmpeg, ffprobe, halfRate: dropEven ? 'tinterlace=mode=drop_even' : 'fps=30'};
}

async function executables() {
  try {
    return await locate('ffmpeg', 'ffprobe');
  } catch {
    try {
      const {RenderInternals} = await import('@remotion/renderer');
      const binary = type => RenderInternals.getExecutablePath({
        type, binariesDirectory: null, indent: false, logLevel: 'error',
      });
      return await locate(binary('ffmpeg'), binary('ffprobe'));
    } catch (cause) {
      throw new Error('找不到可用的 FFmpeg 和 ffprobe。请安装带 libx264 的 FFmpeg，或运行 npm ci --include=optional 恢复内置工具。', {cause});
    }
  }
}

// These are scratch outputs. Some bundled builds ignore SIGTERM. Stop
// promptly and wait for close so cleanup on Windows can remove the files.
async function run(ffmpeg, args, signal, onFrame) {
  signal?.throwIfAborted();
  const child = spawn(ffmpeg, [
    '-nostdin', '-hide_banner', '-loglevel', 'error', '-xerror', '-n',
    ...(onFrame ? ['-nostats', '-progress', 'pipe:1'] : []), ...args,
  ], {signal, killSignal: 'SIGKILL', windowsHide: true, stdio: ['ignore', 'pipe', 'pipe']});
  let error, stderr = '';
  child.once('error', e => { error = e; });
  child.stderr.setEncoding('utf8').on('data', text => { stderr = (stderr + text).slice(-4096); });
  if (onFrame) {
    const lines = createInterface({input: child.stdout, crlfDelay: Infinity});
    lines.on('line', line => {
      if (line.startsWith('frame=') && !signal?.aborted && !error) {
        try { onFrame(Number(line.slice(6))); }
        catch (cause) { error = cause; child.kill('SIGKILL'); }
      }
    });
  }
  const code = await new Promise(resolve => child.once('close', resolve));
  signal?.throwIfAborted();
  if (error) throw error;
  // With -n, some builds report an existing output on stderr but exit 0.
  if (code !== 0 || stderr.trim()) throw new Error('FFmpeg 处理失败。' + (stderr.trim() || '退出码 ' + code));
}

export async function mediaTools() {
  const {ffmpeg, ffprobe, halfRate} = await executables();

  async function check(file, {height, fps, seconds}) {
    // An interrupted faststart file can still have a complete index. Read
    // the packets too, without decoding every frame of a 4K master.
    const {stdout, stderr} = await exec(ffprobe, [
      '-v', 'error', '-count_packets', '-show_streams', '-of', 'json', file,
    ], {windowsHide: true});
    if (stderr.trim()) throw new Error('视频读取失败。' + stderr.trim());
    const {streams} = JSON.parse(stdout);
    const [video, sound] = streams;
    const frames = String(seconds * fps);
    if (streams.length !== 2 || video.codec_name !== 'h264' || video.pix_fmt !== 'yuv420p' ||
        video.width !== height * 16 / 9 || video.height !== height || video.color_range !== 'tv' ||
        [video.color_space, video.color_transfer, video.color_primaries].some(c => c !== 'bt709')) {
      throw new Error(`画面规格有误，应为 ${height}p H.264、BT.709、YUV 4:2:0。文件 ${file}`);
    }
    if (video.start_pts !== 0 || video.r_frame_rate !== fps + '/1' || video.avg_frame_rate !== fps + '/1' ||
        video.nb_frames !== frames || video.nb_read_packets !== frames || Number(video.duration) !== seconds) {
      throw new Error(`画面时长或帧数有误，应为 ${seconds} 秒、${fps} fps、${frames} 帧。文件 ${file}`);
    }
    // A sample can end inside a 1024-sample AAC packet. Full exports
    // always carry the exact, untrimmed track, including its edit list.
    const samples = Math.round(Math.min(seconds, AUDIO_DURATION) * 48000);
    if (sound.codec_name !== 'aac' || sound.channels !== 2 || sound.sample_rate !== '48000' ||
        sound.start_pts !== 0 || sound.time_base !== '1/48000' || sound.nb_read_packets !== sound.nb_frames ||
        !Number.isInteger(sound.duration_ts) || Math.abs(sound.duration_ts - samples) > (seconds < AUDIO_DURATION ? 1024 : 0)) {
      throw new Error(`音轨规格或时长有误，应为 ${samples / 48000} 秒的 48 kHz 双声道 AAC。文件 ${file}`);
    }
    return true;
  }

  async function transcode(master, output, plan, signal, progress) {
    const {height, fps, seconds, crf, maxrate, jobs, quality} = plan;
    const frames = seconds * fps;
    const filters = [
      ...(fps === 30 ? [halfRate] : []),
      `scale=-2:${height}:flags=lanczos+accurate_rnd`,
    ];
    let done = -1;
    await run(ffmpeg, [
      '-threads', String(jobs), '-i', master, '-map', '0:v:0', '-an',
      '-filter_threads', String(jobs), '-vf', filters.join(','), '-frames:v', String(frames),
      '-c:v', 'libx264', '-threads:v', String(jobs), '-preset', quality === 'lite' ? 'veryfast' : 'fast',
      '-crf', String(crf), '-profile:v', 'high', '-pix_fmt', 'yuv420p', '-g', String(2 * fps),
      ...(maxrate ? ['-maxrate', maxrate + 'k', '-bufsize', 2 * maxrate + 'k'] : []),
      '-color_range', 'tv', '-colorspace', 'bt709', '-color_trc', 'bt709', '-color_primaries', 'bt709',
      ...timing, '-f', 'mp4', output,
    ], signal, n => {
      if (n > done) { done = n; progress?.(done, frames); }
    });
    if (done !== frames) throw new Error(`仅转码了 ${done} 帧，应为 ${frames} 帧。请检查原片是否完整。`);
  }

  async function mux(silent, output, {seconds}, signal) {
    await run(ffmpeg, [
      '-i', silent, ...(seconds < AUDIO_DURATION ? ['-t', String(seconds)] : []), '-i', audio,
      '-map', '0:v:0', '-map', '1:a:0', '-c', 'copy', '-metadata', 'title=稳稳地接住你',
      '-metadata:s:a:0', 'language=zho', ...timing, '-movflags', '+faststart', '-f', 'mp4', output,
    ], signal);
  }

  return {check, transcode, mux};
}
