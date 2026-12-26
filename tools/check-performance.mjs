// Exercise the production poses and Three.js geometry without WebGL or frame files.
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
import {build} from 'esbuild';
import {Path2D,createCanvas} from '@napi-rs/canvas';

const {outputFiles} = await build({
  stdin: {resolveDir: fileURLToPath(new URL('../', import.meta.url)), contents: `
    export {FPS, beatAt, beatTime, frameState, lyrics} from './src/time';
    export {shakeEcho} from './src/sets/reprise/echo';
    export {choir} from './src/sets/afterglow/choir';
    export {approachSeat} from './src/sets/launch/fold';
    export {descent, shore} from './src/sets/afterglow/shore';
    export {carousel} from './src/sets/coda/armillary';
    export {Object3D} from 'three';
    export {mkKeyboard, TypeCase} from './src/sets/keys/type';
    export {response, typing} from './src/sets/keys/response';
    export {makeDrums} from './src/sets/vinyl/drums';
    export {fillClock, stabs} from './src/sets/vinyl/fill';
    export {Studio} from './src/sets/vinyl/studio';
    export {cast} from './src/acting/eyes';
    export {Scene, PerspectiveCamera, MeshStandardMaterial, Vector3} from 'three';
  `},
  platform: 'node', format: 'esm', bundle: true, write: false,
});
const source = Buffer.from(outputFiles[0].contents).toString('base64');
const {FPS, beatAt, beatTime, frameState, lyrics, shakeEcho, choir, mkKeyboard, TypeCase, response, typing, Studio, cast,
  makeDrums, fillClock, stabs, Scene, PerspectiveCamera, MeshStandardMaterial, Vector3,
  approachSeat, descent, shore, carousel, Object3D} =
  await import('data:text/javascript;base64,' + source)
  .catch(err => { throw new Error('Cannot load performance score: ' + err.message); });

// Replay alternating ends of the same interval, including repeated shadow passes.
function replay(from, to, sample) {
  const first = Math.floor(from*FPS), last = Math.ceil(to*FPS);
  const frames = Array.from({length: last-first+1}, (_, i) => sample((first+i)/FPS));
  for (let i = 0; i < frames.length; i++) {
    const j = i%2 ? (i-1)/2 : frames.length-1-i/2;
    const t = (first+j)/FPS;
    assert.deepEqual(sample(t), frames[j], sample.name + ' seek at ' + t);
    if (i%10 === 0) assert.deepEqual(sample(t), frames[j], sample.name + ' repeat at ' + t);
  }
  return frames;
}

// Project the centre of the unshaken shot in 1080p pixels. A push-in or
// zoom would change the camera position or lens even at a stationary centre.
const camera = new PerspectiveCamera(43, 16/9);
camera.position.set(0, 0, 25.83);
const projection = camera.projectionMatrix.clone();
function echo(t) {
  camera.quaternion.identity();
  shakeEcho(camera, beatAt(t));
  camera.updateMatrixWorld();
  assert.deepEqual(camera.position.toArray(), [0, 0, 25.83], 'Dolly at ' + t);
  assert(camera.fov === 43 && camera.zoom === 1 && camera.projectionMatrix.equals(projection), 'Zoom at ' + t);
  const p = new Vector3().project(camera);
  return [960*p.x, -540*p.y];
}
const from = beatTime(383.75), start = Math.floor(from*FPS);
const frames = replay(from, beatTime(400.1), echo);
const peaks = frames.flatMap(([,y],i) =>
  y > 3 && y > frames[i-1]?.[1] && y >= frames[i+1]?.[1] ? [start+i] : []);
assert.equal(peaks.length, 32, 'Echo attack count');
for (const b of [383.85, 400]) assert.equal(Math.hypot(...echo(beatTime(b))), 0, 'Echo spill at beat ' + b);
// Sample strength on the exact beat. At the fastest subdivision a sampled
// peak can fall half a frame late and look weaker than its predecessor.
let previous = 0;
for (const [i, frame] of peaks.entries()) {
  const beat = i < 8 ? 384+i : i < 16 ? 392+(i-8)/2 : 396+(i-16)/4;
  const at = beatTime(beat), strength = Math.hypot(...echo(at));
  assert(Math.abs(frame-at*FPS) <= 1, 'Off-beat echo at ' + beat);
  assert(strength > previous && strength < 32, 'Echo strength at ' + beat);
  assert(echo(beatTime(beat+.14))[1] < -1, 'Missing recoil at ' + beat);
  previous = strength;
}
assert(previous > 25, 'Weak final echo');

