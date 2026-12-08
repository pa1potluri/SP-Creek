// Fun cast: Mixamo characters (assets/cast/*.glb + anims.glb) playing in small groups around the town.
// Groups load only when the camera comes near, and every pose is driven by world time (deterministic renders).
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { clone as cloneSkinned } from 'three/addons/utils/SkeletonUtils.js';
import { standHeight as walkHeight } from './world.js'; // cast stands on the drawn top of paths
import { buildCastStages } from './areas/cast-stages.js';
import { townsfolkAppearances, HIP } from './characters.js';

// Height in metres per character (Mixamo models come in different sizes).
export const CAST = {
  amy: 1.3, timmy: 1.15, aj: 1.35, kaya: 1.35, ty: 1.3, mousey: 1.05, granny: 1.55, abe: 1.6,
  doozy: 1.25, mremireh: 1.6, pumpkinhulk: 2.4, whiteclown: 2.0, skeletonzombie: 1.9, girlscout: 1.5,
};

// One loop step = [clip, seconds]. Without seconds a step plays its clip once.
// chase: true runs the member round a circle of radius r around the group centre.
// tint: recolours the clothes so the same body looks different in another group.
export const GROUPS = [
  { area: 'Playground', x: 35, z: 57, members: [
    { char: 'amy', at: [0, 0], chase: true, r: 1.5, loop: [['run', 6], ['jump'], ['laugh']] },
    { char: 'timmy', at: [0, 0], chase: true, r: 1.5, phase: 4.2, loop: [['run', 6], ['cartwheel'], ['clap']] },
    { char: 'aj', at: [0, 0], chase: true, r: 1.5, phase: 8.4, loop: [['run', 6], ['wave'], ['jump']] },
  ]},
  { area: 'Town square', x: -6, z: 22, members: [
    { char: 'granny', at: [0, 0], yaw: 0.4, loop: [['hiphop'], ['silly'], ['bow']] },
    { char: 'abe', at: [0, 2.5], yaw: 3.1, loop: [['clap'], ['laugh'], ['talk']] },
  ]},
  // CD 2026-12-07: a lively spot of their own, off the street: the town campfire behind the west row.
  { area: 'Town campfire', x: -21.5, z: 50, members: [
    { char: 'ty', tint: '#4f7a3a', at: [2.1, 0.3], loop: [['sit', 7], ['sitlaugh']] },
    { char: 'granny', tint: '#8a4f9e', at: [-2.0, 0.5], loop: [['clap'], ['laugh'], ['clap']] },
    { char: 'kaya', tint: '#c0612e', at: [0.2, 2.2], loop: [['hiphop'], ['silly'], ['wave']] },
    { char: 'abe', tint: '#3d6fa8', at: [-0.3, -2.1], loop: [['talk'], ['laugh'], ['bow']] },
    { char: 'mousey', tint: '#c9a03a', at: [0, 0], chase: true, r: 3.4, loop: [['run', 6], ['jump'], ['cartwheel']] },
  ]},
  { area: 'Meadow', x: -208, z: 14, members: [
    { char: 'kaya', at: [0, 0], yaw: 1.2, loop: [['silly'], ['clap'], ['wave']] },
    { char: 'ty', at: [1.8, 0.6], yaw: -1.9, loop: [['hiphop'], ['laugh'], ['talk']] },
  ]},
  { area: 'Camping', x: -196, z: 60, members: [
    { char: 'ty', tint: '#b8452f', at: [0, 0], yaw: 0.8, loop: [['sit', 8], ['sitlaugh']] },
    { char: 'amy', tint: '#3f7fb0', at: [1.6, 0.4], yaw: -2.4, loop: [['sitlaugh'], ['sit', 6]] },
  ]},
  { area: 'Pony farm', x: -172, z: -58, members: [
    { char: 'mousey', at: [0, 0], chase: true, r: 1.8, loop: [['run', 5], ['jump']] },
    { char: 'aj', tint: '#d9a53a', at: [0, 0], chase: true, r: 1.8, phase: 3, loop: [['run', 5], ['cartwheel']] },
  ]},
  { area: 'River', x: 24, z: 90, members: [
    { char: 'mousey', tint: '#7a59a8', at: [0, 0], yaw: 0.5, loop: [['wave'], ['jump'], ['clap']] },
    { char: 'timmy', tint: '#2f8a5b', at: [1.5, -0.8], yaw: -2.6, loop: [['talk'], ['laugh']] },
  ]},
  { area: 'Honey Bun Café', x: 5.5, z: 11, members: [
    { char: 'granny', tint: '#d896ad', at: [0, 0], yaw: .7, loop: [['talk', 5], ['laugh'], ['wave']] },
    { char: 'amy', tint: '#9cba77', at: [0, 2], yaw: -2.2, loop: [['clap'], ['talk', 5]] },
  ]},
  { area: 'Train station', x: 63, z: 22, members: [
    { char: 'abe', tint: '#719bbf', at: [0, 0], yaw: .7, loop: [['wave', 5], ['clap'], ['talk']] },
    { char: 'timmy', tint: '#dfa759', at: [-1.8, 1.2], yaw: 2.2, loop: [['jump'], ['wave', 6]] }, // off the platform box (not in walk floors)
  ]},
  { area: 'Willow Creek', x: -78, z: 74, members: [
    { char: 'kaya', tint: '#cd8caa', at: [0, 0], yaw: .7, loop: [['talk', 5], ['bow']] },
    { char: 'granny', tint: '#80ad9c', at: [1.8, 1.2], yaw: -2.2, loop: [['laugh'], ['talk', 5]] },
  ]},
  { area: 'Firefly forest', x: -90, z: -204, members: [
    { char: 'mousey', tint: '#dfb361', at: [0, 0], yaw: .7, loop: [['wave'], ['silly'], ['clap']] },
    { char: 'amy', tint: '#9dbac8', at: [1.8, 1.2], yaw: -2.2, loop: [['clap'], ['laugh'], ['bow']] },
  ]},
  { area: 'Crystal Mine', x: 172, z: -106, members: [
    { char: 'aj', tint: '#98b4d8', at: [0, 0], yaw: .7, loop: [['clap'], ['jump'], ['wave']] },
    { char: 'ty', tint: '#c692c1', at: [1.8, 1.2], yaw: -2.2, loop: [['silly'], ['bow'], ['laugh']] },
  ]},
  { area: 'Balloon hill', x: 201, z: -137, members: [
    { char: 'kaya', tint: '#f1b971', at: [0, 0], yaw: .7, loop: [['wave', 5], ['clap']] },
    { char: 'timmy', tint: '#9cb8d7', at: [1.8, 1.2], yaw: -2.2, loop: [['jump'], ['wave', 5]] },
  ]},
  { area: 'Sunset beach', x: -355, z: -20, members: [
    { char: 'amy', tint: '#e0a178', at: [0, 0], yaw: .7, loop: [['hiphop'], ['bow'], ['wave']] },
    { char: 'mousey', tint: '#87bdb5', at: [1.8, 1.2], yaw: -2.2, loop: [['silly'], ['clap'], ['laugh']] },
  ]},
  { area: 'Old Hollow', x: 124, z: -28, members: [
    { char: 'doozy', at: [0, 0], yaw: 0.3, loop: [['silly'], ['hiphop'], ['bow']] },
    { char: 'ty', at: [2, 1], yaw: -2.5, loop: [['talk', 5], ['silly'], ['laugh']] },
  ]},
  { area: 'Old Hollow, dark end', x: 125, z: -50, members: [
    { char: 'pumpkinhulk', at: [0, 0], yaw: 0, loop: [['zombie', 6], ['idle', 3]] },
    { char: 'skeletonzombie', at: [-2.5, 1], yaw: 0.6, loop: [['zombie', 7], ['idle', 2]] },
    { char: 'whiteclown', at: [1, -1.5], yaw: -0.5, loop: [['zombie', 6], ['idle', 3]] },
    { char: 'girlscout', at: [0.5, 3.5], yaw: 0, loop: [['zombie', 5], ['idle', 3]] },
  ]},
];

