// Volumetric shafts are camera-facing slices through each light cone.
// Shared unlit materials keep the same effect on WebGL and WebGPU.
export function storm(T, scene, low) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 128;
  const ctx = canvas.getContext('2d');
  const glow = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  for (const [r, a] of [[0, 1], [.045, .95], [.11, .46], [.24, .18], [.52, .065], [1, 0]]) {
    glow.addColorStop(r, `rgba(255,255,255,${a})`);
  }
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, 128, 128);
  const map = new T.CanvasTexture(canvas);
  const additive = { transparent: true, blending: T.AdditiveBlending, depthWrite: false, fog: false };
  function halo(x, y, z, color, size) {
    const sprite = new T.Sprite(new T.SpriteMaterial({ ...additive, color, map }));
    sprite.position.set(x, y, z);
    sprite.scale.setScalar(size);
    scene.add(sprite);
    return sprite;
  }
  const shafts = [];
  for (const side of [-1, 1]) {
    const source = new T.Vector3(side * 7.45, 5.1, -7.9);
    const mast = new T.Mesh(new T.CylinderGeometry(.063, .125, 5.1, 10),
      new T.MeshPhongMaterial({ color: 0x23374a }));
    mast.position.set(source.x, 2.55, source.z);
    scene.add(mast);
    const color = side === 1 ? 0x96dfff : 0xffad63;
    halo(...source.toArray(), color, 6.8);
    const light = new T.SpotLight(color, 510, 25, .24, .83, 2);
    light.position.copy(source);
    scene.add(light, light.target);
    const geometry = new T.PlaneGeometry(1, 1, 12, 10);
    const pos = geometry.attributes.position;
    const alpha = [];
    for (let i = 0; i < pos.count; i++) {
      const t = .5 - pos.getY(i);
      const u = pos.getX(i) * 2;
      pos.setXYZ(i, u * (.012 + .225 * t), t, 0);
      alpha.push(1, 1, 1, (1 - u*u) ** 2 * (1 - t) ** 1.1 * .66);
    }
    geometry.setAttribute('color', new T.Float32BufferAttribute(alpha, 4));
    const beam = new T.Mesh(geometry, new T.MeshBasicMaterial({
      ...additive, color, vertexColors: true, side: T.DoubleSide,
    }));
    beam.matrixAutoUpdate = false;
    scene.add(beam);
    shafts.push({ side, source, beam, light });
    for (const z of [-6, -2, 2, 6]) halo(side * 2.55, .05, z, 0x4acaff, .98);
    for (const z of [-4, 3]) halo(side * 7.68, .85, z, 0xff6217, 1.6);
  }
  // Each segment wraps in a local storm volume. Derive positions from the clock
  // so paused frames and deterministic replays never integrate extra movement.
  const count = low ? 450 : 2400;
  const geometry = new T.BufferGeometry();
  const positions = new T.BufferAttribute(new Float32Array(count * 6), 3);
  geometry.setAttribute('position', positions);
  const rain = new T.LineSegments(geometry, new T.LineBasicMaterial({
    color: 0xa1d3f6, transparent: true, opacity: .25, depthWrite: false,
  }));
  rain.frustumCulled = false;
  scene.add(rain);
  const axis = new T.Vector3(), across = new T.Vector3(), eye = new T.Vector3(), normal = new T.Vector3();
  return (time, camera) => {
    for (const { side, source, beam, light } of shafts) {
      light.target.position.set(side * (1.2 + 3.8 * Math.sin(time * .43 + side)), 0, 4 + side);
      axis.subVectors(light.target.position, source);
      across.crossVectors(axis, eye.subVectors(camera.position, source)).normalize().multiplyScalar(axis.length());
      normal.crossVectors(across, axis).normalize();
      beam.matrix.makeBasis(across, axis, normal).setPosition(source);
      beam.matrixWorldNeedsUpdate = true;
    }
    for (let i = 0; i < count; ++i) {
      const fall = time * (7 + i % 5);
      const y = 9 - (i * 3.8217 + fall) % 9;
      const x = (i * 9.78631 + .27 * fall) % 20 - 10;
      const z = (i * 5.11147) % 23 - 12;
      const length = .06 + (i % 7) * .021;
      positions.setXYZ(i * 2, x, y, z);
      positions.setXYZ(i * 2 + 1, x + length * .27, y - length, z);
    }
    positions.needsUpdate = true;
  };
}
