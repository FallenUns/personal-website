import type { CSSProperties } from 'react';
import type { Picture as PictureData } from '../content/types';
import { deskObjects } from '../islands/desk/objects';
import { Picture } from './Picture';

export type DeskStills = { light?: PictureData; dark?: PictureData };
export type DeskScreens = { monitor?: string; laptop?: string; ipad?: string };

const ALT = "Patrick's desk drawn in 3D: a monitor, a laptop on a stand, a tablet, a camera, a floor lamp and a rubber duck";

/**
 * The desk as static HTML: a saved picture of the 3D scene per theme, with
 * six hotspots that are real links and buttons. This is what every visitor
 * gets first, and all that a device without 3D ever needs. The desk island
 * draws the live scene over it; the hotspots stay on top as the controls.
 */
export function DeskStill({ stills, screens }: { stills: DeskStills; screens: DeskScreens }) {
  const sizes = '(min-width: 64rem) 58vw, 100vw';
  return (
    <div className="desk">
      {stills.light && <Picture picture={stills.light} alt={ALT} sizes={sizes} className="desk-still only-light" />}
      {stills.dark && <Picture picture={stills.dark} alt={ALT} sizes={sizes} className="desk-still only-dark" />}
      <div data-island="desk" data-trigger="visible" data-props={JSON.stringify(screens)} />
      <ul className="hotspots" aria-label="Things on the desk">
        {deskObjects.map((o) => {
          const { x, y, w, h } = o.hotspot;
          const style: CSSProperties = { left: `${x}%`, top: `${y}%`, width: `${w}%`, height: `${h}%` };
          return (
            <li key={o.id} style={style}>
              {'href' in o.target ? (
                <a className="hotspot" data-desk={o.id} href={o.target.href}>
                  <span>{o.label}</span>
                </a>
              ) : (
                <button className="hotspot" type="button" data-desk={o.id} data-desk-action={o.target.action}>
                  <span>{o.label}</span>
                </button>
              )}
            </li>
          );
        })}
      </ul>
      <p className="desk-hint">Tap the monitor, laptop, tablet, camera, lamp or duck.</p>
    </div>
  );
}