const NEAR = 75, FADE = 0.3, MAX_VISIBLE = 20, MAX_TOWNSFOLK = 30; // every townsperson keeps a body (12 made people pop in and out as the camera moved)
export const FRIENDLY_CAST = ['amy', 'timmy', 'aj', 'kaya', 'ty', 'mousey', 'granny', 'abe', 'doozy'];

// One shared budget prevents several arriving GLBs from each taking a whole frame.
const preparation = [];
const idlePreparation = typeof requestIdleCallback === 'function';
let preparationFrame = false, preparationIdle = false;
function schedulePreparation() {
  if (!preparationFrame) { preparationFrame = true; requestAnimationFrame(prepareFrame); }
  if (idlePreparation && !preparationIdle) {
    preparationIdle = true;
    requestIdleCallback(prepareIdle, { timeout: 50 });
  }
}
function prepareCast(work) {
  return new Promise((resolve, reject) => {
    preparation.push({ work, resolve, reject });
    schedulePreparation();
  });
}
function drainPreparation(end, deadline) {
  while (preparation.length && performance.now() < end && (!deadline || deadline.didTimeout || deadline.timeRemaining() > 1)) {
    const job = preparation[0];
    try {
      const next = job.work.next();
      if (next.done) { preparation.shift(); job.resolve(next.value); }
    } catch (e) { preparation.shift(); job.reject(e); }
  }
  if (preparation.length) schedulePreparation();
}
function prepareFrame() {
  preparationFrame = false;
  drainPreparation(performance.now() + (idlePreparation ? 2 : 4));
}
function prepareIdle(deadline) {
  preparationIdle = false;
  drainPreparation(performance.now() + 4, deadline);
}

