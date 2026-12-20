"use strict";

const site = {
  deck: [-10, 13, -7, 12],
  house: [-8, 5, -1, 8],
  pool: [6.2, 11.5, -5.6, 2.8],
  entry: [-1.8, 0.5],
  terraceDoor: [-2.5, 0.9],
  height: 3.48,
  places: [
    { name: "현관", subtitle: "Entry", eye: [-0.65, 9.4], target: [-0.85, 3.3, 1.45] },
    { name: "거실 · 주방", subtitle: "Living & kitchen", eye: [-0.45, 4.7], target: [-4.1, -0.9, 1.15] },
    { name: "오션 테라스", subtitle: "Ocean terrace", eye: [11.85, 6.7], target: [1.0, -4.0, 1.28] },
    { name: "인피니티 풀", subtitle: "Infinity pool", eye: [5.62, 0.45], target: [9.8, -15, 0.95] }
  ]
};

function makeWorld(scene, renderer) {
  const colliders = [site.pool];
  const [left, right, back, front] = site.house;
  const [deckLeft, deckRight, deckBack, deckFront] = site.deck;
  const [poolLeft, poolRight, poolBack, poolFront] = site.pool;
  const height = site.height;
  const ground = new THREE.Group();
  scene.add(ground);
  let seed = 1907;
  function random() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  }

  const daylight = new THREE.DirectionalLight(0xffdfbb, 3.0);
  daylight.position.set(-7, 13, -11);
  daylight.castShadow = true;
  daylight.shadow.mapSize.set(2048, 2048);
  Object.assign(daylight.shadow.camera, { left: -18, right: 18, top: 17, bottom: -15, near: 0.5, far: 56 });
  daylight.shadow.normalBias = 0.025;
  daylight.shadow.bias = -0.00023;
  scene.add(daylight, new THREE.HemisphereLight(0xf1fafb, 0x9d8169, 2.0));
  scene.fog = new THREE.FogExp2(0xb5cbd1, 0.005);

  function surface(color, options = {}) {
    return new THREE.MeshStandardMaterial({ color, roughness: 0.86, ...options });
  }

  function materialTexture(type) {
    const sheet = document.createElement("canvas");
    sheet.width = sheet.height = 256;
    const context = sheet.getContext("2d");
    context.fillStyle = type === "wood" ? "#a17958" : "#c9bca7";
    context.fillRect(0, 0, 256, 256);
    for (let index = 0; index < 5600; index += 1) {
      const light = random() > 0.53;
      const opacity = type === "wood" ? random() * 0.13 : random() * 0.22;
      context.fillStyle = light ? `rgba(255,250,236,${opacity})` : `rgba(45,35,26,${opacity})`;
      const width = type === "wood" ? 22 + random() * 110 : 1 + random() * 4;
      context.fillRect(random() * 256, random() * 256, width, 0.6 + random() * 1.4);
    }
    if (type === "wood") {
      for (let index = 0; index < 7; index += 1) {
        context.fillStyle = "#32241640";
        context.fillRect(0, index * 36, 256, 1);
      }
    }
    const texture = new THREE.CanvasTexture(sheet);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
    texture.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
    return texture;
  }

  const stone = surface(0xebddc6, { map: materialTexture("stone") });
  const wood = surface(0xd8af86, { map: materialTexture("wood") });
  const plaster = surface(0xc4b8a4);
  const pale = surface(0xd3c5ae);
  const dark = surface(0x342f29, { metalness: 0.18 });
  const interior = surface(0xdfd0b8);
  const textile = surface(0xc8c1a8);
  const cushion = surface(0x827c5f);
  const green = surface(0x515e41);
  const glass = new THREE.MeshPhysicalMaterial({
    color: 0xa0cbc9, transparent: true, opacity: 0.19, roughness: 0.18,
    metalness: 0.15, side: THREE.DoubleSide, depthWrite: false
  });

  function mesh(geometry, material, x, y, z, parent = ground) {
    const object = new THREE.Mesh(geometry, material);
    object.position.set(x, y, z);
    object.castShadow = !material.transparent;
    object.receiveShadow = !material.transparent;
    parent.add(object);
    return object;
  }

  function box(x, y, z, w, h, d, material, solid = false) {
    const geometry = new THREE.BoxGeometry(w, h, d);
    if (material.map) {
      const uv = geometry.attributes.uv;
      for (let vertex = 0; vertex < uv.count; vertex += 1) {
        const face = Math.floor(vertex / 4);
        uv.setXY(vertex, uv.getX(vertex) * (face <= 1 ? d : w) * 0.72, uv.getY(vertex) * (face === 2 || face === 3 ? d : h) * 0.72);
      }
    }
    const object = mesh(geometry, material, x, y, z);
    if (solid) colliders.push([x - w / 2, x + w / 2, z - d / 2, z + d / 2]);
    return object;
  }

  function slab(x1, x2, z1, z2, y, material, thickness = 0.19) {
    return box((x1 + x2) / 2, y - thickness / 2, (z1 + z2) / 2, x2 - x1, thickness, z2 - z1, material);
  }

  // Cut the pool out of the deck to let the water surface sit below the coping.
  slab(deckLeft, poolLeft, deckBack, deckFront, 0, stone);
  slab(poolRight, deckRight, deckBack, deckFront, 0, stone);
  slab(poolLeft, poolRight, deckBack, poolBack, 0, stone);
  slab(poolLeft, poolRight, poolFront, deckFront, 0, stone);
  slab(deckLeft, deckRight, deckBack, deckFront, -1.25, plaster, 2.25);
  slab(left, right, back, front, 0.048, wood, 0.07);

  const coping = 0.15;
  slab(poolLeft - coping, poolLeft, poolBack, poolFront, 0.065, pale);
  slab(poolRight, poolRight + coping, poolBack, poolFront, 0.065, pale);
  slab(poolLeft - coping, poolRight + coping, poolBack - coping, poolBack, 0.065, pale);
  slab(poolLeft - coping, poolRight + coping, poolFront, poolFront + coping, 0.065, pale);
  slab(poolLeft, poolRight, poolBack, poolFront, -0.87, surface(0x4e7973));
  const poolLining = surface(0x548483);
  box(poolLeft + 0.025, -0.47, (poolFront + poolBack) / 2, 0.05, 0.94, poolFront - poolBack, poolLining);
  box(poolRight - 0.025, -0.47, (poolFront + poolBack) / 2, 0.05, 0.94, poolFront - poolBack, poolLining);
  box((poolLeft + poolRight) / 2, -0.47, poolBack + 0.025, poolRight - poolLeft, 0.94, 0.05, poolLining);
  box((poolLeft + poolRight) / 2, -0.47, poolFront - 0.025, poolRight - poolLeft, 0.94, 0.05, poolLining);
  for (let step = 1; step <= 3; step += 1) {
    slab(poolRight - 1.45, poolRight - 0.1, poolFront - 0.48 * step, poolFront, -0.16 - 0.15 * step, poolLining, 0.45);
  }

  // The intervals used here also describe openings on the floor plan.
  function wallX(x1, x2, z, material = stone) {
    box((x1 + x2) / 2, height / 2, z, x2 - x1, height, 0.23, material, true);
  }

  function glazing(x1, x2, z, bays) {
    box((x1 + x2) / 2, height / 2, z, x2 - x1, height, 0.11, glass, true);
    for (let bay = 0; bay <= bays; bay += 1) {
      box(x1 + (x2 - x1) * bay / bays, height / 2, z, 0.064, height, 0.13, dark);
    }
    box((x1 + x2) / 2, 0.065, z, x2 - x1, 0.085, 0.15, dark);
    box((x1 + x2) / 2, height - 0.07, z, x2 - x1, 0.12, 0.15, dark);
  }

  slab(-8.65, 6.62, -2.45, 8.5, height + 0.31, stone, 0.32);
  slab(-8.4, 6.32, -2.29, 8.29, height - 0.015, wood, 0.035);
  box(left, height / 2, (back + front) / 2, 0.25, height, front - back, stone, true);
  box(right, height / 2, (back + front) / 2, 0.20, height, front - back, glass, true);
  for (let z = back; z <= front; z += 1.5) {
    box(right, height / 2, z, 0.15, height, 0.075, dark);
  }
  box(right, .075, (back + front) / 2, .15, .1, front - back, dark);
  wallX(left, site.entry[0], front);
  wallX(site.entry[1], right, front, plaster);
  glazing(left, site.terraceDoor[0], back, 3);
  glazing(site.terraceDoor[1], right, back, 2);
  box((site.terraceDoor[0] + site.terraceDoor[1]) / 2, 3.28, back, site.terraceDoor[1] - site.terraceDoor[0], 0.36, 0.13, dark);
  box((site.entry[0] + site.entry[1]) / 2, 3.13, front, site.entry[1] - site.entry[0], 0.66, 0.21, stone);
  for (let x = 0.75; x < 4.9; x += 0.14) {
    box(x, height / 2, front + 0.15, 0.048, height - 0.045, 0.08, wood);
  }
  for (const x of [-7.87, 4.93]) {
    box(x, height / 2, back, 0.21, height, 0.24, dark);
  }
  for (const x of [-6.8, -3, 1.78]) {
    for (const z of [0.45, 4.4, 7]) box(x, 3.45, z, 0.17, 0.045, 0.17, dark);
  }
  box(4.85, height / 2, -2.17, 0.20, height, 0.20, stone, true);
  box(-7.94, height / 2, -2.17, 0.20, height, 0.20, stone, true);

  // Living room and kitchen.
  slab(-7.25, -2.15, 0.0, 3.55, 0.065, surface(0xa69f85), 0.03);
  box(-5.52, 0.27, 2.81, 3.0, 0.49, 0.96, textile, true);
  box(-5.52, 0.67, 3.22, 3, 0.48, 0.18, textile);
  for (let x = -6.45; x <= -4.58; x += 0.92) {
    box(x, 0.55, 2.70, 0.87, 0.13, 0.73, textile);
    box(x + 0.07, 0.75, 3.04, 0.45, 0.31, 0.15, cushion).rotation.x = -0.24;
  }
  for (const x of [-6.98, -4.07]) box(x, 0.52, 2.83, 0.16, 0.56, 0.94, textile);
  box(-5.55, 0.26, 1.42, 1.9, 0.50, 0.71, wood, true);
  box(-5.55, 0.54, 1.42, 2.0, 0.075, 0.8, pale);
  box(-5.82, 0.59, 1.5, 0.28, 0.038, 0.21, surface(0x554c3c)).rotation.y = 0.23;
  box(-7.5, 0.20, 1.02, 0.47, 0.37, 1.7, wood);
  box(-7.70, 1.18, 1.02, 0.11, 0.92, 1.7, dark);
  box(-5.29, 0.43, 7.41, 4.6, 0.86, 0.78, wood, true);
  box(-5.29, 0.9, 7.41, 4.68, 0.10, 0.87, pale);
  for (let x = -7.1; x <= -3.15; x += 0.63) {
    box(x, 0.64, 6.99, 0.21, 0.033, 0.045, dark);
  }
  box(-5.04, 0.48, 5.37, 2.78, 0.92, 1.0, plaster, true);
  box(-5.04, 0.977, 5.37, 2.9, 0.095, 1.15, pale);
  box(-4.7, 1.03, 5.37, 0.59, 0.015, 0.39, dark);
  box(-4.75, 1.178, 5.58, 0.04, 0.31, 0.044, dark);
  box(-4.75, 1.31, 5.49, 0.04, 0.037, 0.20, dark);
  for (const x of [-5.86, -4.83]) {
    mesh(new THREE.CylinderGeometry(.28, .26, .08, 20), wood, x, .62, 4.45);
    mesh(new THREE.CylinderGeometry(.035, .036, .61, 12), dark, x, .30, 4.45);
    mesh(new THREE.CylinderGeometry(.20, .20, .045, 18), dark, x, .045, 4.45);
    mesh(new THREE.CylinderGeometry(.22, .08, .18, 24), dark, x, 2.6, 5.33);
    mesh(new THREE.CylinderGeometry(.016, .016, .75, 10), dark, x, 3.04, 5.33);
  }

  // Dining table and outdoor loungers.
  box(2.76, 0.77, 4.96, 1.22, 0.10, 2.02, wood, true);
  box(2.76, .37, 4.96, .32, .74, 1.13, dark);
  for (const x of [1.88, 3.65]) {
    for (const z of [4.46, 5.45]) {
      box(x,.45,z,.55,.09,.56,wood,true);
      box(x + (x < 2 ? -.24 : .24),.69,z,.07,.49,.56,wood);
      for (const dx of [-.21,.21]) for (const dz of [-.21,.21]) box(x+dx,.22,z+dz,.043,.44,.043,dark);
    }
  }
  for (const x of [7.0, 8.48]) {
    box(x, .17, 4.55, .90,.25,1.95,wood,true);
    box(x, .33, 4.65, .84,.12,1.64,textile);
    box(x, .57, 5.33, .82,.095,.80,textile).rotation.x = -.63;
  }
  mesh(new THREE.CylinderGeometry(.27,.25,.08,24),pale,7.75,.40,4.72);
  mesh(new THREE.CylinderGeometry(.08,.14,.36,16),dark,7.75,.18,4.72);

  // Irregular foliage collected in reusable materials.
  const foliage = [0x3e5037, 0x65704d, 0x7d8060, 0x525c43].map((color) => surface(color));
  const bark = surface(0x554735);
  const leafShape = new THREE.IcosahedronGeometry(1, 1);
  function branch(from, to, radius) {
    const a = new THREE.Vector3(...from);
    const b = new THREE.Vector3(...to);
    const middle = a.clone().add(b).multiplyScalar(.5);
    const piece = mesh(new THREE.CylinderGeometry(radius * .56, radius, a.distanceTo(b), 7), bark, ...middle.toArray());
    piece.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.sub(a).normalize());
  }

  function tree(x, z, size) {
    box(x, .13, z, 1.53, .26, 1.53, pale, true);
    box(x, .27, z, 1.33, .035, 1.33, surface(0x685c48));
    const crown = [x - .09, size * .68, z + .07];
    branch([x, .26, z], crown, size * .048);
    for (let index = 0; index < 9; index += 1) {
      const angle = index * 2.4;
      const spread = (.25 + random() * .34) * size;
      const tip = [x + Math.cos(angle) * spread, size * (.85 + random() * .44), z + Math.sin(angle) * spread];
      branch([crown[0], crown[1] - random() * .27, crown[2]], tip, size * .024);
      for (let leaf = 0; leaf < 6; leaf += 1) {
        const node = mesh(leafShape, foliage[leaf % foliage.length], tip[0] + (random() - .5) * size * .54, tip[1] + (random() - .5) * size * .34, tip[2] + (random() - .5) * size * .54);
        node.scale.set(size * (.12 + random() * .11),size * (.065 + random() * .08), size * (.11 + random() * .13));
        node.rotation.y = random() * 6;
      }
    }
  }

  tree(-6.45, -4.24, 2.55);
  tree(10.75, 8.65, 2.85);
  tree(-4.62, 10.29, 2.34);

  function grasses(x, z, spread, count) {
    for (let index = 0; index < count; index += 1) {
      const h = .15 + random() * .38;
      const blade = mesh(new THREE.ConeGeometry(.055, h, 3), foliage[index % foliage.length],
        x + (random() - .5) * spread, h * .46, z + (random() - .5) * .38);
      blade.rotation.z = (random() - .5) * .72;
      blade.rotation.x = (random() - .5) * .62;
    }
  }

  box(-4.15,.13,-6.66,3.7,.27,.57,pale,true);
  box(-4.15,.273,-6.66,3.5,.035,.42,surface(0x695e4b));
  grasses(-4.15,-6.66,3.45,48);
  const pot = mesh(new THREE.CylinderGeometry(.32,.21,.5,16), interior, 3.95,.25,.11);
  pot.rotation.y = .3;
  for (let index = 0; index < 11; index += 1) {
    const leaf = mesh(leafShape, green, 3.95 + (random() - .5) * .51, .59 + random() * .47, .11 + (random() - .5) * .46);
    leaf.scale.set(.095, .37, .055);
    leaf.rotation.z = (random() - .5) * 1.2;
  }
  return { colliders, water: makeLandscape(scene, mesh, random) };
}

