// The owner's desk, built from basic shapes and flat colours after the photos
// in media/desk/ (not published). Units are metres; see objects.ts for the axes.
//
// Plain three.js with named imports: the bundler keeps only the classes used here.
import {
  BoxGeometry,
  Color,
  CylinderGeometry,
  DirectionalLight,
  DoubleSide,
  Group,
  HemisphereLight,
  IcosahedronGeometry,
  InstancedMesh,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  Object3D,
  PlaneGeometry,
  PointLight,
  Scene,
  ShadowMaterial,
  SphereGeometry,
  SRGBColorSpace,
  TextureLoader,
  TorusGeometry,
  type BufferGeometry,
  type Material,
} from 'three';
import type { Theme } from '../../theme';
import { DESK_TOP as TOP, type DeskObject } from './objects';

type V3 = [number, number, number];
type Id = DeskObject['id'];
export type Screens = { monitor?: string; laptop?: string; ipad?: string };

const C = {
  top: '#e9e2d0',
  wood: '#c8a678',
  white: '#f1efe9',
  cream: '#e4d8bf',
  black: '#17181a',
  graphite: '#2a2c30',
  navy: '#1d2a4a',
  folio: '#d8cfbd',
  orange: '#e2572b',
  yellow: '#f5c518',
  green: '#4f9a54',
  glass: '#b9d4d6',
};

type Options = { position: V3; rotation?: V3; cast?: boolean; rough?: number; scale?: V3 };

