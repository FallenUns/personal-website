// The desk's interactive objects as data. The still picture's hotspots and the
// 3D scene both read this table, so they cannot disagree.
//
// Units are metres. The desk top's centre is the origin on x and z; the floor is y = 0.
// `box` is the object's bounding box (centre and size), used to place its hotspot.
// `hotspot` is that box as seen by the fixed camera, in percent of the 16:9 frame.
// Run capture mode (see README) to print fresh hotspot values after moving anything.

export type DeskTarget = { href: string } | { action: 'theme' | 'chat' };

export type DeskObject = {
  id: 'monitor' | 'macbook' | 'camera' | 'ipad' | 'lamp' | 'duck';
  label: string;
  target: DeskTarget;
  box: { center: [number, number, number]; size: [number, number, number] };
  hotspot: { x: number; y: number; w: number; h: number };
};

export const DESK_TOP = 0.75; // height of the desk surface

export const CAMERA = {
  position: [1.85, 2.1, 3.6] as [number, number, number],
  target: [0.06, 0.8, 0.12] as [number, number, number],
  fov: 30,
};

export const deskObjects: DeskObject[] = [
  {
    id: 'monitor',
    label: 'Projects',
    target: { href: '/projects' },
    box: { center: [0.05, 1.07, -0.27], size: [0.74, 0.44, 0.04] },
    hotspot: { x: 46, y: 23.6, w: 16.8, h: 22.1 },
  },
  {
    id: 'macbook',
    label: 'Experience',
    target: { href: '/experience' },
    box: { center: [-0.5, 0.97, -0.2], size: [0.34, 0.3, 0.3] },
    hotspot: { x: 36.6, y: 28.7, w: 10.4, h: 16.1 },
  },
  {
    id: 'camera',
    label: 'Reffy',
    target: { href: '/projects/reffy' },
    box: { center: [0.56, 0.8, 0.22], size: [0.15, 0.1, 0.14] },
    hotspot: { x: 58.3, y: 51.1, w: 5.4, h: 7.8 },
  },
  {
    id: 'ipad',
    label: 'Mobile apps',
    target: { href: '/projects#mobile' },
    box: { center: [0.06, 0.87, -0.07], size: [0.2, 0.25, 0.08] },
    hotspot: { x: 49.5, y: 38.5, w: 5.3, h: 12.5 },
  },
  {
    id: 'lamp',
    label: 'Day / night',
    target: { action: 'theme' },
    box: { center: [0.92, 1.62, -0.5], size: [0.34, 0.3, 0.34] },
    hotspot: { x: 71.5, y: 3.5, w: 11.7, h: 16.7 },
  },
  {
    id: 'duck',
    label: 'Ask the assistant',
    target: { action: 'chat' },
    box: { center: [0.37, 1.325, -0.27], size: [0.08, 0.08, 0.08] },
    hotspot: { x: 60.1, y: 22.5, w: 2.7, h: 4.5 },
  },
];
