// Real animals (Quaternius Ultimate Animated Animals, CC0): cows and a donkey at the pony farm,
// deer in Firefly forest, a dog in town, a fox at Old Hollow. Each walks a little loop of waypoints and
// grazes or rests at every stop. Pose is a function of world time only, so seeking a shot repeats exactly.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { clone } from 'three/addons/utils/SkeletonUtils.js';
import { walkHeight } from './world.js';

// scale: model units -> metres beside the horses; hoof: ground speed of the Walk clip in model units/s,
// measured from the lowest skinned vertex of each lower leg while it is planted
const KINDS = {
  cow: { scale: .395, hoof: 2.74, speed: .5, rest: ['Eating', 'Idle', 'Eating', 'Idle_2'] },
  donkey: { scale: .525, hoof: 2.35, speed: .55, rest: ['Eating', 'Idle', 'Idle_Headlow'] },
  deer: { scale: .46, hoof: 2.46, speed: .6, rest: ['Eating', 'Idle', 'Eating', 'Idle_2'] },
  dog: { scale: .19, hoof: 1.74, speed: .8, rest: ['Idle', 'Idle_2', 'Idle_2_HeadLow'] },
  fox: { scale: .165, hoof: 2.4, speed: .6, rest: ['Idle', 'Idle_2_HeadLow', 'Idle_2'] },
};
const PLACES = [
  // Pony farm paddock (farm centre -180,-80): two cows and a donkey graze among the ponies.
  { kind: 'cow', route: [[-177.5, -88.5], [-174, -86.5], [-176.5, -83]], graze: 14, phase: 0 },
  { kind: 'cow', route: [[-164, -75], [-164.5, -83], [-166.5, -79]], graze: 12, phase: 9 },
  { kind: 'donkey', route: [[-175.5, -77], [-173, -81.5]], graze: 10, phase: 4 },
  // Firefly forest: the deer family where the painted deer used to stand (they stay put and graze).
  { kind: 'deer', route: [[-67, -204]], yaw: -.6, size: 1, replaces: 0 },
  { kind: 'deer', route: [[-64, -206]], yaw: -.25, size: .95, replaces: 1 },
  { kind: 'deer', route: [[-66, -208]], yaw: .1, size: .62, replaces: 2 },
  // Town dog and the Old Hollow fox.
  { kind: 'dog', route: [[6, -10.5], [6, -4.5], [6.7, -3.6], [6.7, -0.4], [6, 0.6], [6, 10], [5.6, 15.5], [6, 10], [6, 0.6], [6.7, -0.4], [6.7, -3.6], [6, -4.5]], graze: 7, phase: 2 }, // the strip between the street and the porches
  { kind: 'fox', route: [[118, -31], [127, -28.5], [124, -34]], graze: 8, phase: 5 },
  // Town (CD: more animals about): a second dog on the west boardwalk side, a donkey behind the
  // livery stable, two cows in the field behind the west row, a fox at the east meadow edge.
  { kind: 'dog', route: [[-4, -20], [-4, 0], [-4.5, 10]], graze: 6, phase: 11 },
  { kind: 'donkey', route: [[34, -44], [35, -30], [37, -36]], graze: 9, phase: 3 },
  { kind: 'cow', route: [[-36, -42], [-35, -28], [-38, -34]], graze: 13, phase: 6 },
  { kind: 'cow', route: [[-32, 0], [-29, 10], [-34, 6]], graze: 11, phase: 1 },
  { kind: 'fox', route: [[30, 2], [33, 16], [28, 12]], graze: 7, phase: 8 },
];

const loader = new GLTFLoader(), templates = {};
const template = kind => templates[kind] ??= loader.loadAsync(`./assets/animals/${kind}.gltf`);

function dress(t, k, size) {
  const model = clone(t.scene);
  model.scale.setScalar(k.scale * size);
  model.traverse(o => {
    if (!o.isMesh) return;
    o.castShadow = true;
    o.geometry.boundingSphere ?? o.geometry.computeBoundingSphere();
    o.boundingSphere = o.geometry.boundingSphere.clone(); o.boundingSphere.radius *= 1.6; // fixed roomy bounds: legs and heads move
    const color = o.material.color.clone();
    o.material = new THREE.MeshLambertMaterial({ color, emissive: color, emissiveIntensity: .16 }); // same look as the other animals
  });
  const mixer = new THREE.AnimationMixer(model), actions = {};
  for (const c of t.animations) { actions[c.name] = mixer.clipAction(c); actions[c.name].play(); actions[c.name].enabled = false; }
  // Front and back legs along the body (metres from the origin), to sit the body on a slope.
  model.updateMatrixWorld(true);
  const legZ = name => model.getObjectByName(name).getWorldPosition(new THREE.Vector3()).z;
  const side = Math.abs(model.getObjectByName('FrontLowerLegL').getWorldPosition(new THREE.Vector3()).x);
  return { model, mixer, actions, front: legZ('FrontLowerLegL'), back: legZ('BackLowerLegL'), side };
}

