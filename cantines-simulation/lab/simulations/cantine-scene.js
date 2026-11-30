import * as THREE from 'three';
import { serviceState } from '../public/simulations/cantines-engine.mjs';

/**
 * A deterministic, seekable set, shared by the article and future film captures.
 * People illustrate the action; only serviceState and the individual plate stock
 * count portions. There is deliberately no private RAF, clock or random source.
 */
export function createCantineScene(container, { reducedMotion = false } = {}) {
  const C = {
    paper: 0xf7faf9, ink: 0x243a48, wall: 0xe5eeed, mint: 0x92b7a4,
    jade: 0x3f786d, blue: 0xa5c6d9, coral: 0xdc8276, yellow: 0xe8c97c,
    white: 0xffffff, floor: 0xe9efee, metal: 0xc9d7d7,
  };
  const geometries = new Set();
  const materials = new Set();
  let disposed = false;
  let width = 1;
  let height = 1;
  let lastState;
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
  renderer.setPixelRatio(Math.min(globalThis.devicePixelRatio || 1, 1.75));
  renderer.setClearColor(C.paper, 0);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.domElement.setAttribute('aria-hidden', 'true');
  renderer.domElement.style.cssText = 'display:block;width:100%;height:100%;';
  container.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  const camera = new THREE.OrthographicCamera(-12, 12, 9, -9, .1, 100);
  camera.position.set(17, 18, 24);
  camera.lookAt(0, .9, 0);
  const light = new THREE.DirectionalLight(0xfffaf1, 2.1);
  light.position.set(-7, 19, 12);
  light.castShadow = true;
  light.shadow.mapSize.set(1024, 1024);
  Object.assign(light.shadow.camera, { left: -14, right: 14, top: 14, bottom: -14, near: .1, far: 60 });
  light.shadow.normalBias = .045;
  light.shadow.bias = -.0001;
  light.shadow.radius = 3;
  scene.add(light, new THREE.HemisphereLight(0xffffff, 0x9eaaa5, 2.0));
  const set = new THREE.Group();
  scene.add(set);

  const materialCache = new Map();
  function mat(color, roughness = .88) {
    const key = `${color}-${roughness}`;
    if (!materialCache.has(key)) {
      const value = new THREE.MeshStandardMaterial({ color, roughness, metalness: 0 });
      materials.add(value);
      materialCache.set(key, value);
    }
    return materialCache.get(key);
  }
  const lineMaterial = new THREE.LineBasicMaterial({ color: C.ink, transparent: true, opacity: .52 });
  materials.add(lineMaterial);
  function mesh(geometry, color, parent = set, outline = false) {
    geometries.add(geometry);
    const result = new THREE.Mesh(geometry, mat(color));
    result.castShadow = true;
    result.receiveShadow = true;
    parent.add(result);
    if (outline) {
      const edges = new THREE.EdgesGeometry(geometry, 38);
      geometries.add(edges);
      result.add(new THREE.LineSegments(edges, lineMaterial));
    }
    return result;
  }
  function box(w, h, d, color, x, y, z, parent = set, outline = true) {
    const m = mesh(new THREE.BoxGeometry(w, h, d), color, parent, outline);
    m.position.set(x, y, z);
    return m;
  }
  function cyl(rt, rb, h, color, x, y, z, parent = set, segments = 16) {
    const m = mesh(new THREE.CylinderGeometry(rt, rb, h, segments), color, parent);
    m.position.set(x, y, z);
    return m;
  }
  function sphere(radius, color, x, y, z, parent = set, scale = [1, 1, 1]) {
    const m = mesh(new THREE.SphereGeometry(radius, 16, 12), color, parent);
    m.position.set(x, y, z);
    m.scale.set(...scale);
    return m;
  }
  function line(points, color = C.ink, parent = set) {
    const geometry = new THREE.BufferGeometry().setFromPoints(points.map(p => new THREE.Vector3(...p)));
    const material = new THREE.LineBasicMaterial({ color });
    geometries.add(geometry); materials.add(material);
    const result = new THREE.Line(geometry, material);
    parent.add(result);
    return result;
  }

  // Architecture: an open French school refectory, not a floating dashboard.
  box(18, .24, 13, C.floor, 0, -.12, .1);
  box(18, .1, .18, C.ink, 0, -.05, 6.62);
  box(18, 3.9, .22, C.wall, 0, 1.95, -6.3);
  box(.22, 3.9, 8.3, C.wall, -8.9, 1.95, -2.25);
  box(18, .65, .25, C.mint, 0, .325, -6.13);
  box(.25, .65, 8.3, C.mint, -8.76, .325, -2.25);
  // Tall, recessed daylight windows and a low sill.
  [-6.7, -3.1].forEach(x => {
    box(2.9, 2.4, .08, C.blue, x, 2.25, -6.12, set, false);
    box(3.05, .12, .32, C.white, x, 1.02, -5.97);
    box(.08, 2.43, .15, C.white, x, 2.25, -5.99);
    box(2.9, .08, .15, C.white, x, 2.55, -5.99);
  });
  // A hatch, kitchen shelving, utensils, and a steam-free pot (no fake data).
  box(6.3, 2.5, .13, 0xc9dad5, 3.5, 2.16, -6.08);
  box(6.4, .14, .82, C.white, 3.5, 1.08, -5.7);
  box(5.5, .12, .65, C.white, 3.7, 2.72, -5.66);
  [2.0, 2.65, 3.3].forEach((x, i) => cyl(.22, .22, .45 + i * .06, [C.yellow, C.blue, C.coral][i], x, 3.0, -5.65));
  box(1.4, .05, .48, C.ink, 5.25, 1.2, -5.65);
  cyl(.46, .4, .55, C.metal, 5.25, 1.48, -5.65);
  cyl(.48, .48, .07, C.white, 5.25, 1.79, -5.65);
  sphere(.08, C.ink, 5.25, 1.88, -5.65);
  // Serving counter: an open front and visible remaining portions.
  box(11.8, 1.03, 1.38, C.mint, .0, .57, -2.75);
  box(12.2, .16, 1.65, C.white, .0, 1.15, -2.75);
  box(11.6, .12, .07, C.jade, 0, .84, -2.02);
  // The open hatch keeps the cook's face and hands visible from the camera.
  [-4.8, 4.8].forEach(x => box(.07, .8, .07, C.metal, x, 1.62, -3.29));
  box(10.0, .055, .08, C.metal, 0, 2.02, -3.29);
  // Tray rail facing the reader, cutlery pots and a water jug.
  box(12.0, .07, .23, C.metal, 0, .99, -1.77);
  cyl(.17, .13, .35, C.coral, -5.25, 1.4, -2.22);
  for (let i = 0; i < 5; i++) {
    const cutlery = box(.025, .45, .025, C.ink, -5.32 + i * .035, 1.73, -2.22, set, false);
    cutlery.rotation.z = (i - 2) * .1;
  }
  cyl(.2, .25, .55, C.blue, 4.9, 1.5, -2.22);
  // Tables, benches, bowls: the room carries the subject even when paused.
  const tablePositions = [[-5.2, 1.65], [-.7, 2.6], [4.0, 3.55]];
  for (const [x, z] of tablePositions) {
    box(3.2, .14, 1.65, C.white, x, .97, z);
    for (const dx of [-1.18, 1.18]) for (const dz of [-.51, .51]) box(.11, .9, .11, C.jade, x + dx, .45, z + dz, set, false);
    for (const dz of [-1.17, 1.17]) {
      box(2.95, .12, .44, C.blue, x, .52, z + dz);
      for (const dx of [-1.05, 1.05]) box(.1, .45, .28, C.jade, x + dx, .26, z + dz, set, false);
    }
    cyl(.1, .14, .25, C.metal, x, 1.17, z);
  }
  // Plant and wall clock anchor the scale without decorative labels.
  cyl(.36, .29, .48, C.white, 7.8, .24, -5.2);
  cyl(.035, .04, 1.25, C.jade, 7.8, 1.0, -5.2, set, 8);
  [[-.23,1.1],[.24,1.35],[-.1,1.55]].forEach(([dx,y],i) => {
    const leaf = sphere(.33, i % 2 ? C.mint : C.jade, 7.8 + dx, y, -5.2, set, [.7, .38, 1.2]);
    leaf.rotation.z = dx;
  });
  const clock = new THREE.Group(); clock.position.set(.15, 3.01, -6.0); set.add(clock);
  const clockFace = cyl(.47, .47, .08, C.white, 0, 0, 0, clock, 40); clockFace.rotation.x = Math.PI / 2;
  for (let i=0;i<12;i++) {
    const a=i/12*Math.PI*2;
    const tick=box(.025,.06,.02,C.ink,Math.sin(a)*.38,Math.cos(a)*.38,.06,clock,false); tick.rotation.z=-a;
  }
  const minuteHand = new THREE.Group(); clock.add(minuteHand); box(.025,.31,.02,C.ink,0,.13,.08,minuteHand,false);
  const hourHand = new THREE.Group(); clock.add(hourHand); box(.035,.22,.02,C.ink,0,.09,.1,hourHand,false);
  sphere(.035,C.coral,0,0,.12,clock);

  // Exact stock: every shallow bowl instance is one prepared portion.
  const stockGeometry = new THREE.CylinderGeometry(.13,.115,.034,14);
  geometries.add(stockGeometry);
  const portions = new THREE.InstancedMesh(stockGeometry, mat(C.white), 500);
  portions.castShadow = true; portions.receiveShadow = true;
  set.add(portions);
  const instance = new THREE.Object3D();
  for (let i=0;i<500;i++) {
    const stack=Math.floor(i/25), level=i%25;
    instance.position.set(-3.8+(stack%10)*.58, 1.26+level*.034, -2.55-Math.floor(stack/10)*.41);
    instance.updateMatrix(); portions.setMatrixAt(i,instance.matrix);
  }
  portions.instanceMatrix.needsUpdate = true;

  const skins=[0xc68f72,0x875f4d,0xe2b69b,0xa8765e];
  const coats=[C.blue,C.coral,C.mint,0xe3d5bb,0xa9b1c6,C.yellow];
  function person(index, { chef = false } = {}) {
    const root=new THREE.Group(); set.add(root);
    const skin=skins[index%skins.length];
    const body=new THREE.Group(); root.add(body);
    // Slightly elongated proportions and quiet faces, avoiding toy-like joints.
    const torso=cyl(.205,.27,.57,chef?C.white:coats[index%coats.length],0,.87,0,body,8);
    torso.scale.z=.66;
    if (chef) box(.28,.46,.05,C.jade,0,.82,.155,body,false);
    const legs=[];
    for (const sign of [-1,1]) {
      const leg=new THREE.Group(); leg.position.set(sign*.11,.61,0); body.add(leg);
      cyl(.066,.06,.43,C.ink,0,-.21,0,leg,8);
      box(.15,.1,.28,C.ink,0,-.46,.065,leg,false); legs.push(leg);
    }
    const head=new THREE.Group(); head.position.set(0,1.42,0); body.add(head);
    sphere(.225,skin,0,0,0,head,[.86,1.1,.8]);
    for (const sign of [-1,1]) sphere(.044,skin,sign*.2,-.012,0,head,[.65,1,.7]);
    if (chef) {
      cyl(.21,.21,.12,C.white,0,.235,0,head);
      cyl(.25,.21,.26,C.white,0,.405,0,head,10);
      box(.4,.045,.33,C.jade,0,.24,0,head,false);
    } else {
      const hair=sphere(.23,[0x3f3332,0x514039,0x302f32][index%3],0,.1,-.025,head,[.9,.73,.82]);
      if(index%3===1) sphere(.105,0x514039,0,.04,-.2,head);
      if(index%3===2) hair.rotation.z=.16;
    }
    const eyes=[];
    for(const sign of [-1,1]) {
      const eye=sphere(.02,C.ink,sign*.075,.016,.161,head,[.75,1.15,.55]); eyes.push(eye);
      const brow=box(.055,.012,.01,C.ink,sign*.075,.075,.164,head,false); brow.rotation.z=sign*.1;
    }
    sphere(.022,skin,0,-.021,.185,head,[.9,1.2,1]);
    const mouth=line([[-.048,-.078,.17],[0,-.094,.185],[.048,-.078,.17]],C.ink,head);
    const arms=[];
    for(const sign of [-1,1]) {
      const arm=new THREE.Group(); arm.position.set(sign*.245,1.07,0); body.add(arm);
      cyl(.07,.06,.28,chef?C.white:coats[index%coats.length],0,-.115,0,arm,8);
      cyl(.051,.046,.27,skin,0,-.37,0,arm,8);
      sphere(.057,skin,0,-.52,0,arm); arms.push(arm);
    }
    const tray=new THREE.Group(); tray.position.set(0,.91,.42); body.add(tray);
    box(.61,.035,.42,C.coral,0,0,0,tray);
    cyl(.13,.115,.04,C.white,0,.04,0,tray);
    sphere(.071,C.yellow,0,.08,.015,tray,[1,.45,1]);
    sphere(.043,C.jade,.045,.085,-.037,tray);
    cyl(.045,.04,.11,C.blue,-.22,.07,-.06,tray,10);
    tray.visible=false;
    return {root,body,head,legs,arms,mouth,eyes,tray};
  }

  const chef=person(1,{chef:true}); chef.root.position.set(-3.2,0,-4.15); chef.root.scale.setScalar(1.12);
  const walkers=Array.from({length:12},(_,i)=>person(i));
  const seated=Array.from({length:8},(_,i)=>{
    const p=person(i+4); const [x,z]=tablePositions[Math.floor(i/3)];
    const side=i%2===0?1:-1;
    p.root.position.set(x+(i%3-1)*.8,0,z+side*.99);p.root.rotation.y=side>0?Math.PI:0;
    p.body.position.y=-.17;p.legs.forEach(l=>{l.rotation.x=-Math.PI/2;});
    p.arms.forEach((a,j)=>{a.rotation.x=-.75;a.rotation.z=j===0?-.1:.1;});
    p.tray.visible=true;
    return p;
  });
  // Waiting diners are a narrative cue; exact people affected are in HTML counters.
  const waiting=Array.from({length:3},(_,i)=>{
    const p=person(i+2);p.root.position.set(5.9+i*.55,0,-.6+i*.5);p.root.rotation.y=-.7;
    p.head.rotation.z=(i%2?1:-1)*.11;p.mouth.rotation.z=Math.PI;p.mouth.position.y=-.17;
    return p;
  });

  const route=[new THREE.Vector3(8.1,0,1.1),new THREE.Vector3(6.1,0,-.75),new THREE.Vector3(-3.0,0,-1.0),new THREE.Vector3(-3.0,0,5.6),new THREE.Vector3(1.8,0,5.6)];
  const lengths=route.slice(1).map((p,i)=>p.distanceTo(route[i]));
  const routeLength=lengths.reduce((a,b)=>a+b,0);
  function pointOnRoute(fraction) {
    let distance=fraction*routeLength;
    for(let i=0;i<lengths.length;i++) {
      if(distance<=lengths[i] || i===lengths.length-1) return {point:route[i].clone().lerp(route[i+1],Math.min(1,distance/lengths[i])),angle:Math.atan2(route[i+1].x-route[i].x,route[i+1].z-route[i].z)};
      distance-=lengths[i];
    }
    return {point:route.at(-1).clone(),angle:0};
  }
  const pickupFraction=(lengths[0]+lengths[1])/routeLength;
  const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));

  function resize() {
    if(disposed)return;
    const bounds=container.getBoundingClientRect();
    width=Math.max(1,bounds.width);height=Math.max(1,bounds.height||width*.66);
    const aspect=width/height;
    const halfHeight=Math.max(8.5,11.8/aspect);
    camera.left=-halfHeight*aspect;camera.right=halfHeight*aspect;
    camera.top=halfHeight;camera.bottom=-halfHeight;
    camera.updateProjectionMatrix();renderer.setSize(width,height,false);
  }

  function render({time=0,prepared=200,attendance=185,phase,highlight}={}) {
    if(disposed)throw new Error('Cette scène a été libérée.');
    // Keep user-supplied values within the same valid domain as settleMeal.
    if(!Number.isInteger(prepared)||prepared<0||!Number.isInteger(attendance)||attendance<0)throw new RangeError('prepared et attendance doivent être des entiers positifs ou nuls.');
    const t=clamp(Number.isFinite(time)?time:0,0,18);
    // Shared editorial clock: 2 s to establish the room, 14 s of service,
    // 2 s to inspect the final state. The host uses the same mapping.
    const progress=clamp((t-2)/14,0,1);
    const state=serviceState({prepared,attendance},progress);
    portions.count=Math.min(500,state.remaining);
    minuteHand.rotation.z=-(Math.PI*1.5+progress*Math.PI*1.5);
    hourHand.rotation.z=-(Math.PI*2*(11.75+progress*.75)/12);
    const serviceTime=Math.max(0,t-2);
    const moveTime=reducedMotion?Math.round(serviceTime*2)/2:serviceTime;
    const shortageRatio=attendance?Math.max(0,attendance-prepared)/attendance:0;
    walkers.forEach((p,i)=>{
      const delay=i*.38;
      const cycle=(moveTime-delay)/5.9;
      const f=cycle-Math.floor(cycle);
      const isWaiting=state.waitingForBackup>0;
      const visible=serviceTime>delay && t<16 && !isWaiting && attendance>0;
      p.root.visible=visible;
      if(!visible)return;
      const pose=pointOnRoute(f);
      p.root.position.copy(pose.point);p.root.rotation.y=pose.angle;
      const gait=reducedMotion?0:Math.sin(moveTime*10+i*.9);
      p.body.position.y=Math.abs(gait)*.025;
      p.legs[0].rotation.x=gait*.3;p.legs[1].rotation.x=-gait*.3;
      const holding=f>pickupFraction;
      p.tray.visible=holding;
      p.arms.forEach((a,j)=>{a.rotation.x=holding?-.86:(j?gait:-gait)*.24;a.rotation.z=holding?(j?.12:-.12):0;});
      p.head.rotation.y=Math.sin(moveTime*.5+i)*.07;
    });
    seated.forEach((p,i)=>{
      p.root.visible=state.served>(i+1)*Math.max(1,attendance/14);
      p.head.rotation.x=reducedMotion?0:Math.sin(moveTime*1.3+i)*.035;
    });
    waiting.forEach((p,i)=>{p.root.visible=state.waitingForBackup>0 && i<Math.min(3,state.waitingForBackup);});
    // The cook reaches toward portions as service advances; then looks at stock.
    const reach=reducedMotion?0:Math.max(0,Math.sin(moveTime*2.1));
    chef.arms[0].rotation.x=-.45-reach*.7;
    chef.arms[1].rotation.x=-.2-reach*.25;
    chef.head.rotation.y=state.waitingForBackup>0?.44:-.12;
    chef.head.rotation.z=state.waitingForBackup>0?-.12:0;
    chef.root.rotation.y=state.waitingForBackup>0?-.35:0;
    // Film hosts can use semantic focus without moving the reading surface.
    if(highlight==='stock'||phase==='preparation') camera.zoom=1.04;
    else camera.zoom=1;
    camera.updateProjectionMatrix();
    renderer.render(scene,camera);
    lastState={
      ...state,
      leftovers:progress===1?state.remaining:0,
      shortages:state.waitingForBackup,
      complete:progress===1,
      prepared,attendance,
      shortageRatio,
    };
    return lastState;
  }

  function dispose() {
    if(disposed)return;disposed=true;
    geometries.forEach(g=>g.dispose());materials.forEach(m=>m.dispose());
    light.shadow.dispose();renderer.dispose();renderer.domElement.remove();
    scene.clear();
  }
  resize();render({time:0});
  return {
    render,resize,dispose,
    get state(){return lastState;},
    canvas:renderer.domElement,
    metadata:Object.freeze({
      duration:18,
      note:'Les personnages illustrent le service en accéléré ; ils ne représentent pas un décompte des convives. Les compteurs suivent les quantités exactes du modèle.',
      deterministic:true,
      assets:'Décor et personnages originaux construits en géométrie Three.js ; aucune génération vidéo.',
    }),
  };
}