export function buildPlayCast(scene, { base = './assets/cast/', warm = async () => {} } = {}) {
  const root = new THREE.Group(); root.name = 'Fun cast'; scene.add(root);
  const stages = buildCastStages(scene, GROUPS);
  const loader = new GLTFLoader(), templates = {}, state = { clips: null, pending: 0, groups: [] };
  const anims = loader.loadAsync(base + 'anims.glb').then(g => {
    state.clips = Object.fromEntries(g.animations.map(c => [c.name, c]));
    state.prefix = bonePrefix(g.scene);
    state.hips = hipsPosition(g.scene);
  }).catch(e => console.warn('Fun cast: anims not loaded', e));

  function template(name) {
    templates[name] ??= loader.loadAsync(base + name + '.glb').then(g => prepareCast((function* () {
      // Index identical vertices once; skin weights, normals and UV seams stay distinct.
      g.scene.traverse(o => { if (o.isMesh && !o.geometry.index) o.geometry = mergeVertices(o.geometry, 1e-6); });
      const prefix = bonePrefix(g.scene), hips = hipsPosition(g.scene);
      // Some exports have a compressed bind pose; size them from the shared standing animation.
      const reference = new THREE.AnimationMixer(g.scene);
      reference.clipAction(retarget(state.clips.idle, state.prefix, prefix, state.hips, hips)).play();
      reference.update(0); g.scene.updateMatrixWorld(true);
      const box = new THREE.Box3().setFromObject(g.scene, true);
      const scale = CAST[name] / Math.max(.01, box.max.y - box.min.y);
      reference.stopAllAction();
      // Bake contact once per body/clip; live poses only skin contacts on uneven ground or crossfades.
      const floors = {};
      const contacts = contactPoints(g.scene);
      // Measure actual stance-foot speed of the in-place run clip so chase motion matches without sliding.
      let runSpeed = 2.1;
      const lToe = g.scene.getObjectByName(prefix + 'LeftToeBase') || g.scene.getObjectByName(prefix + 'LeftFoot');
      const rToe = g.scene.getObjectByName(prefix + 'RightToeBase') || g.scene.getObjectByName(prefix + 'RightFoot');
      for (const [clipName, clip] of Object.entries(state.clips)) {
        const action = reference.clipAction(retarget(clip, state.prefix, prefix, state.hips, hips)); action.play();
        const count = Math.ceil(clip.duration * 60), curve = new Float32Array((count + 1) * 3);
        const toeSamples = clipName === 'run' && lToe && rToe ? [] : null;
        for (let i = 0; i <= count; i++) {
          const sampleT = clip.duration * Math.min(i / count, .999999);
          action.time = sampleT; reference.update(0);
          g.scene.updateMatrixWorld(true);
          if (toeSamples) toeSamples.push({
            t: sampleT,
            ly: lToe.getWorldPosition(position).y * scale, lz: position.z * scale,
            ry: rToe.getWorldPosition(position).y * scale, rz: position.z * scale,
          });
          for (const {mesh} of contacts) {
            if (!skinMatrices.has(mesh)) skinMatrices.set(mesh, { matrices: [], stamp: 0 });
            skinMatrices.get(mesh).stamp++;
          }
          let min = Infinity;
          for (const {mesh, groups} of contacts) for (const {vertices} of groups) for (const index of vertices) {
            contactSkin(mesh, index, position).applyMatrix4(mesh.matrixWorld);
            if (position.y < min) { min = position.y; position.toArray(curve, i * 3); }
          }
          yield;
        }
        if (toeSamples && toeSamples.length > 2) {
          const minLY = Math.min(...toeSamples.map(s => s.ly)), minRY = Math.min(...toeSamples.map(s => s.ry));
          let sum = 0, n = 0;
          for (let i = 1; i < toeSamples.length - 1; i++) {
            const dt = toeSamples[i + 1].t - toeSamples[i - 1].t;
            if (dt <= 0) continue;
            if (toeSamples[i].ly < minLY + 0.012) { sum -= (toeSamples[i + 1].lz - toeSamples[i - 1].lz) / dt; n++; }
            if (toeSamples[i].ry < minRY + 0.012) { sum -= (toeSamples[i + 1].rz - toeSamples[i - 1].rz) / dt; n++; }
          }
          if (n > 0 && sum > 0) runSpeed = sum / n;
        }
        floors[clipName] = { curve, duration: clip.duration, count }; reference.stopAllAction();
      }
      reference.uncacheRoot(g.scene);
      const meshes = [];
      g.scene.traverse(o => { if (o.isSkinnedMesh) meshes.push(o); });
      for (const mesh of meshes) if ([mesh.material].flat().some(mat => mat.map && !/eye|lash|brow|teeth|mouth|head|face|hands|lens|hair|shirt|dress|pants|scarf|shoe|jacket/i.test(mesh.name + ' ' + mat.name))) yield* makeGarmentMask(mesh);
      // Fixed conservative bounds cover every supplied clip, including arms and jumps.
      g.scene.traverse(o => { if (o.isSkinnedMesh) {
        o.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, (box.min.y + box.max.y) / 2, 0), 2.5 * (box.max.y - box.min.y));
      } });
      return { scene: g.scene, scale, floor: box.min.y * scale, prefix, hips, floors, runSpeed };
    })()));
    return templates[name];
  }

  let nextPerson = 0;
  const position = new THREE.Vector3();
  async function dressPerson(p) {
    const id = p.castId;
    p.castLoading = true;
    state.pending++;
    try {
      await anims;
      if (!state.clips) return;
      const t = await template(id), model = cloneSkinned(t.scene);
      model.name = 'Townsfolk Mixamo ' + id;
      model.visible = false;
      // Existing scenes measure seats and child sizes in the original rig's local metres.
      model.scale.setScalar(t.scale * 1.8 / CAST[id]);
      model.position.y = -t.floor * 1.8 / CAST[id];
      model.traverse(o => { if (o.isMesh) {
        o.castShadow = true; o.frustumCulled = true;
        o.material = tintPerson(o, p.outfit.dress || p.outfit.shirt, p.outfit.hair, id);
      } });
      const mixer = new THREE.AnimationMixer(model), actions = {};
      for (const name of ['idle', 'run', 'sit', 'talk', 'wave']) {
        actions[name] = mixer.clipAction(retarget(state.clips[name], state.prefix, t.prefix, state.hips, t.hips));
        actions[name].play(); actions[name].weight = 0;
      }
      await warm(model);
      p.g.add(model);
      p.castBody = { model, mixer, actions, floor: model.position.y, template: t };
    } catch (e) { console.warn('Townsfolk cast:', id, e); }
    finally { state.pending--; }
  }

  function updateTownsfolk(time, camera) {
    const near = [];
    for (const ref of townsfolkAppearances) {
      const p = ref.deref();
      if (!p) { townsfolkAppearances.delete(ref); continue; }
      p.castId ??= FRIENDLY_CAST[nextPerson++ % FRIENDLY_CAST.length];
      if (p.castBody) p.castBody.model.visible = false;
      let visible = false;
      for (let o = p.g; o; o = o.parent) {
        if (!o.visible) break;
        if (o === scene) { visible = true; break; }
      }
      if (!visible) continue;
      p.g.getWorldPosition(position);
      const distance = position.distanceToSquared(camera.position);
      if (distance < NEAR * NEAR) near.push({ p, distance });
    }
    near.sort((a, b) => a.distance - b.distance);
    for (const { p, distance } of near.slice(0, MAX_TOWNSFOLK)) {
      if (!p.castBody) { if (!p.castLoading) dressPerson(p); continue; }
      const body = p.castBody, { model, mixer, actions, floor } = body;
      p.g.getWorldPosition(position);
      model.visible = true; model.position.y = floor;
      const poseTime = distance > 30 * 30 ? Math.floor(time * 30) / 30 : time;
      // Feet follow the ground actually covered, not the clock: no sliding, no running on the spot.
      const step = body.last ? Math.hypot(position.x - body.last.x, position.z - body.last.z) : 0;
      body.last ??= new THREE.Vector3(); body.last.copy(position);
      const dt = poseTime - (body.lastTime ?? poseTime); body.lastTime = poseTime;
      if (step < 1) body.walked = (body.walked || 0) + step; // bigger jumps are teleports
      if (dt > 0 && step / dt > .12) body.movedAt = poseTime;
      const moving = poseTime - body.movedAt >= 0 && poseTime - body.movedAt < .3; // depends on time only, so seeking repeats
      const clip = p.castPose.clip === 'run' && !moving ? 'idle' : p.castPose.clip;
      const stride = body.template.runSpeed * 1.8 / CAST[p.castId]; // metres per clip second at this body size
      // Blend clips over 0.25 s: a hard switch (walk/idle/wave as someone passes) read as shaking.
      body.weights ??= { [clip]: 1 };
      const fade = dt > 0 && dt < .5 ? dt / .25 : 1;
      let fading = false;
      for (const [name, action] of Object.entries(actions)) {
        const d = action.getClip().duration, w = body.weights[name] || 0, goal = name === clip ? 1 : 0;
        body.weights[name] = w + Math.max(-fade, Math.min(fade, goal - w));
        if (body.weights[name] !== goal) fading = true;
        action.weight = body.weights[name];
        action.time = name === 'run' ? (body.walked / stride) % d : (poseTime % d + d) % d;
      }
      const key = clip + ':' + poseTime + ':' + actions.run.time + ':' + fading;
      if (p.castBody.sample !== key || fading) { mixer.update(0); if (p.castPose.astride) astride(model); p.castBody.sample = key; }
      if (p.castPose.seated <= .5) {
        if (fading) groundContacts(model, contactPoints(model)); // the blended pose has its own lowest point
        else groundCurve(model, tFloor(body.template, clip, actions[clip].time));
      }
      if (p.castPose.seated > .5) {
        model.parent?.updateWorldMatrix(true, false); model.updateMatrixWorld(true);
        const hips = model.getObjectByName(bonePrefix(model) + 'Hips');
        if (hips) {
          hips.getWorldPosition(position); p.g.worldToLocal(position);
          model.position.y += HIP - .07 - position.y;
        }
      }
    }
  }

  for (const spec of GROUPS) state.groups.push({ spec, members: null, loading: false });

  async function spawn(group) {
    group.loading = true;
    state.pending++;
    try {
    await anims;
    if (!state.clips) return;
    const g = new THREE.Group(); g.name = spec(group).area; g.visible = false; root.add(g);
    group.root = g;
    group.members = (await Promise.all(spec(group).members.map(async m => {
      const t = await template(m.char).catch(e => console.warn('Fun cast: no', m.char, e));
      if (!t) return null; // a missing model leaves its slot empty instead of breaking the group
      const model = cloneSkinned(t.scene), obj = new THREE.Group();
      obj.name = m.char; model.scale.setScalar(t.scale); model.position.y = -t.floor; obj.add(model);
      model.traverse(o => { if (o.isMesh) { o.castShadow = true; o.frustumCulled = true; if (m.tint) o.material = tintPerson(o, m.tint, m.hair, m.char); } });
      g.add(obj);
      const mixer = new THREE.AnimationMixer(model), actions = {};
      for (const step of m.loop) actions[step[0]] ??= mixer.clipAction(retarget(state.clips[step[0]], state.prefix, t.prefix, state.hips, t.hips));
      for (const a of Object.values(actions)) { a.play(); a.weight = 0; }
      const steps = m.loop.map(([clip, sec]) => ({ clip, len: sec ?? state.clips[clip].duration }));
      await warm(model);
      return { m, obj, model, floor: model.position.y, template: t, mixer, actions, steps, cycle: steps.reduce((s, x) => s + x.len, 0) };
    }))).filter(Boolean);
    const chasers = group.members.filter(mem => mem.m.chase);
    if (chasers.length) {
      const targetSpeed = chasers.reduce((s, mem) => s + mem.template.runSpeed, 0) / chasers.length;
      group.chaseOmega = targetSpeed / chasers[0].m.r;
      for (const mem of chasers) mem.runScale = (group.chaseOmega * mem.m.r) / mem.template.runSpeed;
    }
    } finally { state.pending--; }
  }

  // pose from world time: which loop step, how far into it, fade from the previous step
  function pose(mem, time) {
    if (mem.sample === time) return mem.clip;
    const { m, steps, cycle, actions } = mem;
    let t = ((time + (m.phase || 0)) % cycle + cycle) % cycle, i = 0;
    while (t >= steps[i].len) t -= steps[i++].len;
    const cur = steps[i], prev = steps[(i + steps.length - 1) % steps.length], k = Math.min(1, t / FADE);
    for (const a of Object.values(actions)) a.weight = 0;
    const ca = actions[cur.clip], pa = actions[prev.clip];
    if (pa !== ca && k < 1) { pa.weight = 1 - k; pa.time = pa.getClip().duration - .01; }
    ca.weight = pa === ca ? 1 : k; ca.time = (t * (cur.clip === 'run' ? mem.runScale ?? 1 : 1)) % ca.getClip().duration;
    // Run seconds so far: the chase circle only turns while the run clip plays.
    const runLen = steps.reduce((sum, x) => sum + (x.clip === 'run' ? x.len : 0), 0);
    mem.runTime = Math.floor((time + (m.phase || 0)) / cycle) * runLen
      + steps.slice(0, i).reduce((sum, x) => sum + (x.clip === 'run' ? x.len : 0), 0) + (cur.clip === 'run' ? t : 0);
    mem.mixer.update(0);
    mem.sample = time; mem.clip = cur.clip; return cur.clip;
  }

  function update(time, camera) {
    updateTownsfolk(time, camera);
    stages.update(time, camera);
    let count = 0;
    const visible = new Set(), distance = g => Math.hypot(camera.position.x - g.spec.x, camera.position.z - g.spec.z);
    for (const group of [...state.groups].sort((a, b) => distance(a) - distance(b))) {
      if (distance(group) < NEAR && count + group.spec.members.length <= MAX_VISIBLE) {
        visible.add(group); count += group.spec.members.length;
      }
    }
    for (const group of state.groups) {
      const s = spec(group);
      if (!group.members) { if (visible.has(group) && !group.loading) spawn(group); continue; }
      group.root.visible = visible.has(group);
      if (!group.root.visible) continue;
      for (const mem of group.members) {
        const { m, obj } = mem, clip = pose(mem, distance(group) > 30 ? Math.floor(time * 30) / 30 : time);
        let x = s.x + m.at[0], z = s.z + m.at[1], yaw = openYaw(s, m);
        if (m.chase) {
          const a = mem.runTime * (group.chaseOmega ?? 0.55) + (m.phase || 0) * 0.5; // everyone on one circle, spaced by phase
          x = s.x + Math.cos(a) * m.r; z = s.z + Math.sin(a) * m.r;
          yaw = clip === 'run' ? -a : yaw; // face along the circle while running
        }
        if (s.area.endsWith('dark end')) z += .6 * (1 - Math.cos(time * .18 + (m.at[0] || 0)));
        obj.position.set(x, walkHeight(x, z), z); obj.rotation.y = yaw;
        mem.model.position.y = mem.floor;
        const action = mem.actions[clip];
        const point = tFloor(mem.template, clip, action.time);
        // The brief loop crossfade needs the actual blended contact, sampled only during that fade.
        if (Object.values(mem.actions).some(a => a !== action && a.weight > 0)) groundContacts(mem.model, contactPoints(mem.model), clip === 'jump' || clip === 'cartwheel');
        else groundCurve(mem.model, point, clip === 'jump' || clip === 'cartwheel');
      }
    }
  }
  const spec = g => g.spec;
  return { root, stages, update, groups: state.groups, ready: () => !!state.clips, settled: () => !!state.clips && !state.pending };
}