// Route timing: graze at each stop, then walk to the next one. Closed loop.
function plan(spec, k) {
  const pts = spec.route, legs = [];
  let at = 0, walked = 0;
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i], b = pts[(i + 1) % pts.length], len = pts.length > 1 ? Math.hypot(b[0] - a[0], b[1] - a[1]) : 0;
    legs.push({ a, b, len, start: at, walkStart: at + (spec.graze || 0), walkedBefore: walked, yaw: Math.atan2(b[0] - a[0], b[1] - a[1]) });
    at += (spec.graze || 0) + len / k.speed; walked += len;
  }
  return { legs, cycle: at, loopLen: walked };
}

export function buildRealAnimals(world, { forest } = {}) {
  const root = new THREE.Group(); root.name = 'Real animals'; world.root.add(root);
  const animals = [], here = new THREE.Vector3();
  for (const spec of PLACES) {
    const k = KINDS[spec.kind], a = { spec, k, size: spec.size || 1, g: new THREE.Group(), body: null };
    a.timing = spec.route.length > 1 ? plan(spec, k) : null;
    a.g.name = spec.kind; root.add(a.g); animals.push(a);
    template(spec.kind).then(t => {
      a.body = dress(t, k, a.size); a.g.add(a.body.model); pose(a, 0);
      const old = forest?.deer?.[spec.replaces];
      if (old) old.g.traverse(o => { if (o.isMesh) o.visible = false; }); // the painted stand-in goes when the real deer is in
    }).catch(e => console.warn('Animal not loaded', spec.kind, e));
  }

  function pose(a, time) {
    const { spec, k, timing, body } = a, s = k.scale * a.size;
    let x = spec.route[0][0], z = spec.route[0][1], yaw = spec.yaw ?? 0, clip, clipTime;
    const tau = timing ? ((time + (spec.phase || 0)) % timing.cycle + timing.cycle) % timing.cycle : (time + (spec.replaces ?? 0) * 7);
    const leg = timing && [...timing.legs].reverse().find(l => tau >= l.start);
    if (leg && tau >= leg.walkStart) {
      const d = (tau - leg.walkStart) * k.speed, f = d / leg.len;
      x = leg.a[0] + (leg.b[0] - leg.a[0]) * f; z = leg.a[1] + (leg.b[1] - leg.a[1]) * f;
      const prev = timing.legs[(timing.legs.indexOf(leg) + timing.legs.length - 1) % timing.legs.length].yaw;
      yaw = prev + Math.atan2(Math.sin(leg.yaw - prev), Math.cos(leg.yaw - prev)) * Math.min(1, (tau - leg.walkStart) / .8); // ease the turn
      // Feet step by the ground covered: no sliding, at any speed.
      const walked = Math.floor((time + (spec.phase || 0)) / timing.cycle) * timing.loopLen + leg.walkedBefore + d;
      clip = 'Walk'; clipTime = walked / (k.hoof * s);
    } else {
      if (leg) { x = leg.a[0]; z = leg.a[1]; yaw = timing.legs[(timing.legs.indexOf(leg) + timing.legs.length - 1) % timing.legs.length].yaw; }
      const restT = leg ? tau - leg.start : tau, span = 5;
      clip = k.rest[Math.floor(restT / span + (leg ? timing.legs.indexOf(leg) : 0)) % k.rest.length]; clipTime = restT;
    }
    // Sit on the slope: front and back hooves both on the ground (level placement sank the uphill hooves).
    const { front, back, side } = body, sx = Math.sin(yaw), sz = Math.cos(yaw), mid = (front + back) / 2;
    const hf = walkHeight(x + sx * front, z + sz * front), hb = walkHeight(x + sx * back, z + sz * back);
    const hl = walkHeight(x + sx * mid + sz * side, z + sz * mid - sx * side), hr = walkHeight(x + sx * mid - sz * side, z + sz * mid + sx * side);
    a.g.position.set(x, hb + (hf - hb) * (-back / (front - back)), z);
    a.g.rotation.set(Math.atan2(hb - hf, front - back), yaw, Math.atan2(hl - hr, 2 * side), 'YXZ'); // pitch and roll to the ground
    for (const [name, act] of Object.entries(body.actions)) act.enabled = name === clip;
    const act = body.actions[clip], dur = act.getClip().duration;
    act.time = (clipTime % dur + dur) % dur;
    body.mixer.update(0);
  }

  return {
    root, animals,
    update(time, camera) {
      for (const a of animals) {
        if (!a.body) continue;
        // Far animals keep their last pose; nobody can see the steps at that distance.
        if (camera && camera.position.distanceToSquared(here.set(a.spec.route[0][0], camera.position.y, a.spec.route[0][1])) > 160 * 160) continue;
        pose(a, time);
      }
    },
  };
}
