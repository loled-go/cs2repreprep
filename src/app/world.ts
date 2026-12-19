import * as T from "three";
import { colors, type Options } from "./config";
export const V = T.Vector3;
export function world(o: Options) {
  const night = o.arena === 1,
    scene = new T.Scene(),
    hands = new T.Scene(),
    camera = new T.PerspectiveCamera(74, 1, 0.035, 145),
    view = new T.PerspectiveCamera(62, 1, 0.02, 8);
  const renderer = new T.WebGLRenderer({ antialias: true });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFShadowMap;
  renderer.autoClear = false;
  renderer.setPixelRatio(Math.min(1.5, devicePixelRatio));
  const sky = night ? 0x365374 : 0x87c5e6;
  scene.background = new T.Color(sky);
  scene.fog = new T.FogExp2(night ? 0x294265 : 0xffebcf, night ? 0.024 : 0.014);
  const sun = new T.DirectionalLight(
    night ? 0x8fbaff : 0xffe4b5,
    night ? 1.8 : 2.55,
  );
  sun.position.set(-17, 29, 14);
  sun.castShadow = true;
  Object.assign(sun.shadow.camera, {
    near: 0.5,
    far: 85,
    left: -36,
    right: 36,
    top: 36,
    bottom: -36,
  });
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.bias = -0.00035;
  sun.shadow.normalBias = 0.022;
  scene.add(
    sun,
    new T.HemisphereLight(
      night ? 0xb4caff : 0xf3faff,
      night ? 0x79648a : 0xffdfbd,
      night ? 1 : 1.62,
    ),
  );
  const lamp = new T.DirectionalLight(0xffefda, 2);
  lamp.position.set(-1, 3, -2);
  hands.add(lamp, new T.HemisphereLight(0xffffff, 0x8999bb, 1.6));
  const cube = new T.BoxGeometry(),
    mats = new Map<string, T.Material>();
  function mat(color: string) {
    if (!mats.has(color))
      mats.set(
        color,
        new T.MeshStandardMaterial({ color, roughness: 0.65, metalness: 0.17 }),
      );
    return mats.get(color)!;
  }
  function box(
    parent: T.Object3D,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    c: string | T.Material,
    cast = true,
  ) {
    const b = new T.Mesh(cube, typeof c === "string" ? mat(c) : c);
    b.position.set(x, y, z);
    b.scale.set(w, h, d);
    b.castShadow = cast;
    b.receiveShadow = true;
    parent.add(b);
    return b;
  }
  function texture(label = "") {
    const c = document.createElement("canvas");
    c.width = c.height = 512;
    const ctx = c.getContext("2d")!;
    ctx.fillStyle = label ? "#bf5326" : "#dedbd4";
    ctx.fillRect(0, 0, 512, 512);
    ctx.fillStyle = "#ffffff15";
    for (let i = 0; i < 42000; i++) {
      ctx.fillStyle = i % 2 ? "#00000011" : "#ffffff40";
      ctx.fillRect(
        Math.random() * 512,
        Math.random() * 512,
        Math.random() * 5,
        Math.random() * 5,
      );
    }
    ctx.fillStyle = "#1112";
    ctx.fillRect(0, 0, 2, 512);
    ctx.fillRect(0, 0, 512, 2);
    ctx.fillStyle = "#fff";
    ctx.font = "bold 320px Arial";
    ctx.textAlign = "center";
    ctx.fillText(label, 256, 371);
    const map = new T.CanvasTexture(c);
    map.colorSpace = T.SRGBColorSpace;
    map.wrapS = map.wrapT = T.RepeatWrapping;
    return map;
  }
  const concrete = new T.MeshStandardMaterial({
      map: texture(),
      color: night ? 0x64758b : 0xe0c7ac,
    }),
    floor = concrete.clone();
  floor.map = texture();
  floor.map.repeat.set(13, 13);
  floor.color.set(night ? 0x535e6a : 0xb69f87);
  const sign = new T.MeshStandardMaterial({
    map: texture(night ? "B2" : "07"),
  });
  const steel = "#34434b",
    rust = "#aa4927",
    gold = "#ffb436";
  const blocks: { x: number; z: number; w: number; d: number }[] = [],
    walls: T.Mesh[] = [];
  function wall(
    x: number,
    z: number,
    w: number,
    d: number,
    h: number,
    c: string | T.Material,
  ) {
    blocks.push({ x, z, w: w / 2, d: d / 2 });
    walls.push(box(scene, x, h / 2, z, w, h, d, c));
  }
  walls.push(box(scene, 0, -0.15, 0, 60, 0.3, 60, floor, false));
  for (let s = -1; s <= 1; s += 2) {
    for (let i = -20; i <= 20; i += 4) {
      box(scene, s * 10, 0.008, i, 0.12, 0.01, 2, gold, false);
      box(scene, i, 0.008, s * 10, 2, 0.01, 0.12, gold, false);
    }
    for (let axis = 0; axis < 2; axis++) {
      const side = new T.Group();
      side.rotation.y = (axis * Math.PI) / 2;
      scene.add(side);
      wall(
        axis ? s * 23 : 0,
        axis ? 0 : s * 23,
        axis ? 2 : 46,
        axis ? 46 : 2,
        5,
        concrete,
      );
      box(side, 0, 3.9, s * 21.97, 44, 0.36, 0.07, rust);
      box(side, 0, 5, s * 23, 46, 0.18, 2.2, steel);
      box(side, 0, 2.55, s * 21.88, 3, 3, 0.1, sign);
      for (let i = -18; i <= 18; i += 6) {
        const h = 7 + Math.cos(i * 2 + s) * 2;
        box(side, i, h / 2, s * 26, 5.95, h, 5, night ? steel : concrete);
        box(side, i, h - 0.7, s * 23.45, 5, 0.7, 0.2, "#244452");
        box(side, i, 2.5, s * 21.83, 0.28, 5, 0.34, steel);
        if (night) {
          box(
            side,
            i,
            4.2,
            s * 21.6,
            1.4,
            0.14,
            0.22,
            new T.MeshBasicMaterial({ color: 0xffde96 }),
          );
          if (i % 18 === 0) {
            const light = new T.PointLight(0xff9238, 36, 10);
            light.position.set(i, 4, s * 20);
            side.add(light);
          }
        }
      }
      for (let j = 0; j < 3; j++) {
        box(side, j * 0.45 - 7, 9, s * 25, 0.09, 9 - j, 0.09, steel);
        box(side, -7, 11 + j * 0.8, s * 25, 2, 0.1, 0.1, steel);
      }
    }
  }
  const layout = night
    ? [
        [0, 0, 8, 3],
        [-9, 6, 3, 8],
        [9, -6, 3, 8],
        [12, 7, 7, 3],
        [-12, -7, 7, 3],
        [0, 13, 6, 3],
        [0, -13, 6, 3],
      ]
    : [
        [0, 0, 5, 5],
        [-9, 5, 3, 7],
        [9, -5, 3, 7],
        [-12, -8, 7, 3],
        [12, 8, 7, 3],
        [3, 12, 3, 4],
        [-3, -12, 3, 4],
      ];
  for (const [x, z, w, d] of layout) {
    const c = night ? (x > 0 ? rust : "#256575") : concrete;
    wall(x, z, w, d, 3.15, c);
    box(scene, x, 3.15, z, w + 0.1, 0.15, d + 0.1, steel);
    box(scene, x, 2.48, z, w + 0.02, 0.42, d + 0.02, rust);
    if (night) {
      for (let i = 0.3; i < w; i += 0.48)
        box(scene, x - w / 2 + i, 1.54, z, 0.09, 3, d + 0.1, c, false);
    } else if (x === 0) box(scene, x, 1.7, z, 1.6, 1.6, d + 0.04, sign);
    else {
      for (const j of [-1, 1])
        box(scene, x + w * 0.38 * j, 1.5, z, 0.105, 3, d + 0.08, steel);
      for (let j = 0; j < 4; j++)
        box(scene, x, 1.1 + j * 0.11, z, 1.25, 0.055, d + 0.07, steel);
    }
  }
  for (const [x, z] of [
    [-16, 0],
    [16, 0],
    [-14, 14],
    [14, -14],
    [6, 4],
    [-6, -4],
    [-17, -16],
    [17, 16],
  ]) {
    wall(x, z, 2.2, 2.2, 1.92, "#956a40");
    for (const s of [-1, 1]) {
      box(scene, x + s * 0.78, 0.96, z, 0.15, 2, 2.27, steel);
      box(scene, x, 0.96, z + s * 0.78, 2.27, 2, 0.15, steel);
      box(scene, x, 0.96 + s * 0.8, z, 2.24, 0.14, 2.24, "#574434");
    }
  }
  const free = (x: number, z: number, r = 0.4) =>
    !blocks.some(
      (b) => Math.abs(x - b.x) < b.w + r && Math.abs(z - b.z) < b.d + r,
    ) && Math.max(Math.abs(x), Math.abs(z)) < 22 - r;
  function actor() {
    const a = new T.Group(),
      legs = [];
    scene.add(a);
    box(a, 0, 1.07, 0, 0.62, 0.77, 0.46, "#242b34");
    box(a, 0, 1.18, 0.04, 0.65, 0.31, 0.47, "#ab3822");
    box(a, 0, 1.68, 0, 0.5, 0.51, 0.49, "#171b21");
    box(a, 0, 1.83, 0, 0.55, 0.21, 0.53, "#38434b");
    box(a, 0, 1.7, 0.24, 0.43, 0.13, 0.09, "#ff5b29");
    for (const s of [-1, 1]) {
      legs.push(box(a, 0.17 * s, 0.39, 0, 0.27, 0.78, 0.32, "#283039"));
      box(a, 0.4 * s, 1.19, 0.2, 0.22, 0.26, 0.78, steel);
      box(a, 0.4 * s, 1.22, 0.04, 0.24, 0.28, 0.18, "#dd502d");
    }
    const gun = box(a, 0.17, 1.32, 0.6, 0.18, 0.22, 0.89, "#14151a");
    const flash = box(
      a,
      0.17,
      1.32,
      1.07,
      0.19,
      0.18,
      0.24,
      new T.MeshBasicMaterial({ color: 0xffd565 }),
    );
    flash.visible = false;
    return { a, legs, gun, flash };
  }
  const weapon = new T.Group();
  weapon.scale.setScalar(0.85);
  hands.add(weapon);
  const guns = [new T.Group(), new T.Group(), new T.Group()];
  weapon.add(...guns);
  const finish = colors[o.skin],
    black = "#15191d",
    metal = "#394149";
  const flashes: T.Mesh[] = [];
  for (let j = 0; j < 2; j++) {
    const g = guns[j],
      len = j ? 0.34 : 0.74;
    box(g, 0, -0.17, 0, 0.1, 0.32, 0.13, black).rotation.x = -0.22;
    box(g, 0, 0, -len / 2, 0.116, 0.14, len, metal);
    box(g, 0, 0.045, -len / 2, 0.122, 0.079, len, finish);
    for (let i = 0; i < 6; i++)
      box(g, 0, 0.05, -0.03 - i * 0.021, 0.126, 0.062, 0.008, black);
    box(g, 0, 0.085, -0.04, 0.09, 0.045, 0.045, black);
    box(g, 0, 0.11, -len + 0.028, 0.017, 0.06, 0.028, black);
    if (!j) {
      box(g, 0, -0.16, -0.29, 0.1, 0.3, 0.14, black).rotation.x = 0.18;
      box(g, 0, 0, -0.8, 0.064, 0.069, 0.27, black);
      box(g, 0, 0, -0.95, 0.085, 0.09, 0.13, metal);
      box(g, 0, 0.1, -0.35, 0.089, 0.038, 0.68, black);
      for (let i = 0; i < 15; i++) {
        box(g, 0, 0.125, -0.04 - i * 0.044, 0.106, 0.014, 0.019, metal);
        box(g, 0, 0.014, -0.39 - i * 0.022, 0.125, 0.044, 0.012, black);
      }
      box(g, 0, 0.14, -0.22, 0.14, 0.04, 0.155, metal);
      for (const s of [-1, 1])
        box(g, s * 0.064, 0.21, -0.22, 0.018, 0.11, 0.095, black);
      box(g, 0, 0.27, -0.22, 0.14, 0.024, 0.095, black);
      box(
        g,
        0,
        0.213,
        -0.23,
        0.01,
        0.01,
        0.01,
        new T.MeshBasicMaterial({ color: 0xff3020 }),
      );
      box(g, -0.18, -0.27, -0.43, 0.16, 0.16, 0.59, "#313a40").rotation.set(
        -0.55,
        -0.62,
        0,
      );
      box(g, -0.06, -0.09, -0.56, 0.166, 0.158, 0.21, black);
      for (let i = 0; i < 4; i++)
        box(g, -0.086, -0.027, -0.49 - 0.044 * i, 0.055, 0.135, 0.039, metal);
    }
    const f = box(
      g,
      0,
      0,
      j ? -0.41 : -1.08,
      0.14,
      0.15,
      0.27,
      new T.MeshBasicMaterial({ color: 0xffdd72 }),
    );
    flashes.push(f);
  }
  const blade = guns[2],
    k = o.knife;
  box(blade, 0, 0, 0, 0.062, 0.065, 0.34, black);
  const hinge = box(blade, 0.035, 0, 0, 0.03, 0.071, 0.335, finish);
  for (let i = 0; i < 5; i++)
    box(blade, -0.032, 0, 0.114 - 0.05 * i, 0.012, 0.068, 0.022, finish);
  if (k === 1 || k === 2) {
    const ring = new T.Mesh(
      new T.TorusGeometry(0.063, 0.014, 10, 32),
      mat(finish),
    );
    ring.rotation.y = Math.PI / 2;
    ring.position.z = 0.19;
    blade.add(ring);
  }
  if (k === 3) box(blade, 0, 0, -0.16, 0.04, 0.18, 0.025, finish);
  const shape = new T.Shape();
  shape.moveTo(0, -0.038);
  if (k === 0) {
    shape.lineTo(0.39, 0.01);
    shape.lineTo(0.26, 0.042);
  } else if (k === 3) {
    shape.quadraticCurveTo(0.41, -0.085, 0.48, 0.085);
    shape.lineTo(0.32, 0.044);
  } else {
    shape.quadraticCurveTo(0.18, 0.048, 0.3, k === 1 ? -0.14 : -0.24);
    shape.quadraticCurveTo(0.32, 0.094, 0, 0.055);
  }
  shape.lineTo(0, 0.04);
  shape.closePath();
  const edge = new T.Mesh(
    new T.ExtrudeGeometry(shape, {
      depth: 0.014,
      bevelSegments: 2,
      bevelThickness: 0.006,
      bevelSize: 0.009,
    }),
    [mat(finish), mat("#f4f6ff")],
  );
  edge.rotation.y = Math.PI / 2;
  edge.position.set(-0.01, 0, -0.16);
  blade.add(edge);
  box(weapon, 0.055, -0.31, 0.13, 0.185, 0.19, 0.54, "#303439").rotation.x =
    0.66;
  box(weapon, 0.02, -0.17, 0, 0.19, 0.22, 0.21, black);
  box(weapon, 0.047, -0.237, 0.088, 0.198, 0.046, 0.21, finish);
  for (let i = 0; i < 4; i++)
    box(weapon, -0.048, -0.09 - i * 0.042, -0.068, 0.09, 0.037, 0.09, metal);
  function dispose() {
    for (const s of [scene, hands])
      s.traverse((obj) => {
        if (obj instanceof T.Mesh) {
          obj.geometry.dispose();
          for (const m of [obj.material].flat()) {
            m.map?.dispose();
            m.dispose();
          }
        }
      });
    renderer.dispose();
    renderer.domElement.remove();
  }
  return {
    renderer,
    scene,
    hands,
    view,
    camera,
    walls,
    free,
    actor,
    guns,
    flashes,
    weapon,
    hinge,
    dispose,
  };
}