// CD 2026-11-30: pairs stood square face-to-face, stiff. Turn each body only part way to the others (an open V,
// like people chatting for an audience); the dark-end horror and running groups keep their own yaw.
const OPEN = 0.5, openYaws = new WeakMap();
export function openYaw(s, m) {
  if (m.chase || s.area.endsWith('dark end') || s.members.length < 2) return m.yaw || 0;
  if (!openYaws.has(s)) {
    const free = s.members.filter(o => !o.chase), map = new Map();
    free.forEach((o, i) => {
      const others = free.filter(p => p !== o);
      const cx = others.reduce((a, p) => a + p.at[0], 0) / others.length, cz = others.reduce((a, p) => a + p.at[1], 0) / others.length;
      map.set(o, Math.atan2(cx - o.at[0], cz - o.at[1]) + (i % 2 ? -OPEN : OPEN));
    });
    openYaws.set(s, map);
  }
  return openYaws.get(s).get(m) ?? (m.yaw || 0);
}

function bonePrefix(root) {
  let p = ''; root.traverse(o => { if (!p && /Hips$/.test(o.name)) p = o.name.slice(0, -4); }); return p;
}
function hipsPosition(root) {
  let p; root.traverse(o => { if (/Hips$/.test(o.name)) p = o.position.clone(); }); return p;
}
const retargetCache = new WeakMap();
function retarget(clip, from, to, source, target) {
  let cache = retargetCache.get(clip); if (!cache) retargetCache.set(clip, cache = new Map());
  const key = [from,to,source?.toArray(),target?.toArray()].join(':');
  if (cache.has(key)) return cache.get(key);
  const c = clip.clone();
  for (const track of c.tracks) {
    if (track.name.startsWith(from)) track.name = to + track.name.slice(from.length);
    // Keep each body's own proportions and anchor locomotion to its assigned stage.
    if (track.name === to + 'Hips.position' && source && target) {
      const ratio = target.y / Math.max(.01, source.y);
      for (let i = 0; i < track.values.length; i += 3) {
        track.values[i] = target.x;
        track.values[i + 1] = target.y + (track.values[i + 1] - source.y) * ratio;
        track.values[i + 2] = target.z;
      }
    }
  }
  cache.set(key,c); return c;
}
// Atlas garments use a conservative UV mask from torso weights, never the head or hands.
// Hair islands are opt-in per atlas; unlisted bodies keep their original hair/fur.
const garmentMasks = new WeakMap();
function garmentMask(mesh) {
  const work = makeGarmentMask(mesh);
  let next;
  do { next = work.next(); } while (!next.done);
  return next.value;
}
function* makeGarmentMask(mesh) {
  if (garmentMasks.has(mesh.geometry)) return garmentMasks.get(mesh.geometry);
  const g = mesh.geometry, uv = g.attributes.uv, indices = g.attributes.skinIndex, weights = g.attributes.skinWeight;
  if (!uv || !indices || !weights || !mesh.skeleton) return null;
  const canvas = document.createElement('canvas'); canvas.width = canvas.height = 256;
  const ctx = canvas.getContext('2d', { willReadFrequently: true }); ctx.fillStyle = '#000'; ctx.fillRect(0, 0, 256, 256); ctx.fillStyle = '#fff';
  const garment = i => {
    let sum = 0;
    for (let j = 0; j < 4; j++) if (/Hips$|Spine\d*$/.test(mesh.skeleton.bones[indices.getComponent(i, j)]?.name || '')) sum += weights.getComponent(i, j);
    return sum > .95;
  };
  const count = g.index ? g.index.count : uv.count;
  for (const clothing of [true, false]) {
    ctx.fillStyle = clothing ? '#fff' : '#000'; ctx.strokeStyle = '#000'; ctx.lineWidth = 2;
    for (let i = 0; i < count; i += 3) {
      if (i % 96 === 0) yield;
      const tri = [0, 1, 2].map(j => g.index ? g.index.getX(i + j) : i + j);
      if (tri.every(garment) !== clothing) continue;
      ctx.beginPath(); tri.forEach((v, j) => ctx[j ? 'lineTo' : 'moveTo'](uv.getX(v) * 256, uv.getY(v) * 256)); ctx.closePath(); ctx.fill();
      // Excluded skin/head/hand islands win at shared UV seams and along mask edges.
      if (!clothing) ctx.stroke();
    }
  }
  if (!ctx.getImageData(0, 0, 256, 256).data.some((v, i) => i % 4 === 0 && v > 0)) {
    garmentMasks.set(g, null); return null;
  }
  const texture = new THREE.CanvasTexture(canvas); texture.flipY = false;
  texture.minFilter = texture.magFilter = THREE.NearestFilter; texture.generateMipmaps = false;
  garmentMasks.set(g, texture); return texture;
}
function tintPerson(mesh, clothes, hair, id) {
  const apply = mat => {
    const name = mesh.name + ' ' + mat.name;
    if (/eye|lash|brow|teeth|mouth|head|face|hands|lens/i.test(name)) return mat;
    if (/hair/i.test(name)) return hair ? tinted(mat, hair) : mat;
    const hairMask = hair && atlasHairMask(mesh, mat, id);
    if (!clothes && !hairMask) return mat;
    if (/shirt|dress|pants|scarf|shoe|jacket/i.test(name)) return tinted(mat, clothes);
    const mask = garmentMask(mesh);
    return mat.map && (mask || hairMask) ? tinted(mat, clothes || '#ffffff', mask, hair, hairMask) : mat;
  };
  return Array.isArray(mesh.material) ? mesh.material.map(apply) : apply(mesh.material);
}
const tintCache = new WeakMap();
function tinted(mat, hex, mask = null, hair = null, hairMask = null) {
  let cache = tintCache.get(mat); if (!cache) tintCache.set(mat, cache = new Map());
  const key = [hex, mask?.uuid, hair, hairMask?.uuid].join(':');
  if (cache.has(key)) return cache.get(key);
  const m = mat.clone(), tint = new THREE.Color(hex);
  cache.set(key, m);
  m.onBeforeCompile = s => {
    s.uniforms.uTint = { value: tint };
    if (mask) s.uniforms.uGarmentMask = { value: mask };
    if (hairMask) { s.uniforms.uHairMask = { value: hairMask }; s.uniforms.uHairTint = { value: new THREE.Color(hair) }; }
    s.fragmentShader = (hairMask ? 'uniform sampler2D uHairMask;uniform vec3 uHairTint;\n' : '') + 'uniform vec3 uTint;\n' + (mask ? 'uniform sampler2D uGarmentMask;\n' : '') + s.fragmentShader.replace('#include <map_fragment>',
      '#include <map_fragment>\nfloat castL=dot(diffuseColor.rgb,vec3(.299,.587,.114));float castMask=' + (mask || !hairMask ? '1.;' : '0.;') +
      (mask ? 'castMask=texture2D(uGarmentMask,vMapUv).r;vec3 c=diffuseColor.rgb;castMask*=1.-step(c.g+.015,c.r)*step(c.b+.015,c.g);' : '') +
      'diffuseColor.rgb=mix(diffuseColor.rgb,uTint*min(.45+castL*1.8,1.15),.8*castMask);' +
      (hairMask ? 'float hairMask=texture2D(uHairMask,vMapUv).r;diffuseColor.rgb=mix(diffuseColor.rgb,uHairTint*min(.45+castL*1.8,1.15),.8*hairMask);' : ''));
  };
  m.customProgramCacheKey = () => (mask ? 'cast-tint-masked' : 'cast-tint') + (hairMask ? '-hair' : '');
  return m;
}