const {sing, uniforms: {choirMotion, choirVoice}} = choir();
function passengers(t) {
  sing(beatAt(t));
  return [...choirMotion.value.toArray(), ...choirVoice.value.toArray()];
}
replay(235.3, 239, passengers);
for (const t of [235.4, 238.92]) assert.deepEqual(passengers(t), Array(8).fill(0), 'Choir spill at ' + t);
for (const t of [235.46, 238.84]) {
  const [gate] = passengers(t);
  assert(gate > .1 && gate < .9, 'Choir fade at ' + t);
}
for (let beat = 576; beat < 584; beat++) {
  const [gate, sway] = passengers(beatTime(beat));
  assert(gate === 1 && sway*(beat%2 ? 1 : -1) > .5, 'Choir sway at beat ' + beat);
}
const lines = lyrics.slice(73, 76);
assert.equal(lines.flatMap(l => l.words).length, 17, 'Choir syllable count');
for (const {words, e} of lines) for (const [i, [at, glyph]] of words.entries()) {
  const end = words[i+1]?.[0] ?? e;
  const onset = passengers(at);
  const [, , , spring, jaw, width] = passengers(at+Math.min(.08, (end-at)*.44));
  const cue = glyph + ' at ' + at;
  assert(onset[3] < 0 && spring > .08, 'Missing downstroke or bounce on ' + cue);
  assert(jaw > .45 && jaw > onset[4] && jaw > passengers(end-.013)[4] && width > .6, 'Vowel on ' + cue);
  if (glyph === '不') assert(onset[4] < .1, 'Open lips on ' + cue);
}

// Skip environment baking. Keep the real keyboard,
// key faces and the same eye-driven deformation used in Studio.draw().
globalThis.Path2D = Path2D;
globalThis.document = {createElement: () => createCanvas(1,1)};
const studio = Object.assign(Object.create(Studio.prototype), {
  world: new Scene(), camera, uniforms: {blur: {}, rush: {}, focal: {}},
});
for (const name of ['ivory','canary','ebony','steel','chrome','lacquer','dotPaint','gold','brass','ultramarine','bright'])
  studio[name] = new MeshStandardMaterial();
const eyes = cast(studio.dotPaint), board = mkKeyboard(studio);
const ball = board.stage.children.find(o => o.material === studio.dotPaint);
const words = ['?', 'R', 'M', '发送'];
const caps = words.map(word => board.keys.find(k => k.word === word).g);
function keyboard(t) {
  const f = frameState(t, 1920, 1080);
  board.draw(f.beat, f.kick, t);
  eyes.apply(studio.world, camera, f);
  const {x,y,z} = ball.position;
  const bottom = z - ball.geometry.parameters.radius*ball.scale.z;
  eyes.restore();
  return {x,y,bottom, caps: caps.map(g => g.position.toArray())};
}
const strokes = replay(0, beatTime(3.06), keyboard);
const travel = [-.446, .554, 1.642, 2.73].map((beat, i) => {
  const cap = caps[i], face = cap.children.find(o => o.geometry?.type === 'PlaneGeometry');
  assert.equal(face.position.z, .62, words[i] + ' surface');
  const heights = strokes.map(f => f.caps[i][2]), peak = Math.min(...heights);
  assert(Math.abs(heights[Math.ceil(beatTime(beat)*FPS)]-peak) < 1e-6, words[i] + ' stroke timing');
  for (let frame = Math.ceil(beatTime(beat-.08)*FPS); frame <= beatTime(beat+.12)*FPS; frame++) {
    const {x,y,bottom,caps} = strokes[frame], [cx,cy,cz] = caps[i];
    const cue = words[i] + ' at frame ' + frame;
    assert(Math.abs(x-cx) < face.geometry.parameters.width/2 &&
      Math.abs(y-cy) < face.geometry.parameters.height/2, 'Missed ' + cue);
    assert(Math.abs(bottom-cz-.62) < 1e-6, 'Ball gap on ' + cue);
  }
  return heights[0]-peak;
});
assert(travel.every((d,i) => d > (travel[i-1] ?? .25)) && travel[3] > .4, 'Key travel ' + travel);

