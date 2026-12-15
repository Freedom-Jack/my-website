import { probeCanvas } from './gpu';

// Only the disposable probe runs here. The painting stays on its existing canvas.
self.postMessage(probeCanvas(new OffscreenCanvas(1, 1)));