// Coordinates use the original image orientation (glTF maps have flipY=false).
const HAIR_ISLANDS = {
  amy: [[270, 0, 445, 337], [0, 300, 302, 512]],
  aj: [[400, 0, 512, 310]],
  kaya: [[0, 0, 156, 143], [0, 143, 106, 224]],
  granny: [[235, 0, 512, 175], [355, 175, 512, 355]],
};
const hairMasks = new WeakMap();
function atlasHairMask(mesh, mat, id) {
  if (!HAIR_ISLANDS[id] || !mat.map || /brow|eye|mouth|lens/i.test(mat.name)) return null;
  if (hairMasks.has(mesh.geometry)) return hairMasks.get(mesh.geometry);
  const size = 256, canvas = document.createElement('canvas'); canvas.width = canvas.height = size;
  const ctx = canvas.getContext('2d', { willReadFrequently: true }); ctx.drawImage(mat.map.image, 0, 0, size, size);
  const pixels = ctx.getImageData(0, 0, size, size), d = pixels.data;
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const i = (y * size + x) * 4, r = d[i], g = d[i + 1], b = d[i + 2];
    const inside = HAIR_ISLANDS[id].some(([a, c, e, f]) => x * 2 > a + 3 && x * 2 < e - 3 && y * 2 > c + 3 && y * 2 < f - 3);
    // Cyan hair, dark scalp islands, gold locks, or neutral grey curls; pink skin is excluded.
    const color = id === 'amy' ? g > r * 1.12 && b > r * 1.12 : id === 'granny' ? Math.max(r,g,b)-Math.min(r,g,b)<18 && r>65 : id === 'kaya' ? r>g && g>b*1.15 : r<100 && g<80 && b<80;
    d[i] = d[i + 1] = d[i + 2] = inside && color ? 255 : 0; d[i + 3] = 255;
  }
  ctx.putImageData(pixels, 0, 0);
  const texture = new THREE.CanvasTexture(canvas); texture.flipY = false;
  texture.minFilter = texture.magFilter = THREE.NearestFilter; texture.generateMipmaps = false;
  hairMasks.set(mesh.geometry, texture); return texture;
}

