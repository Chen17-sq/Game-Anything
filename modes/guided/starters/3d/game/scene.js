import * as THREE from './assets/three/three.module.js';
import { makeScout } from './drone.js';
import { portraitLens } from './focus.js';
import { storm } from './weather.js';
import { buildStation } from './station-art.js';
import { makeRenderer } from './three/renderer.js';
import { lensPass } from './three/optics.js';
import { Cast } from './life/cast.js';
import { Dialogue, lifeWitness, makeBubble } from './life/stage.js';
import { lightDiorama, threeStage } from './life/three.js';
import { makeCameraRig } from './three/camera.js';
import { makeCharacter } from './pilot.js';
import { makeWorkshop } from './three/workshop.js';

const { ANGLES, COVER, HOLD_TICKS, PULSE_RANGE, RELAY, RELAY_AT, SHIELD, YAW_STEP, layout, shieldOpen } = window.RelayArena;

const palette = {
  trench: 0x0f1a31, foot: 0x162338, concrete: 0x66788a, trim: 0xff7825,
  alloy: 0x46778e, shell: 0xff9a33, chalk: 0xfff3cb, light: 0x6cffff,
};
const boxGeometry = new THREE.BoxGeometry(1, 1, 1);
const cylinderGeometry = new THREE.CylinderGeometry(1, 1, 1, 12);
const octaGeometry = new THREE.OctahedronGeometry(1);
const materials = new Map();

function material(color, flat = false) {
  const key = color * 2 + Number(flat);
  if (!materials.has(key)) {
    const Material = flat ? THREE.MeshBasicMaterial : THREE.MeshLambertMaterial;
    materials.set(key, new Material({ color }));
  }
  return materials.get(key);
}

function mesh(parent, geometry, color, x, y, z, sx, sy, sz, flat) {
  const part = new THREE.Mesh(geometry, material(color, flat));
  part.position.set(x, y, z);
  part.scale.set(sx, sy, sz);
  parent.add(part);
  return part;
}

const box = (parent, color, x, y, z, w, h, d, flat = false) =>
  mesh(parent, boxGeometry, color, x, y, z, w, h, d, flat);
const cylinder = (parent, color, x, y, z, radius, height) =>
  mesh(parent, cylinderGeometry, color, x, y, z, radius, height, radius);
const group = (parent) => {
  const part = new THREE.Group();
  parent.add(part);
  return part;
};

function ring(parent, x, y, z, inner, outer, color, segments = 64, arc = 2 * Math.PI) {
  const part = new THREE.Mesh(new THREE.RingGeometry(inner, outer, segments, 1, 0, arc), material(color, true));
  part.position.set(x, y, z);
  part.rotation.x = -Math.PI / 2;
  parent.add(part);
  return part;
}

function makeArena(scene) {
  const cover = COVER.map(({ x, z, w, d }, i) => ({ id: `cover-${i}`, x, z, w, d, h: i < 2 ? 1.15 : 1.75 }));
  const relay = group(scene);
  relay.position.set(RELAY.x, 0, RELAY.z);
  ring(relay, 0, 0.027, 0, RELAY.radius - 0.17, RELAY.radius, palette.foot);
  ring(relay, 0, 0.029, 0, RELAY.radius - 0.07, RELAY.radius, palette.chalk);
  ring(relay, 0, 0.028, 0, 0.29, 0.35, palette.alloy);
  const bars = [];
  for (let i = 0; i < HOLD_TICKS; i++) {
    const slot = ring(relay, 0, 0.028, 0, 1.29, 1.53, palette.concrete, 9, 2 * Math.PI / HOLD_TICKS - 0.13);
    slot.rotation.z = 2 * Math.PI * i / HOLD_TICKS + 0.06;
    bars.push(slot);
  }
  const mast = group(relay);
  mast.position.z = 0.21 - RELAY.radius;
  cylinder(mast, palette.foot, 0, 0.46, 0, 0.24, 0.92);
  cylinder(mast, palette.alloy, 0, 0.85, 0, 0.38, 0.2);
  mesh(mast, octaGeometry, palette.light, 0, 1.22, 0, 0.39, 0.49, 0.39, true);
  const relayWave = ring(relay, 0, 0.034, 0, 1.71, 1.76, palette.light);
  return { bars, mast, relayWave, cover };
}