// Hand off from the rotating reply board to the signal lights in the air.
// Measure the projected radius after the same deformation as the real take.
board.stage.visible = false;
const reply = response(studio, new TypeCase()), lights = typing(studio);
const jumper = lights.stage.children.find(o => o.material === studio.dotPaint);
function firstJump(t) {
  const f = frameState(t,1920,1080);
  reply.stage.visible = f.beat < 8.62;
  lights.stage.visible = f.beat > 8.12;
  if (lights.stage.visible) lights.draw(f);
  if (reply.stage.visible) reply.draw(f);
  const hero = reply.stage.visible ? reply.ball : jumper;
  assert(hero.visible && !(jumper.visible && lights.stage.visible && reply.stage.visible), 'Expected one red dot');
  eyes.apply(studio.world,camera,f);
  const pos = hero.getWorldPosition(new Vector3()).applyMatrix4(camera.matrixWorldInverse);
  const size = hero.geometry.parameters.radius*hero.scale.y*camera.projectionMatrix.elements[5]/-pos.z;
  const {x,y} = pos.applyMatrix4(camera.projectionMatrix);
  eyes.restore();
  return {x,y,size};
}
const arc = replay(beatTime(8.08),beatTime(9),firstJump);
for (const [i, {x,y,size}] of arc.entries()) {
  assert(size > .075 && size < .35 && Math.abs(y)+size < 1, 'Unframed first jump at sample '+i);
  if (!i) continue;
  const last = arc[i-1];
  assert(Math.hypot(960*(x-last.x),540*(y-last.y)) < 90 &&
    Math.abs(size-last.size) < .05, 'Sudden close-up before the red lamp at sample '+i);
}
console.log('First jump, peak height as a fraction of frame', Math.max(...arc.map(p => p.size)).toFixed(3));
reply.stage.visible = lights.stage.visible = false;

// The master's measured brass onsets are independent of the animation clock.
const onsets = [93.9405, 94.3495, 94.5555];
assert.deepEqual(stabs, [228.5, 229.5, 230]);
for (const [i, b] of [227, ...stabs, 231].entries()) {
  const h = 1e-5, clock = fillClock(b);
  assert.equal(clock, 227+i, 'Drum alignment at ' + b);
  const before = (clock-fillClock(b-h))/h, after = (fillClock(b+h)-clock)/h;
  assert(Math.abs(after-before) < .001, 'Angular velocity jump at ' + b);
}
const {base, draw, dot} = makeDrums(studio);
base.visible = true;
const heads = [];
base.traverse(o => {
  if (o.geometry?.type === 'CircleGeometry' && o.geometry.parameters.radius > 1) heads.push(o);
});
assert.equal(heads.length, 10, 'Drum heads');
const wheel = heads[0].parent.parent.parent; // skin → snare → mount → carousel
function drums(t) {
  const f = frameState(t, 1920, 1080);
  draw(f, f.beat < 228 ? 'bird' : 'paper', f.beat%4/4);
  const clock = -wheel.rotation.y*heads.length/(2*Math.PI);
  assert(Math.abs(clock-fillClock(f.beat)) < 1e-6, 'Carousel angle at ' + t);
  const head = Math.round(clock)%heads.length, top = heads[head].getWorldPosition(new Vector3());
  eyes.apply(studio.world, camera, f);
  const {x,y,z} = dot.getWorldPosition(new Vector3()), stretch = dot.scale.y;
  const gap = y - dot.geometry.parameters.radius*stretch - top.y;
  eyes.restore();
  return {clock, head, gap, stretch, visible: dot.visible, miss: Math.hypot(x-top.x, z-top.z)};
}
const spin = replay(beatTime(226.9), beatTime(231.2), drums);
for (let i = 1; i < spin.length; i++) {
  const step = spin[i].clock-spin[i-1].clock;
  assert(step >= 0 && step*FPS < 6, 'Reversed or skipped drum at sample ' + i);
}
let squash = 1;
for (const [i,b] of stabs.entries()) {
  const t = beatTime(b), frame = Math.round(t*FPS), strike = drums(t);
  assert(Math.abs(t-onsets[i]) < .003, 'Brass onset at ' + b);
  assert(frameState(t+.02,1920,1080).high-frameState(t-.01,1920,1080).high > .45, 'No recorded attack at ' + b);
  assert(strike.miss < 1e-6 && strike.stretch < squash, 'Drum centre or squash at ' + b);
  squash = strike.stretch;
  for (const hit of [strike, drums(frame/FPS)]) {
    assert(hit.visible && hit.head === (8+i)%10 && hit.miss < .1, 'Missed drum at frame ' + frame);
    assert(Math.abs(hit.gap) < 1e-6, 'Ball off the drum skin at frame ' + frame);
  }
  const jump = drums(beatTime(b+.14)), rise = drums(beatTime(b+.24));
  assert(jump.visible && rise.visible && jump.gap > .4 && rise.gap > 1 && rise.gap > jump.gap, 'No takeoff at ' + b);
}
for (const b of [228,229]) assert(drums(beatTime(b)).gap > 1.5, 'Extra strike at ' + b);
assert(!spin.at(-1).visible && spin.at(-1).head === 1 && fillClock(231.2) === 231, 'White drum handoff');
console.log(`At ${FPS} fps: ${peaks.length} echoes, fixed lens, ${lines.flatMap(l => l.words).length} syllables, 8 sways, ` +
  `key travel ${travel.map(d => d.toFixed(3)).join('/')}, drum hits at frames ${stabs.map(b => Math.round(beatTime(b)*FPS)).join('/')}. Seek OK.`);