const contactCache = new WeakMap(), contactVector = new THREE.Vector3();
function contactPoints(model) {
  const contacts = [];
  model.traverse(mesh => {
    if (!mesh.isSkinnedMesh) return;
    const g = mesh.geometry;
    if (!contactCache.has(g)) {
      const selected = new Set(), pos = g.attributes.position, idx = g.attributes.skinIndex, weights = g.attributes.skinWeight;
      const byBone = new Map();
      for (let i = 0; i < pos.count; i++) {
        let strongest = 0; for (let j = 1; j < 4; j++) if (weights.getComponent(i,j) > weights.getComponent(i,strongest)) strongest = j;
        const b = idx.getComponent(i,strongest);
        if (!byBone.has(b)) byBone.set(b, []); byBone.get(b).push(i);
      }
      // Bone support vertices retain soles, palms and seated clothing as the pose rotates.
      // Grouped per bone with the group's bind-space reach, so groundContacts can skip bones far above the ground.
      const groups = [], bind = new THREE.Matrix4();
      const bindPos = mesh.skeleton.boneInverses.map(m => new THREE.Vector3().setFromMatrixPosition(bind.copy(m).invert()));
      for (const [b, vertices] of byBone) {
        const picked = new Set();
        for (let x = -1; x <= 1; x++) for (let y = -1; y <= 1; y++) for (let z = -1; z <= 1; z++) {
          if (!x && !y && !z) continue;
          let best = -Infinity, index;
          for (const i of vertices) { const d = pos.getX(i)*x + pos.getY(i)*y + pos.getZ(i)*z; if (d > best) { best = d; index = i; } }
          if (index !== undefined && !selected.has(index)) { selected.add(index); picked.add(index); }
        }
        if (!picked.size) continue;
        // Blended vertex = weighted mix of each influencing bone's rigid move, so its distance from bone b is at most
        // max over influences k of |v - p_k| + |p_k - p_b| (bind lengths, kept under rigid bone motion).
        let r = 0;
        for (const i of picked) for (let j = 0; j < 4; j++) {
          if (!(weights.getComponent(i, j) > 0)) continue;
          const pk = bindPos[idx.getComponent(i, j)];
          r = Math.max(r, Math.hypot(pos.getX(i) - pk.x, pos.getY(i) - pk.y, pos.getZ(i) - pk.z) + pk.distanceTo(bindPos[b]));
        }
        groups.push({ bone: b, vertices: [...picked], r });
      }
      contactCache.set(g, groups);
    }
    contacts.push({ mesh, groups: contactCache.get(g) });
  });
  return contacts;
}
const boneVector = new THREE.Vector3(), candidates = [], skinBase = new THREE.Vector3(), skinPart = new THREE.Vector3();
const skinMatrices = new WeakMap();
function contactSkin(mesh, index, out) {
  // Several support vertices share each bone. Its skin matrix is constant throughout this contact pass.
  if (mesh.morphTargetInfluences?.length) return mesh.getVertexPosition(index, out);
  const cache = skinMatrices.get(mesh);
  const g = mesh.geometry, indices = g.attributes.skinIndex, weights = g.attributes.skinWeight;
  skinBase.fromBufferAttribute(g.attributes.position, index).applyMatrix4(mesh.bindMatrix);
  out.set(0, 0, 0);
  for (let j = 0; j < 4; j++) {
    const weight = weights.getComponent(index, j);
    if (!weight) continue;
    const b = indices.getComponent(index, j);
    const entry = cache.matrices[b] ??= { matrix: new THREE.Matrix4(), stamp: -1 };
    if (entry.stamp !== cache.stamp) {
      entry.matrix.multiplyMatrices(mesh.skeleton.bones[b].matrixWorld, mesh.skeleton.boneInverses[b]);
      entry.stamp = cache.stamp;
    }
    out.addScaledVector(skinPart.copy(skinBase).applyMatrix4(entry.matrix), weight);
  }
  return out.applyMatrix4(mesh.bindMatrixInverse);
}
// Contact routines have already refreshed these matrices; avoid walking the ancestors again for scale.
function worldScaleY(model) {
  const e = model.matrixWorld.elements;
  return Math.hypot(e[4], e[5], e[6]);
}
function groundContacts(model, contacts, airborne = false) {
  // SkinnedMesh.updateMatrixWorld also refreshes the inverse bind matrix.
  model.parent?.updateWorldMatrix(true, false); model.updateMatrixWorld(true);
  let gap = Infinity;
  // Perf: a vertex sits within r of its bone, and ground within r rises at most r (45° slope) plus 10 % for weight
  // blending, so a bone whose lowest possible gap is above the best gap found cannot hold the contact.
  candidates.length = 0;
  for (const { mesh, groups } of contacts) {
    if (!skinMatrices.has(mesh)) skinMatrices.set(mesh, { matrices: [], stamp: 0 });
    skinMatrices.get(mesh).stamp++;
    const s = worldScaleY(mesh);
    for (const grp of groups) {
      boneVector.setFromMatrixPosition(mesh.skeleton.bones[grp.bone].matrixWorld);
      candidates.push({ low: boneVector.y - walkHeight(boneVector.x, boneVector.z) - 2.2 * grp.r * s, mesh, grp });
    }
  }
  candidates.sort((a, b) => a.low - b.low);
  for (const { low, mesh, grp } of candidates) {
    if (low >= gap) break;
    for (const i of grp.vertices) {
      contactSkin(mesh, i, contactVector).applyMatrix4(mesh.matrixWorld);
      gap = Math.min(gap, contactVector.y - walkHeight(contactVector.x, contactVector.z));
    }
  }
  if (Number.isFinite(gap) && (!airborne || gap < 0)) {
    model.position.y -= gap / (worldScaleY(model) / model.scale.y);
  }
}