export function buildDesk(screens: Screens, shadows: boolean, onChange: () => void) {
  const scene = new Scene();
  const lifts = {} as Record<Id, Group>;

  const add = (parent: Object3D, geometry: BufferGeometry, material: Material, o: Options) => {
    const mesh = new Mesh(geometry, material);
    mesh.position.set(...o.position);
    if (o.rotation) mesh.rotation.set(...o.rotation);
    if (o.scale) mesh.scale.set(...o.scale);
    mesh.castShadow = !!o.cast && shadows;
    mesh.receiveShadow = shadows;
    parent.add(mesh);
    return mesh;
  };
  const flat = (color: string, roughness = 0.85) => new MeshStandardMaterial({ color, roughness });
  const box = (parent: Object3D, size: V3, color: string, o: Options) =>
    add(parent, new BoxGeometry(...size), flat(color, o.rough), o);
  const cyl = (parent: Object3D, r: number, h: number, color: string, o: Options & { r2?: number }) =>
    add(parent, new CylinderGeometry(o.r2 ?? r, r, h, 24), flat(color, 0.8), o);
  const group = (parent: Object3D, position: V3 = [0, 0, 0], rotation: V3 = [0, 0, 0]) => {
    const g = new Group();
    g.position.set(...position);
    g.rotation.set(...rotation);
    parent.add(g);
    return g;
  };
  /** A group that rises when its object is hovered or focused (effect 5). */
  const lift = (id: Id) => (lifts[id] = group(scene));

  /** A project screenshot on a screen, cropped to fill it. Unlit, so it glows at night. */
  const screen = (parent: Object3D, url: string | undefined, size: [number, number], o: Options) => {
    const material = new MeshBasicMaterial({ color: '#1c5b57', toneMapped: false });
    add(parent, new PlaneGeometry(...size), material, o);
    if (!url) return;
    new TextureLoader().load(url, (texture) => {
      texture.colorSpace = SRGBColorSpace;
      const image = texture.image as { width: number; height: number };
      const ratio = image.width / image.height / (size[0] / size[1]);
      texture.repeat.set(ratio > 1 ? 1 / ratio : 1, ratio > 1 ? 1 : ratio);
      texture.offset.set((1 - texture.repeat.x) / 2, 1 - texture.repeat.y); // keep the top of the screenshot
      material.map = texture;
      material.color.set('#ffffff');
      material.needsUpdate = true;
      onChange();
    });
  };

  // ----- light: one warm lamp at night, a high sun by day -----
  const sky = new HemisphereLight();
  const sun = new DirectionalLight();
  sun.castShadow = shadows;
  sun.shadow.mapSize.set(1024, 1024);
  Object.assign(sun.shadow.camera, { left: -2.2, right: 2.2, top: 2.2, bottom: -2.2 });
  sun.shadow.bias = -0.0004;
  const bulb = new PointLight('#ffa55c', 5, 5, 1.6);
  bulb.position.set(0.92, 1.5, -0.5);
  scene.add(sky, sun, bulb);

  // Floor: invisible except for the shadow it catches.
  const floor = new ShadowMaterial();
  if (shadows) add(scene, new PlaneGeometry(7, 7), floor, { position: [0, 0, 0], rotation: [-Math.PI / 2, 0, 0] });

  // ----- desk -----
  box(scene, [1.5, 0.028, 0.75], C.top, { position: [0, TOP - 0.014, 0], cast: true });
  box(scene, [1.5, 0.012, 0.75], C.wood, { position: [0, TOP - 0.034, 0] });
  for (const x of [-0.58, 0.58]) {
    box(scene, [0.08, 0.68, 0.06], C.white, { position: [x, 0.37, 0], cast: true });
    box(scene, [0.08, 0.03, 0.66], C.white, { position: [x, 0.015, 0] });
  }

  // ----- monitor, with the duck on its corner -----
  const monitor = lift('monitor');
  box(monitor, [0.26, 0.012, 0.2], C.black, { position: [0.05, TOP + 0.006, -0.26] });
  box(monitor, [0.74, 0.44, 0.025], C.black, { position: [0.05, 1.07, -0.28], cast: true });
  screen(monitor, screens.monitor, [0.71, 0.41], { position: [0.05, 1.07, -0.2665] });

  const duck = lift('duck');
  const yellow = flat(C.yellow, 0.5);
  add(duck, new SphereGeometry(0.024, 16, 12), yellow, { position: [0.37, 1.31, -0.28], cast: true });
  add(duck, new SphereGeometry(0.016, 16, 12), yellow, { position: [0.37, 1.343, -0.268] });
  box(duck, [0.012, 0.005, 0.012], C.orange, { position: [0.37, 1.341, -0.25] });

  // ----- MacBook on its stand -----
  const macbook = lift('macbook');
  box(macbook, [0.26, 0.01, 0.22], C.black, { position: [-0.5, TOP + 0.005, -0.17] });
  box(macbook, [0.03, 0.16, 0.03], C.black, { position: [-0.5, TOP + 0.075, -0.24], rotation: [0.35, 0, 0] });
  const laptop = group(macbook, [-0.5, TOP + 0.13, -0.13], [0.3, 0, 0]);
  box(laptop, [0.32, 0.012, 0.22], C.navy, { position: [0, 0, 0], cast: true, rough: 0.5 });
  const lid = group(laptop, [0, 0.006, -0.11], [-0.42, 0, 0]);
  box(lid, [0.32, 0.21, 0.008], C.navy, { position: [0, 0.105, 0], cast: true, rough: 0.5 });
  screen(lid, screens.laptop, [0.3, 0.19], { position: [0, 0.105, 0.0045] });
  // block figure under the stand
  box(scene, [0.05, 0.03, 0.05], C.orange, { position: [-0.42, TOP + 0.025, -0.1] });

  // ----- iPad in its folio, leaning back -----
  const ipad = group(lift('ipad'), [0.06, TOP, -0.04], [-0.28, 0, 0]);
  box(ipad, [0.19, 0.25, 0.012], C.folio, { position: [0, 0.125, 0], cast: true });
  screen(ipad, screens.ipad, [0.165, 0.225], { position: [0, 0.125, 0.0065] });

  // ----- keyboard (one instanced mesh for the keys), mouse and mat, coaster -----
  box(scene, [0.335, 0.022, 0.125], C.navy, { position: [-0.08, TOP + 0.011, 0.13], cast: true });
  const COLS = 14;
  const ROWS = 5;
  const keys = new InstancedMesh(new BoxGeometry(0.019, 0.012, 0.019), new MeshStandardMaterial({ roughness: 0.7 }), COLS * ROWS);
  keys.position.set(-0.08, TOP + 0.03, 0.13);
  const slot = new Object3D();
  const colour = new Color();
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      const i = r * COLS + c;
      slot.position.set((c - (COLS - 1) / 2) * 0.0225, 0, (r - (ROWS - 1) / 2) * 0.0225);
      slot.updateMatrix();
      keys.setMatrixAt(i, slot.matrix);
      const edge = c === 0 || c >= COLS - 2 || r === ROWS - 1;
      keys.setColorAt(i, colour.set(i === 0 ? C.orange : edge ? C.navy : C.white));
    }
  }
  scene.add(keys);
  box(scene, [0.3, 0.004, 0.25], C.black, { position: [0.34, TOP + 0.002, 0.15], rough: 1 });
  add(scene, new SphereGeometry(0.032, 20, 12), flat(C.graphite, 0.4), {
    position: [0.34, TOP + 0.02, 0.15],
    scale: [1, 0.55, 1.6],
    cast: true,
  });
  cyl(scene, 0.05, 0.008, C.wood, { position: [0.3, TOP + 0.004, -0.09] });

  // ----- charging stand and headphones -----
  box(scene, [0.07, 0.12, 0.012], C.black, { position: [0.46, TOP + 0.06, -0.27], rotation: [-0.2, 0, 0], cast: true });
  add(scene, new TorusGeometry(0.075, 0.012, 10, 24, Math.PI), flat(C.black, 0.6), {
    position: [0.6, TOP + 0.085, -0.24],
    rotation: [0, 0.5, 0],
    cast: true,
  });
  cyl(scene, 0.038, 0.03, C.graphite, { position: [0.534, TOP + 0.05, -0.204], rotation: [0, 0.5, Math.PI / 2] });
  cyl(scene, 0.038, 0.03, C.graphite, { position: [0.666, TOP + 0.05, -0.276], rotation: [0, 0.5, Math.PI / 2] });

  // ----- plant in a glass -----
  cyl(scene, 0.022, 0.07, C.glass, { position: [0.67, TOP + 0.035, -0.02] });
  add(scene, new IcosahedronGeometry(0.045, 0), new MeshStandardMaterial({ color: C.green, roughness: 0.9, flatShading: true }), {
    position: [0.67, TOP + 0.115, -0.02],
    scale: [1, 0.9, 1],
    cast: true,
  });

  // ----- camera -----
  const camera = lift('camera');
  box(camera, [0.13, 0.075, 0.055], C.black, { position: [0.56, TOP + 0.038, 0.2], rotation: [0, -0.5, 0], cast: true, rough: 0.6 });
  cyl(camera, 0.034, 0.07, C.graphite, { position: [0.53, TOP + 0.038, 0.252], rotation: [Math.PI / 2, 0, 0.5], cast: true });

  // ----- floor lamp behind the desk -----
  const lamp = lift('lamp');
  cyl(lamp, 0.16, 0.02, C.black, { position: [1.12, 0.01, -0.62] });
  cyl(lamp, 0.012, 1.62, C.black, { position: [1.12, 0.82, -0.62], cast: true });
  cyl(lamp, 0.01, 0.26, C.black, { position: [1.02, 1.67, -0.56], rotation: [0.45, 0, 1.05] });
  const shade = new MeshStandardMaterial({ color: C.orange, emissive: C.orange, roughness: 0.6, side: DoubleSide });
  add(lamp, new SphereGeometry(0.16, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), shade, { position: [0.92, 1.62, -0.5], cast: true });

  // ----- chair, pulled out to the left -----
  const chair = group(scene, [-0.3, 0, 0.82], [0, 0.35, 0]);
  box(chair, [0.48, 0.06, 0.46], C.cream, { position: [0, 0.47, 0], cast: true });
  box(chair, [0.46, 0.5, 0.045], C.white, { position: [0, 0.82, 0.24], rotation: [0.12, 0, 0], cast: true });
  box(chair, [0.3, 0.14, 0.04], C.white, { position: [0, 1.17, 0.29], rotation: [0.12, 0, 0] });
  for (const x of [-0.27, 0.27]) box(chair, [0.05, 0.03, 0.26], C.cream, { position: [x, 0.66, 0.02] });
  cyl(chair, 0.025, 0.36, C.white, { position: [0, 0.27, 0] });
  cyl(chair, 0.24, 0.035, C.white, { position: [0, 0.04, 0], r2: 0.05, cast: true });

  function setTheme(theme: Theme) {
    const dark = theme === 'dark';
    sky.color.set(dark ? '#6a7694' : '#ffffff');
    sky.groundColor.set(dark ? '#141416' : '#b9b2a3');
    sky.intensity = dark ? 0.9 : 1.7;
    sun.position.set(dark ? -1.5 : -2, dark ? 3.5 : 4, dark ? 2.5 : 3);
    sun.color.set(dark ? '#aab8e6' : '#fff6e8');
    sun.intensity = dark ? 0.6 : 2.2;
    bulb.visible = dark;
    shade.emissiveIntensity = dark ? 1.4 : 0.15;
    floor.opacity = dark ? 0.45 : 0.2;
  }

  return { scene, lifts, setTheme };
}
