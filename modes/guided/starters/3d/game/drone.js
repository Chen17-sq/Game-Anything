// Keep the hover, yaw and bank on the moving group. The floor shadow stays level.
export function makeScout(T, scene) {
  const rig = new T.Group();
  const drone = new T.Group();
  scene.add(rig);
  rig.add(drone);
  drone.position.y = .95;
  const shell = 0xfff4da, orange = 0xff7119, navy = 0x142444, steel = 0x485b72;
  const cyan = 0x52ffff, blue = 0x1682ca, shine = 0xeaffff;
  // A little self illumination keeps the cream hull legible against the setting sun.
  const paint = new T.MeshLambertMaterial({ emissive: 0x231d20 });
  const light = new T.MeshBasicMaterial();
  const batches = [];
  function parts(geometry, material = paint) {
    const items = [];
    batches.push({ geometry, material, items });
    return (color, x, y, z, w, h, d, pitch = 0, bank = 0) => {
      const pose = new T.Object3D();
      pose.position.set(x, y, z);
      pose.scale.set(w, h, d);
      pose.rotation.set(pitch, 0, bank);
      pose.updateMatrix();
      items.push({ color: new T.Color(color), matrix: pose.matrix });
    };
  }
  const oval = new T.SphereGeometry(1, 24, 16);
  const dome = parts(oval);
  const lamp = parts(oval, light);
  const rim = parts(new T.TorusGeometry(1, .116, 8, 32));
  const tube = new T.CylinderGeometry(1, 1, 1, 24);
  const barrel = parts(tube);
  const band = parts(tube, light);
  const upright = Math.PI / 2;

  // A split ceramic cowl, with the scanner looking along local +Z.
  dome(shell, 0, 0, 0, .45, .412, .404);
  barrel(orange, 0, 0, 0, .458, .134, .426, upright);
  rim(navy, 0, 0, .283, .303, .303, .28);
  rim(orange, 0, 0, .312, .278, .278, .278);
  dome(navy, 0, 0, .326, .266, .266, .134);
  lamp(blue, 0, 0, .422, .195, .195, .067);
  lamp(cyan, 0, 0, .455, .17, .17, .058);
  lamp(navy, 0, 0, .489, .115, .115, .036);
  lamp(cyan, 0, 0, .518, .067, .067, .019);
  lamp(shine, -.063, .072, .519, .037, .037, .016);
  lamp(shine, .065, -.061, .514, .013, .013, .012);

  // Rear-facing telemetry port and a short locator mast.
  dome(navy, 0, 0, -.352, .26, .215, .107);
  rim(orange, 0, 0, -.408, .19, .19, .19);
  lamp(cyan, 0, .009, -.461, .133, .036, .014);
  barrel(steel, .127, .45, 0, .019, .203, .019, 0, -.28);
  dome(navy, .102, .389, 0, .061, .054, .059);
  lamp(0xffac42, .156, .556, 0, .047, .047, .047);
  for (const side of [-1, 1]) {
    // Two shrouded lift fans with an illuminated exhaust and a lock ring.
    const x = side * .615;
    barrel(navy, side * .451, 0, 0, .075, .28, .075, 0, upright);
    barrel(orange, x, .042, 0, .162, .184, .162);
    dome(shell, x, .143, 0, .171, .112, .171);
    barrel(navy, x, .148, 0, .174, .032, .174);
    barrel(steel, x, -.07, 0, .144, .068, .144);
    barrel(navy, x, -.129, 0, .124, .064, .124);
    band(cyan, x, -.165, 0, .113, .034, .113);
    lamp(blue, x, -.184, 0, .082, .089, .082);
    lamp(shine, x, -.183, 0, .052, .077, .052);
    lamp(shine, x, .033, .162, .058, .016, .009);
    for (const dir of [-1, 1]) {
      dome(steel, side * .306, dir * .168, .262, .021, .021, .021);
    }
  }
  for (const { geometry, material, items } of batches) {
    const mesh = new T.InstancedMesh(geometry, material, items.length);
    items.forEach(({ color, matrix }, i) => {
      mesh.setMatrixAt(i, matrix);
      mesh.setColorAt(i, color);
    });
    drone.add(mesh);
  }

  const disk = new T.CircleGeometry(.72, 32);
  const colors = [];
  for (let i = 0; i < disk.attributes.position.count; i++) colors.push(1, 1, 1, i ? 0 : .53);
  disk.setAttribute('color', new T.Float32BufferAttribute(colors, 4));
  const shadow = new T.Mesh(disk, new T.MeshBasicMaterial({
    vertexColors: true, color: 0x101832, transparent: true, depthWrite: false,
  }));
  shadow.position.y = .035;
  shadow.rotation.x = -upright;
  rig.add(shadow);
  return { rig, drone };
}