const curvePoint = new THREE.Vector3(), nextCurvePoint = new THREE.Vector3();
// On a horse: the chair 'sit' clip has thighs straight forward; swing them down the horse's sides, shins hanging.
// Directions in the body's own space (Mixamo faces +Z, its left is +X).
const ASTRIDE = [['UpLeg', 'Leg', .5, -.72, .42], ['Leg', 'Foot', .12, -1, -.1]];
const aimFrom = new THREE.Vector3(), aimTo = new THREE.Vector3(), aimQ = new THREE.Quaternion(), aimParent = new THREE.Quaternion(), aimBody = new THREE.Quaternion();
function astride(model) {
  const prefix = bonePrefix(model);
  model.updateMatrixWorld(true); model.getWorldQuaternion(aimBody);
  for (const side of ['Left', 'Right']) for (const [bone, child, x, y, z] of ASTRIDE) {
    const b = model.getObjectByName(prefix + side + bone), c = model.getObjectByName(prefix + side + child);
    if (!b || !c) continue;
    b.getWorldPosition(aimTo); c.getWorldPosition(aimFrom).sub(aimTo).normalize(); // the bone's current direction, world
    aimTo.set(side === 'Left' ? x : -x, y, z).normalize().applyQuaternion(aimBody);
    aimQ.setFromUnitVectors(aimFrom, aimTo).multiply(b.getWorldQuaternion(new THREE.Quaternion()));
    b.parent.getWorldQuaternion(aimParent);
    b.quaternion.copy(aimParent.invert().multiply(aimQ));
    b.updateMatrixWorld(true);
  }
}
function tFloor(t, clip, time) {
  const {curve, duration, count} = t.floors[clip], u = Math.min(count, Math.max(0, time / duration * count)), i = Math.floor(u);
  return curvePoint.fromArray(curve, i * 3).lerp(nextCurvePoint.fromArray(curve, Math.min(count, i + 1) * 3), u - i);
}
function groundCurve(model, point, airborne = false) {
  model.updateWorldMatrix(true, false);
  contactVector.setFromMatrixPosition(model.matrixWorld);
  const x = contactVector.x, z = contactVector.z, h = walkHeight(x,z);
  const scaleY = worldScaleY(model);
  // A raised edge can reach the swinging foot before it reaches the root.
  const reach = 1.25 * scaleY / model.scale.y;
  if ([-1,0,1].some(dx=>[-1,0,1].some(dz=>(dx||dz)&&Math.abs(walkHeight(x+dx*reach,z+dz*reach)-h)>.025))) {
    groundContacts(model, contactPoints(model), airborne); return;
  }
  contactVector.copy(point).applyMatrix4(model.matrixWorld);
  const gap = contactVector.y - walkHeight(contactVector.x, contactVector.z);
  if (!airborne || gap < 0) {
    model.position.y -= gap / (scaleY / model.scale.y);
  }
}
