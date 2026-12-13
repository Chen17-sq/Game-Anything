// Station 09 · an isolated weather deck in the island chain.
// Static paintings use world coordinates and the same azimuth as the key light.
const tau = Math.PI * 2;
const port = [-1, 1];

function raster(T, width, height, draw) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  draw(canvas.getContext('2d'));
  const texture = new T.CanvasTexture(canvas);
  texture.colorSpace = T.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

// Seeded value noise, periodic along the panorama seam.
function weather(random) {
  const field = Float32Array.from({ length: 65536 }, random);
  return (x, y) => {
    const ix = Math.floor(x), iy = Math.floor(y);
    const dx = x - ix, dy = y - iy;
    const u = dx * dx * (3 - 2 * dx), v = dy * dy * (3 - 2 * dy);
    const a = (iy & 255) << 8, b = ((iy + 1) & 255) << 8;
    const l = ix & 255, r = (ix + 1) & 255;
    return (field[a + l] * (1 - u) + field[a + r] * u) * (1 - v)
      + (field[b + l] * (1 - u) + field[b + r] * u) * v;
  };
}

function horizon(T, scene, random, noise, token) {
  // The low cloud ceiling is lit from below by scattered light behind the rigs.
  const sky = raster(T, 2048, 512, c => {
    const image = c.createImageData(2048, 512);
    const data = image.data;
    for (let y = 0; y < 512; y++) {
      const elevation = 265 - y;
      const mist = Math.exp(-Math.max(0, elevation) * .016);
      for (let x = 0; x < 2048; x++) {
        const edge = x / 128;
        const gap = Math.exp(-((x - 957) ** 2 / 9600 + (y - 210) ** 2 / 3500));
        const warp = noise(edge * 2, y / 59) * 13;
        const yy = (y + warp) * .024;
        let pressure = 0, weight = .51;
        for (let scale = 1; scale <= 64; scale *= 2) {
          pressure += (noise(edge * scale, yy * scale) - .5) * weight;
          weight *= .58;
        }
        const light = Math.min(1, Math.max(0, .38 + pressure * 1.9));
        const veil = 9 + (1 - mist) * 12 + 85 * mist + light * (27 + gap * 115) + gap * 13;
        const k = (y * 2048 + x) * 4;
        data[k] = veil * .82 - 12;
        data[k + 1] = veil + 2;
        data[k + 2] = veil * 1.08 + 16;
        data[k + 3] = 255;
      }
    }
    c.putImageData(image, 0, 0);
    // Low relief along the far shore, interrupted by gaps of open water.
    for (let i = 0; i < 94; i++) {
      const x = random() * 2048;
      c.fillStyle = token('night', '#385868') + '4f';
      for (let j = 0; j < 8; j++) {
        const top = 267 - random() * 9;
        c.fillRect(x + j * 2, top, 2 + random() * 6, 284 - top);
      }
      c.fillStyle = i % 4 ? '#9faea9' : '#ffc28d';
      c.fillRect(x, 263, 1.2, .8);
    }
  });
  const dome = new T.Mesh(new T.CylinderGeometry(62, 62, 97.4, 128, 1, true),
    new T.MeshBasicMaterial({ map: sky, side: T.BackSide, fog: false }));
  scene.add(dome);
  scene.background = new T.Color(0x142a40);
  scene.fog = new T.Fog(0x698394, 12, 63);
  const ripple = raster(T, 1024, 1024, c => {
    const image = c.createImageData(1024, 1024);
    const data = image.data;
    for (let y = 0; y < 1024; y++) {
      for (let x = 0; x < 1024; x++) {
        const swell = noise(x * .021, y * .05);
        const crest = noise(x * .081, y * .31 + 3 * swell);
        const foam = noise(x * .14, y * .55 + crest);
        const glow = Math.max(0, .95 * crest + foam * .45 - .67);
        const value = 8 + 28 * swell + 167 * glow * glow + 27 * Math.abs(y / 512 - 1);
        const i = (y * 1024 + x) * 4;
        data[i] = value * .76;
        data[i + 1] = value + 12;
        data[i + 2] = value + 25;
        data[i + 3] = 255;
      }
    }
    c.putImageData(image, 0, 0);
  });
  const sea = new T.Mesh(new T.PlaneGeometry(128, 128), new T.MeshBasicMaterial({ map: ripple }));
  sea.position.y = -3.35;
  sea.rotation.x = -Math.PI / 2;
  scene.add(sea);
  return sea;
}