function keeperRig(scene) {
  const rig = group(scene);
  rig.position.set(SHIELD.x, 0, SHIELD.z);
  // A caged induction coil. The split guards physically cover the live aperture.
  const shell = new THREE.SphereGeometry(1, 32, 16);
  cylinder(rig, palette.foot, 0, .14, 0, SHIELD.radius, .28);
  cylinder(rig, palette.alloy, 0, .27, 0, SHIELD.radius * .91, .09);
  cylinder(rig, palette.trench, 0, .42, 0, .48, .32);
  mesh(rig, shell, palette.alloy, 0, .81, -.09, .69, .63, .54);
  const coil = new THREE.TorusGeometry(1, .085, 8, 36);
  for (const [radius, z, color, lit] of [
    [.55, .19, palette.foot], [.48, .26, palette.trim],
    [.4, .30, palette.trench], [.32, .34, palette.light, true],
  ]) mesh(rig, coil, color, 0, .81, z, radius, radius, radius, lit);
  mesh(rig, shell, palette.trench, 0, .81, .34, .31, .31, .11);
  mesh(rig, shell, palette.light, 0, .81, .4, .19, .19, .08, true);
  const plates = [-1, 1].map((side) => {
    const hinge = group(rig);
    hinge.position.set(side * .7, .83, .51);
    cylinder(hinge, palette.alloy, 0, 0, 0, .085, 1.15);
    box(hinge, palette.foot, side * -.34, 0, 0, .69, 1.02, .11);
    box(hinge, palette.concrete, side * -.34, .04, .06, .60, .82, .045);
    box(hinge, palette.trim, side * -.6, .04, .088, .07, .82, .015, true);
    for (const y of [-.17, 0, .17]) {
      box(hinge, palette.trench, side * -.31, y, .09, .33, .054, .02).rotation.z = side * .44;
    }
    return { hinge, side };
  });
  const dash = new THREE.RingGeometry(PULSE_RANGE - 0.055, PULSE_RANGE, 3, 1, 0, 0.11);
  const border = new THREE.InstancedMesh(dash, material(palette.trim, true), 28);
  const placement = new THREE.Object3D();
  placement.rotation.x = -Math.PI / 2;
  for (let i = 0; i < border.count; i++) {
    placement.rotation.z = i * 2 * Math.PI / border.count;
    placement.updateMatrix();
    border.setMatrixAt(i, placement.matrix);
  }
  border.instanceMatrix.needsUpdate = true;
  border.position.set(SHIELD.x, 0.025, SHIELD.z);
  scene.add(border);
  return { rig, plates, border };
}

function makeEffects(scene) {
  const marker = new THREE.Mesh(
    new THREE.TorusGeometry(0.44, 0.033, 6, 28), material(palette.light, true));
  scene.add(marker);
  const burst = ring(scene, 0, 0.045, 0, 0.66, 0.73, palette.chalk, 12);
  const tracer = box(scene, palette.light, 0, 0, 0, 0.035, 0.035, 1, true);
  return { marker, burst, tracer };
}

function drawEffects({ marker, burst, tracer }, s, camera, age) {
  const e = s.event;
  const recent = e && age < 360;
  marker.visible = recent && ['scout-hit', 'scout-down', 'shield-hit', 'grounded', 'keeper-down', 'damage', 'hatch-open', 'hatch-closed'].includes(e.kind);
  burst.visible = recent && ['scout-down', 'keeper-down', 'grounded'].includes(e.kind);
  tracer.visible = recent && age < 190 && ['bolt', 'scout-hit', 'scout-down', 'shield-hit'].includes(e.kind);
  if (marker.visible) {
    marker.position.set(e.x, e.kind === 'damage' ? 1.2 : 0.93, e.z);
    marker.quaternion.copy(camera.quaternion);
    marker.scale.setScalar(0.72 + age / 290);
  }
  if (burst.visible) {
    burst.position.set(e.x, 0.045, e.z);
    burst.scale.setScalar(0.44 + age / 140);
  }
  if (tracer.visible) {
    tracer.position.set((s.x + e.x) / 2, layout.floor(s.x, s.z) + 0.79, (s.z + e.z) / 2);
    tracer.rotation.y = Math.atan2(e.x - s.x, e.z - s.z);
    tracer.scale.z = Math.hypot(e.x - s.x, e.z - s.z);
  }
}

