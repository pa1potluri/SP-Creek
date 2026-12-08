import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { walkHeight } from '../world.js';

const THEMES = {
  'Town square': ['#ffd191', 'moon'], 'Honey Bun Café': ['#ffc2ad', 'cake'],
  'Train station': ['#b8dfff', 'clock'], 'River': ['#a7e8e1', 'pinwheel'],
  'Willow Creek': ['#f0bfd5', 'tree'], 'Firefly forest': ['#b9ef9b', 'mushroom'],
  'Meadow': ['#ffd7a3', 'flower'], 'Crystal Mine': ['#b8d8ff', 'crystal'],
  'Balloon hill': ['#e8d3ff', 'cloud'], 'Sunset beach': ['#ffcbaa', 'pearl'],
  'Playground': ['#ffd3ea', 'rainbow'], 'Camping': ['#ffca85', 'lantern'],
  'Pony farm': ['#ffe8a5', 'horseshoe'], 'Old Hollow': ['#c3f1dd', 'moon'],
  'Old Hollow, dark end': ['#8c91c3', 'hollow'],
};

export function castStageViews(groups) {
  return groups.map(s => ({
    name: `${s.area} — cast stage`, group: 'Dream cast scenes', duration: 32, loop: true, clearance: 1.5,
    sample(t, out) {
      const u = .5 - .5 * Math.cos(t / 32 * Math.PI * 2);
      const cafe = s.area === 'Honey Bun Café';
      const x = cafe ? .5 + u : s.x + (s.area.endsWith('dark end') ? -3 + u : 7 - u * 3);
      const z = cafe ? s.z + 6 : s.z + 10;
      out.pos.set(x, Math.max(walkHeight(x, z) + 2.8, walkHeight(s.x, s.z) + 3.4), z);
      out.look.set(s.x + .5, walkHeight(s.x, s.z) + 1.8, s.z - .7);
    },
  }));
}