function flightDeck(T, scene, random, cover, noise) {
  const map = raster(T, 1536, 1728, c => {
    c.scale(96, 96);
    c.translate(8, 9);
    const rect = (x, z, w, d, tone) => {
      c.fillStyle = tone;
      c.fillRect(x, z, w, d);
    };
    rect(-8, -9, 16, 18, '#101d2b');
    // Rolled plate seams, raised edges and paired countersunk rivets.
    for (let x = -8; x < 8; x += 2) {
      for (let z = -9; z < 9; z += 3) {
        const shade = ['#314754', '#314957', '#364c59', '#354856'][Math.floor(random() * 4)];
        rect(x + .012, z + .012, 1.976, 2.976, shade);
        rect(x + .02, z + .015, 1.96, .015, '#60717a');
        rect(x + .02, z + .03, .012, 2.91, '#465e6a');
        for (const a of [.09, 1.91]) for (const b of [.09, 2.91]) {
          rect(x + a, z + b, .033, .047, '#91a0a6');
          rect(x + a, z + b, .033, .036, '#112330');
        }
      }
    }
    for (const s of port) {
      c.save();
      c.scale(s, 1);
      rect(2.34, -8.98, .44, 18, '#192d3b');
      rect(2.4, -8.98, .045, 18, '#eb975a');
      rect(2.71, -8.98, .023, 18, '#e5b57e');
      rect(6.8, -9, .58, 18, '#162630');
      rect(5.94, -9, .055, 18, '#a39983');
      for (let k = -9; k < 9; k += .1) {
        rect(6.83, k, .5, .04, '#41515b');
        rect(2.57, k, .08, .021, '#475967');
      }
      for (let k = -8; k < 9; k += 1.5) {
        rect(1.72, k, .26, .052, '#a59b83');
        rect(1.91, k, .07, .26, '#a59b83');
      }
      for (let k = -9; k < 9; k += .46) {
        c.save();
        c.translate(7.5, k);
        c.transform(1, .6, 0, 1, 0, 0);
        rect(0, 0, .45, .21, '#d78647');
        c.restore();
      }
      c.restore();
    }
    // Lengthwise light streaks break apart over ripples and scratched metal.
    c.globalCompositeOperation = 'screen';
    for (const [x, start, span, tint] of [[-2.55, -7, 16, '#2ecaff'], [2.55, -7, 16, '#36cfff'],
      [-3.91, 2.15, 7, '#ff7729'], [4.07, 2.15, 7, '#ff872e'], [1.1, -1.9, 11, '#ff6422'],
      [-.95, -2.8, 9, '#76bdde'], [3.2, -3, 4, '#ff7428'], [-3.2, -3, 4, '#ff7428']]) {
      c.fillStyle = tint;
      for (let i = 0; i < 1600; i++) {
        const t = random(), z = start + t * span;
        const width = .24 + t * .85;
        const dx = (random() + random() - 1) * width;
        c.globalAlpha = (.16 + random() * .72) * (1 - Math.abs(dx) / width) * (1 - t * .67);
        c.fillRect(x + dx + .24 * (noise(x, z * 4) - .5), z, random() * .225, .007 + random() ** 4 * .085);
      }
    }
    c.globalAlpha = 1;
    c.globalCompositeOperation = 'source-over';
    for (let i = 0; i < 15500; i++) {
      rect(random() * 16 - 8, random() * 18 - 9, random() ** 3 * .32, .014, i % 2 ? '#ffce9a14' : '#00081414');
    }
    for (const { x, z, w, d } of cover) {
      for (let k = .06; k <= 1; k += .06) {
        rect(x - w / 2 - k * .65, z - d / 2 - k * .05, w + k * .8, d + k, '#08122218');
      }
    }
  });
  const moisture = raster(T, 768, 864, c => {
    const image = c.createImageData(768, 864);
    for (let y = 0; y < 864; y++) {
      for (let x = 0; x < 768; x++) {
        const pools = noise(x * .017, y * .02);
        const grain = noise(x * .14, y * .44) * 39 + random() * 17;
        const value = Math.min(255, Math.max(20, 30 + (pools - .27) * 340 + grain));
        const i = 4 * (y * 768 + x);
        image.data[i] = image.data[i + 1] = image.data[i + 2] = value;
        image.data[i + 3] = 255;
      }
    }
    c.putImageData(image, 0, 0);
  });
  moisture.colorSpace = T.NoColorSpace;
  const floor = new T.Mesh(new T.PlaneGeometry(16, 18), new T.MeshPhongMaterial({
    map, specular: 0x7999ae, shininess: 45, specularMap: moisture, bumpMap: moisture, bumpScale: .021,
    emissiveMap: map, emissive: 0x687480,
  }));
  floor.receiveShadow = true;
  floor.rotation.x = -Math.PI / 2;
  scene.add(floor);
}