function portrait(canvas, speaker) {
  const g = canvas.getContext('2d');
  g.fillStyle = '#' + palette.foot.toString(16).padStart(6, '0');
  g.fillRect(0, 0, 48, 44);
  g.fillStyle = '#' + palette.chalk.toString(16).padStart(6, '0');
  if (speaker === 'scout') {
    g.beginPath();
    g.moveTo(4, 25); g.lineTo(13, 10); g.lineTo(24, 15); g.lineTo(35, 10); g.lineTo(44, 25);
    g.lineTo(29, 28); g.lineTo(24, 35); g.lineTo(19, 28); g.closePath(); g.fill();
    g.fillStyle = '#' + palette.trench.toString(16).padStart(6, '0');
    g.fillRect(20, 22, 8, 5);
  } else if (speaker === 'keeper') {
    g.fillRect(7, 9, 34, 27);
    g.fillStyle = '#' + palette.trench.toString(16).padStart(6, '0');
    g.fillRect(22, 10, 4, 25);
    g.fillRect(11, 16, 4, 11);
    g.fillRect(33, 16, 4, 11);
  } else {
    g.fillStyle = speaker === 'tech' ? '#6ab4a4' : '#c66e4c';
    g.fillRect(8, 28, 32, 18);
    g.fillStyle = '#' + palette.chalk.toString(16).padStart(6, '0');
    g.beginPath(); g.ellipse(24, 21, 14, 13, 0, 0, 2 * Math.PI); g.fill();
    g.fillStyle = '#' + palette.trench.toString(16).padStart(6, '0');
    g.fillRect(12, 18, 24, 8);
    g.fillStyle = '#' + palette.light.toString(16).padStart(6, '0');
    g.fillRect(17, 20, 14, 2);
  }
}

function cueArena(cast, dialogue, s, change) {
  if (change.snap) {
    cast.reset();
    dialogue.clear();
    if (s.turn === 0) dialogue.say([
      { speaker: 'keeper', to: 'scout', key: 'life.sweep' },
      { speaker: 'scout', to: 'keeper', key: 'life.contact' },
    ]);
    return;
  }
  const { action } = change;
  cast.cue('tech', 'walk', { duration: 260 });
  const hit = s.event?.turn === s.turn;
  const movement = ['forward', 'back', 'strafe-left', 'strafe-right'].includes(action);
  const state = s.status === 'won' ? 'celebrate' : s.status === 'lost' || (hit && s.event.kind === 'damage')
    ? 'fail' : movement ? 'walk' : ['fire', 'pulse', 'hatch'].includes(action) ? 'work' : 'react';
  cast.cue('runner', state, { action, duration: 400 });
  if (s.scout.hp) cast.cue('scout', 'react', { action, look: 'runner', duration: 360 });
  if (s.keeper && hit) cast.cue('keeper', 'work', { action, look: 'runner' });
  if (s.status !== 'playing') {
    dialogue.say([{ speaker: 'runner', key: s.status === 'won' ? 'life.clear' : 'life.loss' }], { replace: true });
  } else if (hit && s.event.kind === 'scout-down' && s.keeper) {
    dialogue.say([
      { speaker: 'keeper', to: 'runner', key: 'life.stand' },
      { speaker: 'runner', to: 'keeper', key: 'life.challenge' },
    ], { replace: true });
  } else if (action === 'hatch') {
    dialogue.say([{ speaker: 'tech', to: 'runner', key: s.doorOpen ? 'life.hatchOpen' : 'life.hatchClosed' }],
      { replace: true });
  } else if (hit && s.event.kind === 'keeper-down') {
    dialogue.say([{ speaker: 'runner', key: 'life.open' }], { replace: true });
  } else if (action !== 'wait' || s.turn % 8 === 1) {
    dialogue.say([{ speaker: 'runner',
      key: hit && s.event.kind === 'damage' ? 'life.hit' : 'life.press' }]);
  }
}