export function buildCastStages(scene, groups) {
  const root = new THREE.Group(); root.name = 'Dream cast stages'; scene.add(root);
  const canvas = document.createElement('canvas'); canvas.width = canvas.height = 64;
  const ctx = canvas.getContext('2d'), gradient = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
  gradient.addColorStop(0, 'rgba(255,255,255,.65)'); gradient.addColorStop(.3, 'rgba(255,255,255,.18)'); gradient.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = gradient; ctx.fillRect(0, 0, 64, 64);
  const halo = new THREE.CanvasTexture(canvas), stages = [];
  const lights = Array.from({ length: 2 }, () => { const l = new THREE.PointLight('#ffffff', 0, 16, 2); root.add(l); return l; });
  groups.forEach((s, index) => {
    if (!THEMES[s.area]) return; // e.g. the town campfire: the fire is its own focal piece
    const [color, kind] = THEMES[s.area], dark = kind === 'hollow';
    const g = new THREE.Group(); g.name = `${s.area} stage`; root.add(g);
    const y = walkHeight(s.x, s.z), focal = new THREE.Group();
    g.position.set(s.x, y, s.z); focal.position.set(.5, 0, -2.6); g.add(focal);
    if (kind === 'cake') focal.position.set(-.3, 0, -1.1);
    const cream = new THREE.MeshLambertMaterial({ color: dark ? '#363b50' : '#f6dfbd' });
    const glow = new THREE.MeshLambertMaterial({ color, emissive: color, emissiveIntensity: dark ? .15 : .55 });
    const wood = new THREE.MeshLambertMaterial({ color: dark ? '#303342' : '#ac8668' });
    const buckets = new Map();
    function solid(geo, mat, x, h, z, scale = [1, 1, 1], rotation = 0) {
      geo.scale(...scale); geo.rotateZ(rotation); geo.translate(x, h, z);
      if (!buckets.has(mat)) buckets.set(mat, []); buckets.get(mat).push(geo);
    }
    const ball = (x,h,z,r,mat=glow,scale=[1,1,1]) => solid(new THREE.SphereGeometry(r,12,8),mat,x,h,z,scale);
    const pole = (x,h,z,height,mat=wood) => solid(new THREE.CapsuleGeometry(.08,height,3,8),mat,x,h,z);
    const ring = (x,h,z,r,arc=Math.PI*2,mat=glow) => solid(new THREE.TorusGeometry(r,.12,6,32,arc),mat,x,h,z);
    if (kind === 'cake') {
      solid(new THREE.CylinderGeometry(.8,.65,.6,16),cream,0,.5,0);
      ball(0,.95,0,.85,glow,[1,.55,1]); ball(0,1.45,0,.18);
      pole(0,2.05,0,.65); ball(0,2.45,0,.12);
    } else if (kind === 'mushroom' || kind === 'flower' || kind === 'tree') {
      for (let i=0;i<3;i++) {
        const x=(i-1)*1.1,h=1.6+(i%2)*.8; pole(x,h/2,0,h,cream);
        if (kind === 'mushroom') ball(x,h,0,.8,glow,[1,.45,1]);
        else if (kind === 'tree') { ball(x,h,0,.85,glow); ball(x+.45,h+.55,0,.55); }
        else { for(let j=0;j<5;j++){const a=j*Math.PI*2/5;ball(x+Math.cos(a)*.5,h+Math.sin(a)*.5,0,.36);} ball(x,h,.2,.25,cream); }
      }
    } else if (kind === 'crystal') {
      for(let i=0;i<5;i++){const h=1.4+(i%3)*.65;solid(new THREE.OctahedronGeometry(.65),glow,(i-2)*.65,h*.55,0,[.7,h,1]);}
    } else if (kind === 'cloud') {
      for(let i=0;i<5;i++)ball((i-2)*.5,3.1+(i%2)*.2,0,.65,cream,[1,.65,1]);
      for(let i=0;i<3;i++){pole((i-1)*.8,2.25,0,.9,cream);ball((i-1)*.8,1.7,0,.18);}
    } else if (kind === 'pearl') {
      for(let i=0;i<7;i++){const a=i/6*Math.PI;ball(Math.cos(a)*.8,.3+Math.sin(a)*.5,-.2,.4,cream,[.8,1.4,.5]);}ball(0,.55,.2,.45);
    } else if (kind === 'rainbow') {
      [glow,cream,wood].forEach((m,i)=>ring(0,2.2,0,1.3+i*.3,Math.PI,m));
      for(const x of [-1.9,1.9]){pole(x,1.1,0,2.1,cream);ball(x,2.2,0,.25);}
    } else if (kind === 'horseshoe') {
      ring(0,1.8,0,1,Math.PI*1.5);pole(0,.4,0,.6,cream);
    } else if (kind === 'clock') {
      pole(0,1.5,0,2.8);ball(0,3,0,.75,cream,[1,1,.2]);ring(0,3,.16,.69);
      solid(new THREE.CapsuleGeometry(.035,.4,3,6),wood,0,3.2,.2);solid(new THREE.CapsuleGeometry(.035,.35,3,6),wood,.18,3,.2,[1,1,1],Math.PI/2);
    } else if (kind === 'pinwheel') {
      pole(0,1.3,0,2.5);for(let i=0;i<6;i++){const a=i*Math.PI/3;ball(Math.cos(a)*.65,2.6+Math.sin(a)*.65,0,.4,glow,[1,.5,.4]);}ball(0,2.6,.1,.2,cream);
    } else if (kind === 'lantern') {
      pole(0,1.65,0,3.2);ring(0,3.1,0,.55,Math.PI,cream);ball(.5,2.6,0,.4,glow,[.8,1.2,.8]);
    } else {
      ring(0,3.4,0,dark?2.8:.9,dark?Math.PI:Math.PI*1.5);
      if(dark){
        for(const x of [-2.8,2.8])pole(x,1.6,0,3.2);
        // A local canopy and backdrop hold this corner in shade without changing the valley sky.
        solid(new THREE.SphereGeometry(1,16,8,0,Math.PI*2,0,Math.PI/2),wood,0,2,-1,[5,3,3.4]);
      }else{pole(0,1.3,0,2.4,cream);ball(1,3.5,0,.14);}
    }
    // All stage props sit behind the cast, leaving the playing space and approach open.
    for(const [mat,geos]of buckets){const mesh=new THREE.Mesh(mergeGeometries(geos),mat);mesh.castShadow=mesh.receiveShadow=true;focal.add(mesh);geos.forEach(geo=>geo.dispose());}
    const spriteMat = new THREE.SpriteMaterial({ map:halo,color,transparent:true,opacity:dark?.12:.55,depthWrite:false,blending:THREE.AdditiveBlending });
    const sparks=[];
    for(let i=0;i<12;i++){const spark=new THREE.Sprite(spriteMat);spark.scale.setScalar(dark?3:.5);g.add(spark);sparks.push(spark);}
    const fog=[];
    if(dark)for(let i=0;i<7;i++){
      const m=new THREE.SpriteMaterial({map:halo,color:'#69768f',transparent:true,opacity:.22,depthWrite:false});
      const puff=new THREE.Sprite(m);puff.scale.set(5,1.1,1);g.add(puff);fog.push(puff);
    }
    stages.push({spec:s,root:g,focal,glow,sparks,fog,dark,color,index});
  });
  function update(time,camera){
    const nearby=stages.map(s=>({s,d:Math.hypot(camera.position.x-s.spec.x,camera.position.z-s.spec.z)})).sort((a,b)=>a.d-b.d);
    for(const {s,d}of nearby){
      s.root.visible=d<85;if(!s.root.visible)continue;
      s.glow.emissiveIntensity=s.dark?.1+.12*(.5+.5*Math.sin(time*5.3)*Math.sin(time*2.7)):.55;
      s.sparks.forEach((spark,i)=>{const a=i*2.399+time*.09;const r=2.5+(i%4)*.55;spark.position.set(Math.cos(a)*r,.7+(i%5)*.55+Math.sin(time*.7+i)*.25,Math.sin(a)*r);});
      s.fog.forEach((p,i)=>p.position.set(Math.sin(time*.12+i*1.9)*3,.25+(i%2)*.25,-2+(i%3)*1.6));
    }
    lights.forEach((l,i)=>{const entry=nearby[i];if(!entry||entry.d>50){l.intensity=0;return;}const s=entry.s;l.color.set(s.color);l.position.set(s.spec.x+.5,walkHeight(s.spec.x,s.spec.z)+2.7,s.spec.z-1);l.intensity=s.dark?1.1+.45*Math.sin(time*4.7)*Math.sin(time*1.9):9;});
  }
  return {root,stages,lights,update};
}
