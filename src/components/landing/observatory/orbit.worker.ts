/**
 * Draws the landing hero's accretion ring on an OffscreenCanvas, so its frames never take
 * main-thread time (OrbitCanvas.tsx starts it; orbitRenderer.ts does the drawing).
 */

import { createOrbitRenderer, type OrbitGeometry, type OrbitOptions, type OrbitRenderer } from './orbitRenderer';

export type OrbitWorkerMessage =
  | { type: 'init'; canvas: OffscreenCanvas; options: OrbitOptions }
  | { type: 'layout'; geometry: OrbitGeometry }
  | { type: 'running'; on: boolean };

const scope = self as unknown as { onmessage: ((event: MessageEvent<OrbitWorkerMessage>) => void) | null };

let renderer: OrbitRenderer | null = null;

scope.onmessage = (event) => {
  const msg = event.data;
  if (msg.type === 'init') renderer = createOrbitRenderer(msg.canvas, msg.options);
  else if (msg.type === 'layout') renderer?.layout(msg.geometry);
  else if (msg.type === 'running') renderer?.setRunning(msg.on);
};