// Test the camera path independently of the water noise. A stationary sky
// and its mirror should track together across the two splashes and the cut.
const seaCam = new PerspectiveCamera(42, 16/9), ruby = new Object3D();
const seat = new Vector3(-.644,.81,.037), mast = new Vector3(0,.58,0);
function sunset(t) {
  const b = beatAt(t);
  const shot = b < 496 ? descent(t,b,mast,seat) : shore(t,seat);
  const {aim, yaw, tilt, range, fov, x, y, roll, sun, height, radius} = shot;
  const horizontal = Math.cos(tilt)*range;
  seaCam.position.set(Math.sin(yaw)*horizontal, Math.sin(tilt)*range, Math.cos(yaw)*horizontal).add(aim);
  seaCam.lookAt(aim);
  seaCam.rotateZ(roll);
  seaCam.fov = fov;
  seaCam.setViewOffset(1920,1080,(.5-x)*1920,(.5-y)*1080,1920,1080);
  seaCam.updateMatrixWorld();
  const disk = side => {
    const normal = new Vector3(Math.sin(sun),side*height,-Math.cos(sun));
    const p = normal.add(seaCam.position).project(seaCam);
    return [(1+p.x)*960,(1-p.y)*540];
  };
  approachSeat(ruby,seat,seat,b);
  const bottom = ruby.position.clone().addScaledVector(new Vector3(0,-1,0),ruby.scale.y).project(seaCam);
  return {
    solar: [sun,height,radius], sky: disk(1), mirror: disk(-1),
    visible: ruby.visible, bottom: (1-bottom.y)*540, scale: ruby.scale.y,
    gap: ruby.position.distanceTo(seat),
  };
}
const descentFrames = replay(beatTime(480),beatTime(497),sunset);
const entry = descentFrames.findIndex(frame => frame.visible);
assert(entry > 0 && descentFrames[entry].bottom < -50, 'Passenger appears inside the frame');
assert(descentFrames.some(frame => frame.visible && frame.bottom > 200), 'No passenger in the shot');
assert(sunset(beatTime(492)).gap < 1e-6, 'Missed seat');
let glintShift = 0;
for (const [i, frame] of descentFrames.entries()) {
  assert.deepEqual(frame.solar,descentFrames[0].solar,'Moving light at sample ' + i);
  assert.equal(frame.scale,.397,'Passenger scaled on arrival');
  if (!i) continue;
  for (const field of ['sky','mirror']) {
    const [x,y] = frame[field], [px,py] = descentFrames[i-1][field];
    glintShift = Math.max(glintShift,Math.hypot(x-px,y-py));
  }
}
assert(glintShift < 7, 'Discontinuous sunset or reflection, px/frame = ' + glintShift);
console.log('Sun and mirror across both splashes and the portrait, maximum px/frame',glintShift.toFixed(2));

// The boat should pass the centreline at full compression. Check the
// actual moving platform, not just the angle of its parent turntable.
const stage = carousel(studio, new Object3D());
function boatHolder(p) {
  stage.pose(p);
  const {x,y,z} = stage.slots[0].getWorldPosition(new Vector3());
  return [Math.atan2(x,z), y];
}
const h = 1e-5;
const left = boatHolder(2-h), centre = boatHolder(2), right = boatHolder(2+h);
assert(Math.abs(centre[0]) < 1e-6 && centre[1] < left[1] && centre[1] < right[1], 'Boat stop missed beat 626');
for (const [i, axis] of ['turn', 'lift'].entries()) {
  const incoming = (centre[i]-left[i])/h, outgoing = (right[i]-centre[i])/h;
  assert(Math.abs(incoming-outgoing) < .001, 'Velocity jump on boat ' + axis);
}
assert(left[0] < centre[0] && centre[0] < right[0], 'Reversal of the music box');
replay(beatTime(625.4), beatTime(626.6), t => boatHolder(beatAt(t)-624));