export function buildStation(THREE, scene, palette) {
  const T = THREE;
  const { COVER } = window.RelayArena;
  let seed = 901;
  const random = () => ((seed = Math.imul(seed, 1664525) + 1013904223 >>> 0) / 4294967296);
  const noise = weather(random);
  const style = getComputedStyle(document.documentElement);
  const token = (role, fallback) => style.getPropertyValue('--ga-pack').trim()
    ? style.getPropertyValue('--ga-' + role).trim() || fallback : fallback;
  const ocean = horizon(T, scene, random, noise, token);
  flightDeck(T, scene, random, COVER, noise);

  const night = 0x182b40, steel = 0x415668, edge = 0x8294a2, panel = 0x2c4151;
  const paint = 0x9c462b, brass = 0xbb864f, lamp = 0xffac59;
  // Salt spray and streaking on weather-exposed steel, across all instances.
  const steelFinish = raster(T, 256, 256, c => {
    const image = c.createImageData(256, 256);
    for (let y = 0; y < 256; y++) {
      for (let x = 0; x < 256; x++) {
        const stain = noise(x * .21, y * .012);
        const salt = noise(x * .061, y * .104);
        const seam = Math.min(x, 255 - x, y, 255 - y);
        const wear = (seam < 3 ? 45 : 0) * salt;
        const rust = 85 * Math.max(0, stain - .57);
        const shade = 186 + 42 * salt + wear + random() * 32;
        const i = 4 * (y * 256 + x);
        image.data[i] = shade;
        image.data[i + 1] = shade - rust;
        image.data[i + 2] = shade - rust * 1.46;
        image.data[i + 3] = 255;
      }
    }
    c.putImageData(image, 0, 0);
  });
  const bulkhead = raster(T, 512, 512, c => {
    c.drawImage(steelFinish.image, 0, 0, 512, 512);
    for (const y of [18, 358, 424]) {
      c.fillStyle = token('night', '#06121d') + 'ad';
      c.fillRect(0, y, 512, 7);
      c.fillStyle = token('surface', '#ffffff') + '6b';
      c.fillRect(0, y + 7, 512, 2);
    }
    c.fillStyle = token('ink', '#0f1820') + 'a6';
    c.font = [token('weight', '900'), '170px', token('font', 'sans-serif')].join(' ');
    c.fillText('09', 86, 273);
    for (let i = 0; i < 12; ++i) c.fillRect(60 + i * 33, 385, 22, 14);
  });
  const workshop = {
    colors: { beam: 0x6686a0, steel: 0x3a536b, tile: 0x496073, lip: 0x688192,
      copper: 0xc06031, panel: 0x32495e, light: 0x8dfdff, black: 0x172332 },
    finish: color => new T.MeshPhongMaterial({ color, shininess: 32, specular: 0x475865,
      map: color === workshop.colors.beam ? bulkhead : steelFinish }),
  };
  const surface = new T.MeshPhongMaterial({ map: steelFinish, specular: 0x354658, shininess: 29 });
  const signal = new T.MeshBasicMaterial({ fog: false });
  const batches = new Map();
  const cube = new T.BoxGeometry();
  const tube = new T.CylinderGeometry(1, 1, 1, 12);
  const wedge = new T.CylinderGeometry(.72, 1, 1, 12);
  const dome = new T.SphereGeometry(1, 24, 12);
  const axis = new T.Vector3(0, 1, 0);
  const pose = new T.Object3D();
  function place(geometry, tint, x, y, z, w, h, d, rotate, lit = false) {
    if (!batches.has(geometry)) batches.set(geometry, [[], []]);
    pose.position.set(x, y, z);
    pose.scale.set(w, h, d);
    if (rotate?.isVector3) pose.quaternion.setFromUnitVectors(axis, rotate);
    else pose.rotation.set(0, rotate || 0, 0);
    pose.updateMatrix();
    batches.get(geometry)[+lit].push([pose.matrix.clone(), new T.Color(tint)]);
  }
  const block = (...args) => place(cube, ...args);
  const column = (tint, x, y, z, r, h, lit = false) => place(tube, tint, x, y, z, r, h, r, 0, lit);
  const pipe = (color, radius, x, y, z, a, b, c) => {
    const delta = new T.Vector3(a - x, b - y, c - z);
    place(tube, color, (a + x) / 2, (b + y) / 2, (c + z) / 2,
      radius, delta.length(), radius, delta.normalize());
  };
  block(night, 0, -.48, 0, 16, .94, 18);
  for (const side of port) {
    // Rounded kick rails and cable conduits follow the walkable boundary.
    for (const y of [.42, .84]) {
      pipe(y > .5 ? brass : edge, .038, side * 7.72, y, -8.9, side * 7.72, y, 8.9);
      pipe(y > .5 ? brass : edge, .035, -7.72, y, side * 8.9, 7.72, y, side * 8.9);
    }
    for (let i = 0; i <= 10; i++) {
      column(steel, 7.72 * side, .43, i * 1.78 - 8.9, .052, .86);
      column(steel, i * 1.544 - 7.72, .43, 8.9 * side, .052, .86);
      block(steel, 7.77 * side, .08, i * 1.78 - 8.9, .21, .16, .26);
      block(lamp, 7.65 * side, .1, i * 1.78 - 8.9, .02, .06, .13, 0, true);
    }
    for (let z = -8; z <= 8; z += 2) {
      block(night, side * 2.55, .011, z, .18, .019, .79);
      block(0x5fdaff, side * 2.55, .022, z, .052, .011, .58, 0, true);
    }
    for (const z of [-7, -3, 1, 5]) {
      const x = 8.35 * side;
      column(night, x, -.55, z, .57, 4.5);
      column(steel, x, .83, z, .61, 1.45);
      column(paint, x, 1.17, z, .63, .35);
      place(wedge, edge, x, 1.68, z, .61, .27, .61);
      column(night, x, 1.89, z, .36, .24);
      column(lamp, x, 2.02, z, .29, .08, true);
      for (const k of port) {
        pipe(steel, .11, x, .21, z + k * 1.42, x, 1.28, z + k * .35);
      }
    }
    for (const y of [.39, .77]) pipe(y > .5 ? paint : steel, .16, side * 8.4, y, -7, side * 8.4, y, 5);
  }
  // Pressure housings match the four collision footprints exactly.
  for (const [i, { x, z, w, d }] of COVER.entries()) {
    const h = i < 2 ? 1.15 : 1.75;
    block(night, x, h / 2, z, w - .14, h, d - .15);
    for (const a of port) {
      block(steel, x, h / 2, z + a * (d / 2 - .07), w - .32, h - .28, .09);
      block(night, x, h / 2, z + a * (d / 2 - .02), w - .47, h - .46, .04);
      for (let k = 0; k < 6; k++) {
        block(k === 5 ? lamp : steel, x, .31 + k * (h - .58) / 5, z + a * d / 2, w - .62, .043, .026, 0, k === 5);
      }
      for (const b of port) {
        const cx = x + a * (w / 2 - .119), cz = z + b * (d / 2 - .119);
        column(edge, cx, h / 2, cz, .118, h);
        column(paint, cx, h - .24, cz, .122, .25);
        column(night, cx, h - .031, cz, .12, .063);
      }
      // Service handles and conduit along the narrow faces.
      const u = x + a * (w / 2 - .05);
      for (const dz of [-.25, .25]) {
        pipe(edge, .03, u, .19, z + dz, u, h - .18, z + dz);
        for (const y of [.21, h - .19]) column(steel, u, y, z + dz, .052, .085);
      }
      block(steel, u - a * .022, h - .362, z, .062, .21, .37);
      for (let k = 0; k < 4; k++) {
        block(k === 1 ? brass : night, u + a * .014, h - .36, z - .11 + k * .073, .017, .14, .034);
      }
      block(panel, x, h - .047, z + a * (d / 2 - .16), w - .21, .094, .28);
      block(brass, x + a * (w / 2 - .27), h, z, .065, .015, d - .09);
    }
  }

  // Tripod sensor towers carry a catwalk, cable stays and weather instruments.
  const rotors = [];
  function tower(x, z, height, radius, radar) {
    const r = radius, h = height;
    column(night, x, -1.36, z, r * 1.32, 4.42);
    place(wedge, steel, x, 1.21, z, r * 1.37, 1.07, r * 1.37);
    column(paint, x, 1.52, z, r * 1.19, .41);
    column(panel, x, h * .5, z, r * .33, h);
    for (let i = 0; i < 6; i++) {
      const a = i * tau / 6;
      const u = Math.cos(a) * r, v = Math.sin(a) * r;
      pipe(edge, .09 * r, x + u, 1.6, z + v, x + u * .54, h, z + v * .54);
      pipe(steel, .045 * r, x + u, 1.6, z + v, x - v * .54, h, z + u * .54);
      column(brass, x + u * 1.31, h + .26, z + v * 1.31, .032, .66);
    }
    for (const offset of [-.36, 0, .58]) column(offset === .58 ? brass : steel, x, h + offset, z, r * 1.38, offset ? .07 : .19);
    column(night, x, h + .5, z, r * .82, .93);
    column(lamp, x, h + .53, z, r * .84, .18, true);
    if (radar) {
      // Parabolic reflector, feed horn and struts on an azimuth drive.
      const group = new T.Group();
      group.position.set(x, h + 1.01 + r, z);
      scene.add(group);
      const dish = new T.Group();
      group.add(dish);
      dish.rotation.z = .91;
      const profile = Array.from({ length: 13 }, (_, i) => new T.Vector2(i * r / 8, i ** 2 * r / 245));
      const reflector = new T.Mesh(new T.LatheGeometry(profile, 32),
        new T.MeshLambertMaterial({ color: 0xb3c7c9, side: T.DoubleSide }));
      dish.add(reflector);
      const rim = new T.Mesh(new T.TorusGeometry(1.5 * r, .048 * r, 6, 48),
        new T.MeshLambertMaterial({ color: paint }));
      rim.rotation.x = Math.PI / 2;
      rim.position.y = .59 * r;
      dish.add(rim);
      for (let k = 0; k < 3; k++) {
        const leg = new T.Mesh(tube, new T.MeshLambertMaterial({ color: night }));
        const end = new T.Vector3(Math.cos(k * tau / 3) * r * 1.35, -.87 * r, Math.sin(k * tau / 3) * r * 1.35);
        leg.position.copy(end).multiplyScalar(.5);
        leg.position.y += 1.36 * r;
        leg.scale.set(.028 * r, end.length(), .028 * r);
        leg.quaternion.setFromUnitVectors(axis, end.normalize());
        dish.add(leg);
      }
      const horn = new T.Mesh(tube, new T.MeshBasicMaterial({ color: lamp }));
      horn.position.y = 1.39 * r;
      horn.scale.set(.145 * r, .25 * r, .145 * r);
      dish.add(horn);
      rotors.push(group);
    } else {
      place(dome, edge, x, h + 1.14, z, r * .98, r, r * .98);
      column(night, x, h + 1.85, z, .043, 3.7);
      column(0xff7040, x, h + 3.73, z, .095, .2, true);
    }
  }
  // A pair of lifting platforms on submerged piles. Varying heights keep
  // the central navigation channel open when looking through the rain.
  const lights = [];
  const bloom = raster(T, 64, 64, c => {
    const glow = c.createRadialGradient(32, 32, 0, 32, 32, 32);
    for (const [stop, color] of [[0, '#fffaf0'], [.09, '#ff7e4a'], [.16, '#ff3311cd'], [.44, '#ff30123d'], [1, '#ff180000']]) {
      glow.addColorStop(stop, color);
    }
    c.fillStyle = glow;
    c.fillRect(0, 0, 64, 64);
  });
  const beacon = (x, y, z) => {
    const sprite = new T.Sprite(new T.SpriteMaterial({
      map: bloom, blending: T.AdditiveBlending, transparent: true, depthWrite: false, fog: false,
    }));
    sprite.scale.setScalar(1.55);
    sprite.position.set(x, y, z);
    scene.add(sprite);
    lights.push(sprite);
  };
  function rig(x, z, h, direction) {
    const iron = 0x142131;
    for (const a of port) {
      for (const b of port) {
        column(iron, x + a * 4.9, .4, z + b * 2, .52, 8);
        pipe(iron, .22, x + a * 4.9, -1.3, z + 2 * b, x, 3.9, z + 2 * b);
      }
      block(iron, x, 3.59, z + a * 1.89, 13.7, .44, .36);
      for (let k = 0; k < 10; k++) {
        const start = x - 6.8 + k * 1.36;
        pipe(iron, .11, start, 3.6, z + a * 1.91, start + 1.36, 2.6, z + a * 1.91);
      }
    }
    block(iron, x, 2.57, z, 13.78, .23, 4.3);
    block(panel, x + direction * 2.8, 4.56, z, 5.66, 1.7, 3.9);
    for (let i = 0; i < 14; i++) {
      block(i % 5 ? 0xffb668 : 0x7eadbe, x + direction * (.27 + i * .386), 4.82, z + 1.98, .25, .19, .1, 0, true);
    }
    // Lattice derrick and a service crane with suspended hoist.
    const base = x - direction * 3.51, rise = h - 3.66;
    for (const a of port) {
      for (const b of port) {
        pipe(iron, .15, base + a * 1.77, 3.66, z + b * 1.45, base + a * .66, h, z + b * .6);
      }
      for (let j = 0; j < 6; j++) {
        const t = j / 6, y = 3.66 + t * rise;
        pipe(iron, .073, base + a * (1.77 - t * 1.11), y, z + 1.45 - t * .85,
          base - a * (1.59 - t * 1.11), y + rise / 6, z + 1.31 - t * .85);
        if (a > 0) block(iron, base, y, z, 4.2 - t * 2, .16, 3.59 - t * 1.3);
      }
    }
    block(iron, base, h, z, 2.36, .58, 1.96);
    column(iron, base, h + .68, z, .065, 1);
    beacon(base, h + 1.24, z);
    const pivot = x + 2.9 * direction;
    column(iron, pivot, 6.32, z, .65, 2.5);
    block(iron, pivot, 7.2, z, 3.3, .82, 1.7);
    for (const a of port) {
      pipe(iron, .13, pivot, 7.2, z + a * .74, pivot + direction * 6.7, 11.8, z);
      pipe(iron, .075, pivot + direction, 7.2, z, pivot, 9.3, z);
    }
    pipe(iron, .033, pivot, 9.3, z, pivot + direction * 6.7, 11.8, z);
    pipe(iron, .04, pivot + direction * 6.7, 11.8, z, pivot + direction * 6.7, 8, z);
    beacon(pivot + direction * 6.7, 11.8, z);
    for (const a of [0, 1, 2]) {
      const u = x + direction * (.94 + a * .56);
      column(iron, u, 6.2 + a * .46, z, .24, 4.7 + a * .92);
      column(steel, u, 8.3 + a * .92, z, .31, .29);
      if (a === 2) beacon(u, 8.66 + a * .92, z);
    }
  }
  rig(11.4, -37, 12.4, 1);
  rig(-22.4, -32, 11.2, -1);
  rig(24, 25, 15.4, 1);
  tower(-9.8, -18.2, 3.3, 1.43, true);
  tower(12.4, -14, 3.46, 1.12, false);
  beacon(12.4, 7.23, -14);
  tower(-28, -31, 5.8, 1.1, false);
  tower(31, -31, 5.5, 1.32, true);
  tower(-16, 12, 4.2, 1.13, false);
  tower(11, 17, 5.7, 1.6, false);
  for (const [geometry, groups] of batches) {
    groups.forEach((items, i) => {
      if (!items.length) return;
      const mesh = new T.InstancedMesh(geometry, i ? signal : surface, items.length);
      items.forEach(([matrix, color], index) => {
        mesh.setMatrixAt(index, matrix);
        mesh.setColorAt(index, color);
      });
      mesh.castShadow = !i;
      mesh.receiveShadow = !i;
      scene.add(mesh);
    });
  }
  function update(timeSeconds) {
    lights.forEach((light, i) => {
      light.material.opacity = .43 + .56 * Math.pow(.5 + .5 * Math.cos(3 * timeSeconds + i * .42), 6);
    });
    ocean.position.x = .28 * Math.sin(timeSeconds * .8);
    rotors.forEach((group, i) => { group.rotation.y = 1.2 + .45 * Math.sin(timeSeconds * .22 + i); });
  }
  return { update, workshop };
}
