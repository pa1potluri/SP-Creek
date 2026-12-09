import * as THREE from 'three';
import { GROUPS } from '../play-cast.js';
import { linesFor, TALKS } from './kids-talk-lines.js';
import { walkHeight } from '../world.js';
import { PLACES } from '../explore-ui.js';

const COIN_KEY = 'sp-creek.coins.v1', HEARD_KEY = 'sp-creek.talks-heard.v1';
const NEAR = 24, LINE_SECONDS = 3.6, JAR = 20, NUGGET_BACK = 40;
const MINE = { x: 173, z: -112 };
const load = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } };
const keep = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* storage is optional */ } };

// Speech bubbles over the play groups, gold nuggets at the Crystal Mine, and a "what to do next" line.
export function buildKidsTalk(app) {
  const { world, camera, game, audio } = app;
  const layer = document.createElement('div'); layer.id = 'kidsTalk'; document.body.append(layer);
  const guide = document.createElement('div'); guide.id = 'kidsGuide'; guide.setAttribute('aria-live', 'polite');
  guide.innerHTML = '<span class="arrow">➜</span><span class="text"></span>'; document.body.append(guide);
  const arrow = guide.querySelector('.arrow'), guideText = guide.querySelector('.text');
  const coinPill = document.createElement('output'); coinPill.id = 'coinCounter'; coinPill.className = 'starCounter'; document.body.append(coinPill);

  let coins = load(COIN_KEY, 0) | 0;
  const heard = new Set(load(HEARD_KEY, []));
  const showCoins = () => { coinPill.textContent = `🪙 ${coins}/${JAR} coins`; };
  showCoins();

  // One bubble per group; a group starts its lines from the top each time you walk up to it.
  const talks = GROUPS.map((spec, i) => {
    if (!linesFor(spec.area)) return null;
    const el = document.createElement('div'); el.className = 'talkBubble'; el.hidden = true;
    el.innerHTML = '<small></small><span></span>'; layer.append(el);
    return { spec, i, el, kind: el.querySelector('small'), say: el.querySelector('span'), start: null, visits: 0, lines: null };
  });

  // Gold nuggets on the mine floor and up the path.
  const nuggetMat = new THREE.MeshLambertMaterial({ color: 0xf2c24a, emissive: 0x8a5a08, emissiveIntensity: 0.55 });
  const nuggetGeo = new THREE.DodecahedronGeometry(0.32, 0);
  const nuggets = new THREE.Group(); nuggets.name = 'Gold nuggets'; world.root.add(nuggets);
  const spots = [[-6, 2], [-3, 6], [2, 7], [6, 4], [7, -2], [4, -6], [-1, -7], [-6, -4], [12, 9], [17, 12], [21, 6], [14, -3]];
  for (const [dx, dz] of spots) {
    const x = MINE.x + dx, z = MINE.z + dz, m = new THREE.Mesh(nuggetGeo, nuggetMat);
    m.position.set(x, walkHeight(x, z) + 0.45, z); m.castShadow = true; m.userData.back = 0;
    nuggets.add(m);
  }

  const kindOf = t => TALKS[t.spec.area].kind;
  const v = new THREE.Vector3(), fwd = new THREE.Vector3(), right = new THREE.Vector3();
  const memberPos = (t, k, out) => {
    const mem = app.playCast?.groups[t.i]?.members?.find(x => x.m === t.spec.members[k]);
    if (mem?.obj && mem.obj.parent?.visible) return mem.obj.getWorldPosition(out);
    const [ax, az] = t.spec.members[k]?.at || [0, 0], x = t.spec.x + ax, z = t.spec.z + az;
    return out.set(x, walkHeight(x, z), z);
  };
  const place = (el, p, w, h) => {
    v.copy(p).project(camera);
    if (v.z > 1 || Math.abs(v.x) > 1.1 || Math.abs(v.y) > 1.1) return false;
    el.style.left = ((v.x + 1) / 2 * w) + 'px'; el.style.top = ((1 - v.y) / 2 * h) + 'px';
    return true;
  };
  // Direction words a child can follow, from where the camera looks.
  const pointAt = (x, z, from) => {
    camera.getWorldDirection(fwd); fwd.y = 0; fwd.normalize(); right.set(-fwd.z, 0, fwd.x);
    const dx = x - from.x, dz = z - from.z, ahead = dx * fwd.x + dz * fwd.z, side = dx * right.x + dz * right.z;
    arrow.style.transform = `rotate(${Math.atan2(side, ahead) * 180 / Math.PI - 90}deg)`;
    return Math.round(Math.hypot(dx, dz)) + ' m';
  };

  function update(time, { cinematic = false } = {}) {
    const playing = game.active, flow = app.adventureFlow?.mode || 'map', mode = playing ? 'play' : flow; // the side Play button walks without the Map trip
    const hidden = cinematic || document.body.classList.contains('ui-hidden');
    layer.hidden = guide.hidden = hidden; coinPill.hidden = hidden || mode === 'map';
    const me = playing ? game.pos : camera.position, w = innerWidth, h = innerHeight;

    // Nuggets: walk into one in Play mode; each comes back after a while.
    for (const m of nuggets.children) {
      if (!m.visible && time > m.userData.back) m.visible = true;
      if (!m.visible) continue;
      m.rotation.y = time * 1.2 + m.position.x;
      if (playing && Math.hypot(m.position.x - me.x, m.position.z - me.z) < 1.3) {
        m.visible = false; m.userData.back = time + NUGGET_BACK; coins++; keep(COIN_KEY, coins); showCoins();
        if (audio.ctx) audio.chime({ isTrusted: true }); // only once sound was started by a real click
      }
    }

    // Bubbles for the nearest two groups in range.
    const near = talks.filter(Boolean).map(t => [t, Math.hypot(t.spec.x - me.x, t.spec.z - me.z)])
      .filter(([, d]) => d < NEAR && mode !== 'map').sort((a, b) => a[1] - b[1]).slice(0, 2).map(([t]) => t);
    let talkingNow = null;
    for (const t of talks) {
      if (!t) continue;
      if (hidden || !near.includes(t)) { t.el.hidden = true; if (t.start !== null) { t.start = null; t.visits++; } continue; }
      if (t.start === null) { t.start = time; t.lines = linesFor(t.spec.area, t.visits); t.kind.textContent = kindOf(t); }
      const n = Math.floor((time - t.start) / LINE_SECONDS), line = t.lines[n % t.lines.length];
      if (n >= t.lines.length && !heard.has(t.spec.area)) { heard.add(t.spec.area); keep(HEARD_KEY, [...heard]); }
      t.say.textContent = line[1];
      memberPos(t, line[0], v); v.y += 2.3;
      t.el.hidden = !place(t.el, v, w, h);
      t.el.classList.toggle('left', line[0] % 2 === 1);
      talkingNow ??= t;
    }

    // What to do next.
    let say = '', target = null;
    if (mode === 'map' || mode === 'flying') say = coins < JAR ? 'Open the Map and tap Crystal Mine to find gold coins!' : 'Open the Map and pick any place to visit!';
    else if (!playing) say = 'Press Play, then walk with W A S D or the arrow pad.';
    else {
      const nugget = coins < JAR && nuggets.children.filter(m => m.visible)
        .map(m => [m, Math.hypot(m.position.x - me.x, m.position.z - me.z)]).sort((a, b) => a[1] - b[1])[0];
      if (nugget && nugget[1] < 30) { target = nugget[0].position; say = 'Walk into the gold nugget to get a coin!'; }
      else if (talkingNow) say = `${kindOf(talkingNow)}: listen to your friends!`;
      else if (nugget && nugget[1] < 60) { target = nugget[0].position; say = 'Gold nuggets this way!'; }
      else if (!coins && Math.hypot(MINE.x - me.x, MINE.z - me.z) > 60) say = `Get ${JAR} gold coins: Map → Crystal Mine → Play.`;
      else {
        const next = talks.filter(t => t && !heard.has(t.spec.area))
          .map(t => [t, Math.hypot(t.spec.x - me.x, t.spec.z - me.z)]).sort((a, b) => a[1] - b[1])[0];
        if (next && next[1] < 120) { target = next[0].spec; say = `Friends are here: ${kindOf(next[0])}. Follow the arrow!`; }
        else if (next) say = `Next: Map → ${placeNear(next[0].spec)} to meet more friends.`;
        else say = coins >= JAR ? 'Treasure jar full! Now find the 10 hidden stars ⭐' : 'Collect more gold at the Crystal Mine!';
      }
    }
    if (target) say += '  ' + pointAt(target.x, target.z, me);
    arrow.hidden = !target; guideText.textContent = say;
  }
  const placeNear = s => PLACES.map(p => [p[0], Math.hypot(p[2] - s.x, p[3] - s.z)]).sort((a, b) => a[1] - b[1])[0][0];

  return { update, nuggets, get coins() { return coins; }, get heard() { return [...heard]; }, guide, layer };
}
