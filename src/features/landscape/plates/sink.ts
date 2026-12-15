/**
 * THE PLATES, the page's side (the engine's side is engine/index.ts "THE PLATES").
 *
 * On wide screens the engine develops each depth layer of the stage once, at the hero pose, into a canvas here (a
 * plate), and this module places those canvases over the matching still. The only reading motion belongs to the
 * band and its paper (styles/band.css). A scroll runs no painting code.
 *
 *   .band__clip                    the band's own box (styles/band.css): it clips the stage to the band
 *     .band__still                 the page's still (the same stage, cut ahead): in register with the plates
 *     .plates                      no box of its own (display: contents); its two leaves fill the clip and are shown
 *                                  while html[data-plates="on"] (the engine's canvas rests)
 *       .plates__back              what lies behind the place
 *         canvas[data-plate="1"]   the far layer: the sky, the light, the far ranges (opaque, with the paper's grain)
 *       .plates__fore              the place and everything in front of it
 *         .plates__front           two plain boxes at the leaf's origin (they clip nothing)
 *           .plates__in
 *             canvas[data-plate="2"] the middle layer: the place
 *             canvas[data-plate="3"] the near layer: the near crags and their figures
 *         canvas[data-plate="4"]   the sea of mist over their feet
 *         canvas[data-plate="5"]   a sprite the engine keeps apart from the layers (none while the boughs are off)
 *
 * What may stand here (measured on a 120 Hz 3456 x 2234 display): plain layers, each moved by a transform, and plain
 * rectangular clips cost the compositor nothing while the page scrolls (0 % GPU); one CSS mask or blend mode over
 * moving layers makes it composite the whole page itself, 15 to 25 % GPU on every scroll frame. So: no mask, filter
 * or blend mode on the band or anything in it, and no opacity on a box that holds plates.
 */
import type { PlateKind, PlateSink } from '../types';

const KINDS: PlateKind[] = [1, 2, 3, 4, 5];
/** One period of the paper's grain, CSS px (the engine's: 512 grain texels of 1 CSS px, at most 2 device px each). */
const tileSize = () => 512 * Math.min(1, 2 / Math.max(1, devicePixelRatio || 1));

export interface PlateStage extends PlateSink {
  destroy(): void;
}

export function createPlateStage(root: HTMLElement): PlateStage {
  const html = document.documentElement;
  const canvases = new Map<PlateKind, HTMLCanvasElement>();
  for (const k of KINDS) {
    const c = root.querySelector<HTMLCanvasElement>(`canvas[data-plate="${k}"]`);
    if (c) canvases.set(k, c);
  }
  // the paper tile (kind 6): developed off the page, then the page's own image (the veils are cut from it)
  const tile = document.createElement('canvas');
  let tileUrl = '';
  let dead = false;

  return {
    canvas: (kind) => (kind === 6 ? tile : (canvases.get(kind) ?? null)),
    developed(kind) {
      if (kind !== 6 || dead) return;
      tile.toBlob((blob) => {
        if (!blob || dead) return;
        const old = tileUrl;
        tileUrl = URL.createObjectURL(blob);
        html.style.setProperty('--paper-tile', `url("${tileUrl}")`);
        html.style.setProperty('--paper-tile-size', `${tileSize()}px`);
        if (old) setTimeout(() => URL.revokeObjectURL(old), 2000);
      });
    },
    layout(g) {
      if (dead) return;
      for (const k of KINDS) {
        const c = canvases.get(k);
        if (!c) continue;
        const b = g.boxes[k];
        if (!b) {
          c.style.display = 'none';
          continue;
        }
        c.style.display = '';
        c.style.left = `${b[0]}px`;
        c.style.top = `${b[1]}px`;
        c.style.width = `${b[2]}px`;
        c.style.height = `${b[3]}px`;
      }
    },
    show(on) {
      if (dead) return;
      if (on) html.setAttribute('data-plates', 'on');
      else html.removeAttribute('data-plates');
    },
    destroy() {
      dead = true;
      html.removeAttribute('data-plates');
      html.style.removeProperty('--paper-tile');
      html.style.removeProperty('--paper-tile-size');
      if (tileUrl) URL.revokeObjectURL(tileUrl);
    },
  };
}