function makeLandscape(scene, mesh, random) {
  const sky = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: {
      low: { value: new THREE.Color(0xd8ddd1) },
      high: { value: new THREE.Color(0x78a9bf) }
    },
    vertexShader: `
      varying vec3 direction;
      void main() {
        direction = position;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform vec3 low;
      uniform vec3 high;
      varying vec3 direction;
      void main() {
        vec3 ray = normalize(direction);
        float height = max(ray.y, 0.0);
        vec3 col = mix(low, high, smoothstep(0.0, 0.6, height));
        float bands = sin(ray.x * 19.0 + sin(ray.z * 16.0) * 1.8 + ray.y * 54.0);
        float cloud = smoothstep(0.54, 1.0, bands) * smoothstep(0.028, 0.14, height) * (1.0 - smoothstep(0.2, 0.44, height));
        col = mix(col, vec3(0.93,0.92,0.87), cloud * 0.24);
        gl_FragColor = vec4(col, 1.);
        #include <colorspace_fragment>
      }
    `
  });
  const skyMesh = mesh(new THREE.SphereGeometry(850, 36, 20), sky, 0, 0, 0, scene);
  skyMesh.castShadow = false;
  skyMesh.receiveShadow = false;
  skyMesh.renderOrder = -10;

  function waterSurface(width, depth, x, y, z, pool) {
    const material = new THREE.ShaderMaterial({
      uniforms: {
        time: { value: 0 },
        swimmingPool: { value: pool ? 1.0 : 0.0 },
        low: { value: new THREE.Color(pool ? 0x358e89 : 0x3c727e) },
        high: { value: new THREE.Color(pool ? 0x88b9a2 : 0xadbec1) }
      },
      vertexShader: `
        varying vec3 world;
        void main() {
          world = (modelMatrix * vec4(position, 1.)).xyz;
          gl_Position = projectionMatrix * viewMatrix * vec4(world, 1.);
        }
      `,
      fragmentShader: `
        uniform float time;
        uniform float swimmingPool;
        uniform vec3 low;
        uniform vec3 high;
        varying vec3 world;
        void main() {
          vec2 p = world.xz * mix(0.67, 2.5, swimmingPool);
          float a = sin(dot(p, vec2(1.2, 4.5)) + time * 0.75 + sin(p.x * 0.9 - time * 0.21));
          float b = cos(dot(p, vec2(-1.3, 2.7)) - time * .81 + sin(p.y * 1.5));
          float dist = distance(cameraPosition, world);
          float roughness = (1.0 - smoothstep(16., 135., dist));
          float lines = pow(max(0., (a+b) * 0.5), 6.) * roughness;
          float horizon = smoothstep(10., 225., dist) * (1.0 - swimmingPool);
          vec3 col = mix(low, high, clamp(.18 + horizon * .79 + (a+b) * .026, 0., 1.));
          col = mix(col, vec3(.71,.89,.82), lines * mix(.17,.62,swimmingPool));
          gl_FragColor = vec4(col, 1.);
          #include <colorspace_fragment>
        }
      `
    });
    const water = mesh(new THREE.PlaneGeometry(width, depth), material, x, y, z, scene);
    water.rotation.x = -Math.PI / 2;
    water.castShadow = false;
    water.receiveShadow = false;
    return material;
  }

  const [poolLeft, poolRight, poolBack, poolFront] = site.pool;
  const ocean = waterSurface(1570, 1570, 0, -2.05, 0, false);
  const pool = waterSurface(poolRight - poolLeft, poolFront - poolBack, (poolLeft + poolRight) / 2, -.105, (poolBack + poolFront) / 2, true);

  for (const [x, z, width, height, color] of [[-82,-100,95,14,0x7c9798],[-17,-164,135,22,0x83999b],[84,-125,110,13,0x7d9697]]) {
    const points = [];
    const sections = 17;
    for (let index = 0; index < sections; index += 1) {
      const progress = index / (sections - 1);
      const h = Math.sin(progress * Math.PI) * (0.16 + random() * .78) * height;
      points.push(new THREE.Vector2(progress * width, h));
    }
    const shape = new THREE.Shape(points);
    shape.lineTo(width, -1);
    shape.lineTo(0, -1);
    shape.closePath();
    const island = mesh(new THREE.ShapeGeometry(shape), new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide }), x - width / 2, -2, z, scene);
    island.castShadow = false;
  }
  return [ocean, pool];
}
