// The live desk. Loaded only after the gates in gates.ts pass. It draws over
// the still picture; the still's hotspots stay on top as the real links and
// buttons, and this scene only reacts to them.
import { PCFSoftShadowMap, PerspectiveCamera, Vector3, WebGLRenderer } from 'three';
import { getTheme, onThemeChange, setTheme as saveTheme, type Theme } from '../../theme';
import { buildDesk, type Screens } from './DeskScene';
import { CAMERA, deskObjects, type DeskObject } from './objects';
import { decide, PROBE_MS } from './probe';
import './desk.css';

type Id = DeskObject['id'];

const TARGET = new Vector3(...CAMERA.target);
const HOME = new Vector3(...CAMERA.position);
const UP = new Vector3(0, 1, 0);
const DRIFT = (5 * Math.PI) / 180;
const RISE = 0.02; // effect 5: 2 cm

export function mount(el: HTMLElement, screens: Screens) {
  const box = el.closest<HTMLElement>('.desk')!;
  // `/?capture=dark` or `/?capture=light` (development) draws one clean frame for the stills.
  const capture = import.meta.env.DEV ? (new URLSearchParams(location.search).get('capture') as Theme | null) : null;
  const coarse = matchMedia('(pointer: coarse)').matches;

  const renderer = new WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: !!capture });
  renderer.setPixelRatio(capture ? 1 : Math.min(devicePixelRatio, coarse ? 1.5 : 2));
  renderer.shadowMap.enabled = !coarse; // touch devices: no shadows
  renderer.shadowMap.type = PCFSoftShadowMap;

  const camera = new PerspectiveCamera(CAMERA.fov, 16 / 9, 0.1, 30);
  camera.position.copy(HOME);
  camera.lookAt(TARGET);

  let frame = 0; // pending animation frame; 0 when idle
  let live = false;
  let active: Id | null = null;
  const draw = () => renderer.render(desk.scene, camera);
  /** Draws once on the next frame, and keeps drawing while an object is still moving. */
  const requestDraw = () => {
    if (!live || frame) return;
    frame = requestAnimationFrame(() => {
      frame = 0;
      let moving = false;
      for (const [id, group] of Object.entries(desk.lifts)) {
        const gap = (active === id ? RISE : 0) - group.position.y;
        if (Math.abs(gap) < 0.0005) continue;
        group.position.y += gap * 0.2;
        moving = true;
      }
      draw();
      if (moving) requestDraw();
    });
  };

  const desk = buildDesk(screens, !coarse, requestDraw);
  desk.setTheme(capture ?? getTheme());

  const wrap = document.createElement('div');
  wrap.className = 'desk-canvas';
  wrap.setAttribute('aria-hidden', 'true');
  wrap.append(renderer.domElement);
  el.append(wrap);

  const resize = new ResizeObserver(() => {
    renderer.setSize(wrap.clientWidth, wrap.clientHeight, false);
    if (live) draw();
  });
  resize.observe(wrap);

  const cleanups = [
    () => resize.disconnect(),
    onThemeChange((theme) => {
      desk.setTheme(theme);
      requestDraw();
    }),
  ];

  /** Leaves the still and its hotspots as they were. */
  const remove = () => {
    live = false;
    cancelAnimationFrame(frame);
    cleanups.forEach((fn) => fn());
    box.classList.remove('desk-live');
    wrap.remove();
    renderer.dispose();
  };
  // A lost graphics context cannot draw: fall back to the still.
  renderer.domElement.addEventListener('webglcontextlost', remove);

  for (const spot of box.querySelectorAll<HTMLElement>('[data-desk]')) {
    const on = () => {
      active = spot.dataset.desk as Id;
      requestDraw();
    };
    const off = () => {
      active = null;
      requestDraw();
    };
    spot.addEventListener('pointerenter', on);
    spot.addEventListener('focus', on);
    spot.addEventListener('pointerleave', off);
    spot.addEventListener('blur', off);
  }

  const goLive = () => {
    live = true;
    camera.position.copy(HOME);
    camera.lookAt(TARGET);
    box.classList.add('desk-live'); // the still underneath fades out
    draw();
  };

  if (capture) {
    saveTheme(capture);
    document.documentElement.classList.add('capture');
    goLive();
    setTimeout(() => saveCapture(draw, renderer, camera, capture), 1500); // after the screen images load
    return;
  }

  // Frame-rate probe: while the canvas fades in, the camera drifts 5 degrees
  // into place and every frame is timed. Too slow, and the still stays.
  // The first frames compile shaders and upload geometry, which says nothing
  // about steady drawing speed, so timing starts after them.
  let warmup = 3;
  const times: number[] = [];
  const probe = (now: number) => {
    if (warmup > 0) {
      warmup--;
      draw();
      frame = requestAnimationFrame(probe);
      return;
    }
    times.push(now);
    const t = Math.min(1, (now - times[0]) / PROBE_MS);
    camera.position.copy(HOME).sub(TARGET).applyAxisAngle(UP, DRIFT * (1 - t) ** 2).add(TARGET);
    camera.lookAt(TARGET);
    draw();
    if (t < 1) frame = requestAnimationFrame(probe);
    else {
      frame = 0;
      if (decide(times) === 'keep') goLive();
      else remove();
    }
  };
  frame = requestAnimationFrame(probe);
}

/**
 * Development only. Posts the frame to the dev server, which writes
 * media/desk-stills/desk-<theme>.png, and with it each object's hotspot
 * (percent of the frame) and the renderer's counters as .cache/desk-report.json.
 */
function saveCapture(draw: () => void, renderer: WebGLRenderer, camera: PerspectiveCamera, theme: Theme) {
  draw();
  camera.updateMatrixWorld();
  const round = (n: number) => Math.round(n * 10) / 10;
  const rects = Object.fromEntries(
    deskObjects.map((o) => {
      const xs: number[] = [];
      const ys: number[] = [];
      for (const sx of [-0.5, 0.5]) for (const sy of [-0.5, 0.5]) for (const sz of [-0.5, 0.5]) {
        const p = new Vector3(
          o.box.center[0] + sx * o.box.size[0],
          o.box.center[1] + sy * o.box.size[1],
          o.box.center[2] + sz * o.box.size[2],
        ).project(camera);
        xs.push((p.x + 1) * 50);
        ys.push((1 - p.y) * 50);
      }
      const x = Math.min(...xs);
      const y = Math.min(...ys);
      return [o.id, { x: round(x), y: round(y), w: round(Math.max(...xs) - x), h: round(Math.max(...ys) - y) }];
    }),
  );
  const { calls, triangles } = renderer.info.render;
  const report = JSON.stringify({ rects, calls, triangles });
  renderer.domElement.toBlob(async (blob) => {
    const response = await fetch(`/__capture?theme=${theme}`, {
      method: 'POST',
      body: blob,
      headers: { 'x-desk-report': encodeURIComponent(report) },
    });
    document.title = response.ok ? 'desk-saved' : 'desk-save-failed';
  });
}