export async function makeView(canvas, { gpu, post, t, dialogue: showDialogue, cameraPreset, low, inspect }) {
  const renderer = await makeRenderer(THREE, canvas, { gpu, low });
  const webgpu = canvas.dataset.renderer === 'webgpu';
  const lens = post && !low && !webgpu ? lensPass(THREE, renderer) : null;
  const focus = low || webgpu ? null : portraitLens(THREE, renderer);
  const scene = new THREE.Scene();
  // Count visible instances and unique material textures at probe time, off the render path.
  // WebGPU clears per-frame counters on animation ticks, including ticks without a redraw.
  let drawCalls;
  window.__GA_PERF__ = () => {
    let instances = 0, textureBytes = 0;
    const seen = new Set();
    scene.traverseVisible(node => {
      if (!node.material) return;
      instances += node.isInstancedMesh ? node.count : 1;
      for (const material of [node.material].flat()) {
        for (const value of Object.values(material)) {
          if (!value?.isTexture || !value.image || seen.has(value)) continue;
          seen.add(value);
          for (const face of value.isCubeTexture ? value.image : [value.image]) {
            const image = face.isTexture ? face.image : face;
            textureBytes += Math.ceil(image.width * image.height * 4 * (value.generateMipmaps ? 4 / 3 : 1));
          }
        }
      }
    });
    textureBytes += (focus?.bytes ?? 0) + (lens?.bytes ?? 0);
    return { instances, textureBytes, drawCalls };
  };
  const rig = makeCameraRig(THREE, cameraPreset);
  const { camera } = rig;
  const shadows = !low && !webgpu && !matchMedia('(max-width: 640px)').matches;
  const { key } = lightDiorama(THREE, scene, {
    sky: 0xb7deff, ground: 0x576687, fill: 1.15, strength: 3.4, position: [6, 8, -8], shadows,
  });
  if (shadows) {
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFShadowMap;
    key.shadow.mapSize.set(1024, 1024);
    Object.assign(key.shadow.camera, { left: -12, right: 12, top: 12, bottom: -12, far: 32 });
    key.shadow.camera.updateProjectionMatrix();
    key.shadow.normalBias = .018;
  }
  const rim = new THREE.DirectionalLight(0xff914d, 2.4);
  rim.position.set(-6, 3, 1);
  scene.add(rim);
  const relay = makeArena(scene);
  const station = buildStation(THREE, scene, palette);
  const introEye = new THREE.Vector3();
  const introRotation = new THREE.Quaternion();
  const introEuler = new THREE.Euler(0, 0, 0, 'YXZ');

  const workshop = makeWorkshop(THREE, scene, layout, station.workshop);
  workshop.setCutaway(1);
  const player = makeCharacter(THREE);
  const technician = makeCharacter(THREE, { coat: 0x4b8c81, helmet: 0xc4c6a6, accent: 0xffcc88 });
  scene.add(player.root, technician.root);
  const scout = makeScout(THREE, scene);
  const keeper = keeperRig(scene);
  scene.traverse(object => {
    if (object.isMesh && (object.material.isMeshLambertMaterial || object.material.isMeshPhongMaterial)) {
      object.receiveShadow = shadows;
      object.castShadow = shadows && object.geometry.type !== 'PlaneGeometry';
    }
  });
  const weather = storm(THREE, scene, low);
  const effects = makeEffects(scene);
  const cast = new Cast([
    { id: 'runner', role: 'player', at: [0, 0] },
    { id: 'tech', at: [-2.2, 1.1] },
    { id: 'scout', at: [0, 0] },
    { id: 'keeper', at: [SHIELD.x, SHIELD.z] },
  ]);
  const dialogue = new Dialogue();
  const speech = document.querySelector('#speech');
  const controls = document.querySelector('.pad');
  const bubble = makeBubble(speech, { t, portrait });
  bubble.bind(dialogue);
  const projection = threeStage(THREE, camera, canvas);
  const screenPoint = new THREE.Vector3();
  let stagedActors = [];
  window.__GA_ART_STAGE__ = () => ({ scene: 'relay-room', subjects: stagedActors });
  const screen = (x, y, z) => {
    screenPoint.set(x, y, z).project(camera);
    return { x: (screenPoint.x + 1) * canvas.clientWidth / 2, y: (1 - screenPoint.y) * canvas.clientHeight / 2 };
  };
  const witness = lifeWitness();
  window.__GA_LIFE__ = witness.read;
  const hotspotIds = ['fire', 'pulse', 'hatch'];
  const hotspots = hotspotIds.map((id) => document.querySelector(`[data-ga-action="${id}"]`));
  const point = new THREE.Vector3();
  let drawnAt = null;
  let resizePending = true;
  let event = null;
  let eventStart = 0;
  let lastFrame = null;
  let aspect = 1;

  const invalidate = () => { resizePending = true; };
  window.addEventListener('resize', invalidate);
  canvas.addEventListener('webglcontextrestored', invalidate);

  function resize() {
    const width = canvas.clientWidth;
    const height = Math.max(1, canvas.clientHeight);
    aspect = width / height;
    renderer.setPixelRatio(low ? 0.75 : Math.min(1.5, window.devicePixelRatio || 1));
    renderer.setSize(width, height, false);
    resizePending = false;
  }

  const overlaps = (a, b) => a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top;

  function placeHotspots(anchors, blocked, runnerBox) {
    const placed = [];
    const width = canvas.clientWidth;
    const height = canvas.clientHeight;
    const speechBox = speech.hidden ? null : speech.getBoundingClientRect();
    const footerBox = document.querySelector('.band.bottom').getBoundingClientRect();
    for (const [i, button] of hotspots.entries()) {
      const [x, y, z, active] = anchors[i];
      point.set(x, y, z).project(camera);
      const left = (1 + point.x) * width / 2;
      const top = (1 - point.y) * height / 2;
      const canPlace = active && !button.disabled && point.z > -1 && point.z < 1
        && left >= 24 && left <= width - 24 && top >= 72 && top < height
        && !blocked(x, y, z) && !placed.some(([px, py]) => Math.hypot(px - left, py - top) < 50);
      if (canPlace) {
        button.style.setProperty('--anchor-x', `${left}px`);
        button.style.setProperty('--anchor-y', `${top}px`);
      }
      button.toggleAttribute('data-ga-world-object', canPlace);
      if (!canPlace) continue;
      const box = button.getBoundingClientRect();
      const fixedControls = controls.querySelectorAll('button:not([hidden]):not([data-ga-world-object])');
      if (box.left < 0 || box.right > width || box.top < 72 || box.bottom > height
          || overlaps(box, footerBox) || (speechBox && overlaps(box, speechBox)) || (runnerBox && overlaps(box, runnerBox))
          || Array.from(fixedControls).some((control) => overlaps(box, control.getBoundingClientRect()))) {
        button.removeAttribute('data-ga-world-object');
        continue;
      }
      placed.push([left, top]);
    }
  }

  if (inspect) window.__GA_THREE__ = () => lastFrame;
  return {
    start: (frame) => renderer.setAnimationLoop(frame),
    get resized() { return resizePending; },
    selectCamera: (preset) => rig.select(preset),
    draw(s, previous, current, alpha, now, animate, change) {
      const begin = inspect ? performance.now() : 0;
      if (resizePending) resize();
      const delta = drawnAt === null ? 0 : Math.max(0, now - drawnAt);
      drawnAt = now;
      const snap = !animate || Boolean(change?.snap);
      const dt = Math.min(delta, 100) / 1000;
      cast.advance(delta);
      const beforeLine = dialogue.active;
      dialogue.advance(delta);
      if (change) cueArena(cast, dialogue, s, change);
      if (!showDialogue) dialogue.clear();
      if (s.event !== event) {
        event = s.event;
        eventStart = now;
      }
      const age = animate ? now - eventStart : event?.turn === s.turn ? 80 : Infinity;
      const opening = document.documentElement.dataset.gaState === 'ready' && rig.preset === 'follow';
      const time = animate ? (opening ? performance.now() : now) / 1000 : s.turn * 0.125;
      station.update(time);
      const x = THREE.MathUtils.lerp(previous.x, current.x, alpha);
      const z = THREE.MathUtils.lerp(previous.z, current.z, alpha);
      const y = layout.floor(x, z);
      const halfTurn = ANGLES / 2;
      const yawDelta = (current.yaw - previous.yaw + ANGLES + halfTurn) % ANGLES - halfTurn;
      const yaw = (previous.yaw + yawDelta * alpha) * YAW_STEP;
      const dx = Math.sin(yaw);
      const dz = -Math.cos(yaw);
      cast.place('runner', [x, z]);
      const captured = s.status === 'won';
      const lift = captured && animate ? THREE.MathUtils.smoothstep(age, 0, 550) : Number(captured);
      const solids = layout.obstacles(s.doorOpen);
      rig.update({ x, y, z, yaw, aspect, dt,
        obstacles: [...solids, ...relay.cover], snap, lift });
      const cutaway = rig.blend;
      if (opening) {
        const phone = aspect < .92;
        const angle = -.69 + .025 * Math.sin(time * .33);
        const offset = phone ? 0 : Math.atan(.15 * aspect);
        const radius = phone ? 2.15 : 1.68;
        introEye.set(x - radius * Math.sin(angle + offset), y + (phone ? 1.32 : 1.08),
          z + radius * Math.cos(angle + offset));
        introRotation.setFromEuler(introEuler.set(phone ? .09 : .012, -angle, 0));
        camera.position.copy(introEye);
        camera.quaternion.copy(introRotation);
        camera.fov = phone ? 57 : 39;
        camera.updateProjectionMatrix();
        camera.updateMatrixWorld(true);
      }

      weather(time, camera);
      scout.rig.visible = s.scout.hp > 0;
      scout.rig.position.set(THREE.MathUtils.lerp(previous.scoutX, current.scoutX, alpha), 0,
        THREE.MathUtils.lerp(previous.scoutZ, current.scoutZ, alpha));
      scout.drone.position.y = 0.96 + Math.sin(time * 5.5) * 0.16;
      cast.place('scout', [scout.rig.position.x, scout.rig.position.z]);
      const techX = THREE.MathUtils.lerp(previous.tech.x, current.tech.x, alpha);
      const techZ = THREE.MathUtils.lerp(previous.tech.z, current.tech.z, alpha);
      cast.place('tech', [techX, techZ]);
      const line = dialogue.active;
      if (line && line.kind === 'exchange' && line !== beforeLine) {
        cast.cue(line.speaker, 'work', { look: line.to, duration: 720,
          action: cast.get(line.speaker).clip?.action });
        cast.lookAt(line.to, line.speaker);
      }
      const runner = cast.get('runner');
      const worker = cast.get('tech');
      const incline = Math.atan2(layout.floor(x, z - 0.04) - layout.floor(x, z + 0.04), 0.08);
      player.draw({ x, y, z, heading: opening ? yaw - 2.64 : yaw }, runner, { time, dt, snap: snap || !s.turn, inclination: incline });
      technician.draw({ x: techX, y: layout.floor(techX, techZ), z: techZ, heading: current.tech.heading },
        worker, { time, dt, snap });
      const envelope = (actor, duration) => animate ? Math.max(0, 1 - actor.age / duration) : 1;
      const flyer = cast.get('scout');
      const keeperActor = cast.get('keeper');
      const [fx, fz] = flyer.facing;
      scout.drone.rotation.y = Math.atan2(fx, fz);
      scout.drone.rotation.z = Math.sin(time * 3.3) * .23
        + (flyer.state === 'react' ? .38 : flyer.state === 'work' ? -.38 : 0) * envelope(flyer, 360);
      keeper.rig.rotation.x = keeperActor.state === 'work' ? -.14 * envelope(keeperActor, 500) : 0;
      keeper.rig.visible = s.keeper;
      keeper.border.visible = s.keeper && s.charge;
      const open = shieldOpen(s.turn, s.phaseOffset);
      for (const { hinge, side } of keeper.plates) {
        hinge.rotation.y = side * (open ? 1.44 : 0.02);
      }

      const faded = new Set(solids.filter((box) =>
        rig.occludes(box, x, y + 1.1, z) || rig.occludes(box, techX, 1.05, techZ)).map((box) => box.id));
      workshop.draw(s.doorOpen, faded, dt, snap);
      const sightBlockers = [...relay.cover,
        ...solids.filter((box) => workshop.opacity(box.id) > 0.5)];
      const blocked = (x, y, z) => sightBlockers.some((box) => rig.occludes(box, x, y, z));

      relay.bars.forEach((bar, i) => {
        const color = s.hold > i ? palette.light : s.turn >= RELAY_AT ? palette.alloy : palette.foot;
        bar.material = material(color, true);
      });
      relay.mast.visible = captured;
      relay.mast.scale.y = 0.04 + 0.96 * lift;
      relay.relayWave.visible = captured && (!animate || age < 1250);
      relay.relayWave.scale.setScalar(1 + 1.8 * lift);
      drawEffects(effects, s, camera, age);
      let extraCalls = 0;
      if (focus && opening) extraCalls = focus.draw(scene, camera);
      else {
        focus?.release();
        if (lens) extraCalls = lens.draw(scene, camera);
        else renderer.render(scene, camera);
      }
      drawCalls = extraCalls + (renderer.info.render.drawCalls ?? renderer.info.render.calls);
      const characters = [[runner, player.root, player.height], [worker, technician.root, technician.height],
        [flyer, scout.rig, 1.30], [keeperActor, keeper.rig, 1.33]];
      const actors = characters.flatMap(([actor, node, height]) => {
        const at = node.position;
        if (blocked(at.x, at.y + height * 0.75, at.z)) return [];
        return [projection.actor(actor, node, height)];
      });
      const speaker = actors.find((actor) => actor?.id === line?.speaker);
      bubble.draw(line, speaker, { width: canvas.clientWidth, height: canvas.clientHeight, top: 103, bottom: 112 });
      witness.publish(actors, projection.depth([x + dx * 5, z + dz * 5]));
      const frame = actors.find((actor) => actor?.id === 'runner');
      let runnerBox = null;
      if (frame) {
        const { x, y, z } = player.root.position;
        const foot = screen(x, y, z);
        const floor = screen(x, layout.floor(x, z), z);
        const { height } = frame;
        const bounds = { x: frame.x - height * .24, y: frame.y, width: height * .48, height };
        runnerBox = { left: bounds.x, top: bounds.y, right: bounds.x + bounds.width, bottom: bounds.y + height };
        if (!speech.hidden && overlaps(speech.getBoundingClientRect(), runnerBox)) {
          speech.style.top = Math.max(speech.offsetHeight + 78, runnerBox.top) + 'px';
        }
        stagedActors = [{ id: frame.id, kind: 'actor', layer: canvas, root: foot, height,
          bounds,
          face: { x: frame.x - height * .14, y: frame.y, width: height * .28, height: height * .23 },
          contact: { point: foot, surface: floor } }];
      } else stagedActors = [];
      if (!speech.hidden && speech.getBoundingClientRect().bottom >= controls.offsetTop) {
        speech.style.top = controls.offsetTop + 'px';
      }
      const hatchFace = Math.sign(z - layout.door.z) || 1;
      placeHotspots([
        [scout.rig.position.x, 0.96, scout.rig.position.z + 0.35, !!s.scout.hp],
        [SHIELD.x, 0.91, SHIELD.z + 0.57, s.keeper],
        [layout.door.x - 0.52, 1.18, layout.door.z + hatchFace * 0.24, true],
      ], blocked, runnerBox);
      if (inspect) lastFrame = {
        now, drawMs: performance.now() - begin, preset: rig.preset, blend: cutaway,
        blocker: rig.blocker, camera: camera.position.toArray(), baffleOpacity: workshop.opacity('baffle'),
        actor: player.root.position.toArray(), doorOpen: s.doorOpen, calls: drawCalls,
        buffer: [canvas.width, canvas.height],
      };
    },
  };
}
