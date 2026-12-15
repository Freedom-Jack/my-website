// The page and its one-shot worker must make the same hardware decision.
// Keep this leaf free of the worker constructor so the worker cannot import its own entry.
export type Painter = 'plates' | 'wash' | null;

/**
 * A software rasteriser, by its renderer's name (the browser tests' isSoftware reads the same names). Headless Chrome
 * on a machine with no GPU hands WebGL a SwiftShader context without the major-performance-caveat flag, so there the
 * name is the only sign (on SwiftShader the engine holds the main thread for seconds on every route).
 */
export const softwareRenderer = (name: string): boolean =>
  /swiftshader|llvmpipe|softpipe|software|basic render|mesa offscreen|\bwarp\b/i.test(name);

/** The context's renderer: RENDERER where the browser names the GPU there (Firefox), else the debug extension's. */
function rendererOf(gl: WebGL2RenderingContext): string {
  try {
    const name = String(gl.getParameter(gl.RENDERER) ?? '');
    if (!/^(webkit webgl|mozilla)$/i.test(name.trim())) return name;
    const info = gl.getExtension('WEBGL_debug_renderer_info');
    return info ? String(gl.getParameter(info.UNMASKED_RENDERER_WEBGL) ?? '') : name;
  } catch {
    return '';
  }
}

// The two canvas interfaces have different overload lists. Keep their shared
// WebGL2 signature so their union cannot fall through to a 2D context type.
interface ProbeCanvas {
  getContext(id: 'webgl2', options: WebGLContextAttributes): WebGL2RenderingContext | null;
}

/** Undefined means that this kind of canvas could not create a context. A software answer is final. */
export function probeCanvas(canvas: ProbeCanvas): Painter | undefined {
  const gl = canvas.getContext('webgl2', { failIfMajorPerformanceCaveat: true, antialias: false, depth: false });
  if (!gl) return undefined;
  const renderer = rendererOf(gl);
  try {
    gl.getExtension('WEBGL_lose_context')?.loseContext();
  } catch {
    /* the context goes with the canvas */
  }
  if (softwareRenderer(renderer)) return null;
  // ANGLE's D3D11 path can take minutes to link the full scene and lose its context on
  // the first readback. Keep the same cut on the compositor and paint only its moving details.
  return /Direct3D\s*11|\bD3D11\b/i.test(renderer) ? 'wash' : 'plates';
}
