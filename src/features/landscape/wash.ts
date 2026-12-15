import type { PageId } from './places';
import { el } from './elements';

/** The live pass paints water, cloud, light and chimney smoke in registration
 * with the engine's own cut. All positions use its wide 1440 x 1018 frame.
 * There is no readback. The surrounding handscroll already moves this plate. */
type Scene = {
  haze: [number, number, number, number];
  shore?: [number, number, number, number];
  glint?: [number, number];
  reach?: [number, number, number, number];
  bow?: [number, number];
  hearth?: [number, number];
  fall?: [number, number];
};

const scenes: Record<PageId, Scene> = {
  home: { haze: [1010, 493, 315, 44], fall: [1357, 566] },
  about: {
    haze: [1120, 525, 430, 33],
    shore: [891, 646, 1302, 701],
    reach: [560, 645, 788, 697],
    glint: [995, 661],
    bow: [986, 656],
    hearth: [948, 596],
  },
  work: {
    haze: [882, 560, 495, 24],
    shore: [948, 642, 1114, 701],
    reach: [730, 641, 865, 700],
    glint: [1029, 665],
    hearth: [659, 592],
  },
  case: {
    haze: [700, 553, 452, 23],
    shore: [684, 641, 863, 710],
    reach: [439, 645, 592, 709],
    glint: [801, 661],
    hearth: [455, 579],
  },
  writing: { haze: [905, 532, 372, 32], shore: [858, 639, 1122, 752], reach: [521, 643, 750, 746], glint: [1062, 657] },
  article: { haze: [838, 518, 392, 33], shore: [770, 641, 1073, 752], reach: [386, 650, 645, 748], glint: [1008, 660] },
  resume: { haze: [915, 567, 444, 29], hearth: [986, 551] },
  contact: {
    haze: [474, 546, 287, 28],
    shore: [563, 650, 919, 750],
    reach: [887, 684, 1213, 750],
    glint: [1065, 696],
    bow: [942, 698],
  },
  'not-found': { haze: [984, 532, 265, 30] },
};

const VERTEX = `#version 300 es
out vec2 xy;
void main() {
  vec2 uv=vec2((gl_VertexID<<1)&2, gl_VertexID&2);
  xy=vec2(1440.*uv.x, 768.-uv.y*448.);
  gl_Position=vec4(2.*uv-1.,0.,1.);
}`;

const INK = `#version 300 es
precision highp float;
in vec2 xy;
out vec4 outInk;
uniform float t, strength;
uniform sampler2D grain;
uniform vec4 haze, shore, reach, gust;
uniform vec2 bow;
uniform vec2 glint, hearth, fall;
uniform vec3 ring[3];
const vec3 ice=vec3(.961,.993,1.);
const vec3 indigo=vec3(.12,.31,.43);
vec2 noise2(vec2 q) { return textureLod(grain,q/128.,0.).rg; }
float bell(vec2 q) { return exp(-dot(q,q)); }
void wash(inout vec4 ink, vec3 dye, float k) {
  ink=mix(ink,vec4(dye,1.),clamp(k,0.,1.));
}
void mist(inout vec4 ink){
  // More of the motion sits against the dark shoulder, above the mist
  // already in the cut. Only the vapour moves. Solid edges remain fixed.
  vec2 p=(xy-haze.xy)/haze.zw;
  if(abs(p.y)>2.95||abs(p.x)>2.2)return;
  float wind=25.*t+12.*sin(.56*t);
  float lift=bell((xy-gust.xy)/vec2(134.,99.))*gust.w;
  vec2 q=vec2((xy.x-wind)/114.,xy.y/31.)+vec2(-.42,.48)*lift;
  vec2 a=noise2(q);
  vec2 b=noise2(q*vec2(2.83,2.31)+vec2(a.y,a.x*.57));
  float fine=noise2(q*vec2(7.4,6.3)+b+vec2(.07*t,.23*t)).x;
  float density=smoothstep(.33,.72,.5*a.x+.33*b.x+.17*fine);
  float y=p.y+.83*lift+.41*(a.y-.5)+.21*(b.y-.5)+.18*sin(q.x*2.27+.2*t);
  float mass=bell(vec2(p.x*.97,y));
  float wisp=bell(vec2(p.x*1.05,2.7*y+1.2*(b.y-.5)));
  float hem=bell(vec2(p.x*1.08,(y-.65)*2.25));
  wash(ink,vec3(.32,.52,.65),.105*hem*density);
  wash(ink,ice,(.13+.22*density)*wisp+.23*mass*density);
}
void chimney(inout vec4 ink){
  vec2 dp=xy-hearth;
  float y=-dp.y/54.;
  if(y<=0.||y>1.||abs(dp.x)>42.)return;
  vec2 a=noise2(vec2(y*2.9-t*.48,1.7+t*.07));
  float x=dp.x-(5.+4.*sin(t*.4))*y*y-(a.x-.47)*y*27.;
  float w=1.1+7.*y;
  float breaks=noise2(vec2((dp.x-t*2.)*.084, y*4.4-t*.55)).x;
  float density=exp(-x*x/(w*w))*smoothstep(.08,.58,breaks);
  density*=smoothstep(.0,.11,y)*(1.-smoothstep(.25,.96,y));
  wash(ink,vec3(.28,.46,.54),.19*density);
  wash(ink,ice,.47*density*a.y);
}
void falls(inout vec4 ink) {
  vec2 d=xy-fall;
  if(abs(d.x)>75.||d.y<0.||d.y>116.)return;
  float h=d.y/80.;
  // Follow the two rock steps in sets/home.ts, measured on the wide cut.
  // The upper and lower strands part just above the first turn.
  float turn=2.9*smoothstep(.34,.50,h)-2.35*smoothstep(.75,.88,h);
  float x=d.x+.22-turn;
  float g=sqrt(h+.065);
  float water=textureLod(grain,vec2(.031*floor(x*1.3),.11*g-t*.022),0.).r;
  float spark=textureLod(grain,vec2(.125+x*.009,.168*g-t*.038),0.).g;
  float edge=smoothstep(.0,.12,h)*(1.-smoothstep(.74,1.,h));
  float split=1.-.72*smoothstep(.28,.38,h)*(1.-smoothstep(.42,.54,h));
  float k=edge*split*exp(-x*x/(1.75+1.55*h));
  wash(ink,indigo,.46*(1.-smoothstep(.16,.52,water))*k);
  wash(ink,vec3(1.),.81*smoothstep(.32,.74,water+.16*spark)*k);
  wash(ink,ice,.17*edge*exp(-x*x/53.)*water);
  vec2 spray=vec2(d.x/23.,(d.y-77.+3.5*sin(.9*t))/12.);
  float wisp=noise2(spray*1.52+vec2(t*.2,t*.56)).r;
  wash(ink,ice,.48*bell(spray)*smoothstep(.11,.87,wisp));
}
void ripple(inout vec4 ink, vec3 drop, float depth) {
  float age=drop.z;
  if (age<=0.||age>4.25)return;
  vec2 p=(xy-drop.xy)*vec2(1.,4.4);
  float rr=101.*(1.-exp(-age*.69));
  float r=length(p)-rr;
  if(r>9.||r< -25.)return;
  vec2 dir=p/max(1.,length(p));
  float width=max(1.1,3.85*abs(dir.y));
  vec2 tooth=noise2(xy*vec2(.084,.143)+vec2(t*.08,0.));
  // Break the tips of each stroke. The receding wave catches a different
  // part of the light from the leading crest.
  float arc=smoothstep(.09,.57,abs(dir.y+.4*dir.x));
  float tail=1.-smoothstep(.48,4.25,age);
  float wet=(.09+.91*smoothstep(.17,.59,tooth.x))*smoothstep(.0,.11,age)*tail*depth;
  r+=2.4*(tooth.y-.5)+.94*(tooth.x-.5);
  float rim=exp(-r*r/(width*width));
  float under=r+width*1.48;
  float low=exp(-under*under/(width*width));
  float ret=r+9.+2.*age;
  float echo=exp(-ret*ret/(width*width))*smoothstep(.08,.65,abs(dir.y-.65*dir.x));
  wash(ink,indigo,.43*wet*(rim*arc+.58*echo));
  wash(ink,ice,.94*low*wet*arc);
}
float depthAt(vec4 bank){
  vec2 bound=min(xy-bank.xy,bank.zw-xy);
  return smoothstep(0.,24.,bound.x)*smoothstep(0.,10.,bound.y);
}
void river(inout vec4 ink){
  if(xy.y<min(shore.y,reach.y)||xy.y>max(shore.w,reach.w))return;
  float edge=max(depthAt(shore),depthAt(reach));
  if(edge<=0.)return;
  vec2 p=xy-glint;
  vec2 q=vec2(p.x*(.046+.01*sin(p.y+0.31*t)),p.y*.56+.4*t);
  float b=noise2(q+vec2(t*.12,.18*sin(q.x))).x;
  float a=noise2(q*1.65-vec2(t*.05,.88*t)).y;
  float glim=bell(p/vec2(54.+max(p.y*.61,0.),41.));
  wash(ink,ice,smoothstep(.58,.82,.72*b+.28*a)*edge*glim*.91);
  wash(ink,indigo,(1.-smoothstep(.09,.31,.4*b+.6*a))*edge*glim*.16);
  // A moored boat rocks. Open water only answers the hand.
  if(bow.x>0.)ripple(ink,vec3(bow,mod(t+1.1+.38*sin(t*.52),9.7)),edge*.48);
  for(int i=0;i<3;i++) ripple(ink,ring[i],edge);
}
void main(){
  vec4 ink=vec4(0.);
  mist(ink);
  if(hearth.x>0.)chimney(ink);
  if(fall.x>0.)falls(ink);
  if(shore.z>.0)river(ink);
  float edge=smoothstep(0.,82.,min(xy.x,1440.-xy.x))*smoothstep(0.,39.,min(xy.y-320.,768.-xy.y));
  outInk=ink*edge*strength;
}`;

/** One transparent pass. The original cut remains an ordinary image under it,
 * so loss of the GL context never uncovers a black rectangle. */
function brush(canvas: HTMLCanvasElement) {
  const gl = canvas.getContext('webgl2', {
    alpha: true,
    premultipliedAlpha: true,
    antialias: false,
    depth: false,
    stencil: false,
    failIfMajorPerformanceCaveat: true,
    powerPreference: 'low-power',
  });
  if (!gl) return;
  const linked = gl.getExtension('KHR_parallel_shader_compile');
  const pen = gl.createProgram();
  if (!pen) return;
  const sources = [
    [gl.VERTEX_SHADER, VERTEX],
    [gl.FRAGMENT_SHADER, INK],
  ] as const;
  for (const [type, source] of sources) {
    const shader = gl.createShader(type);
    if (!shader) return;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(pen, shader);
    gl.deleteShader(shader);
  }
  gl.linkProgram(pen);
  gl.flush();

  const speck = gl.createTexture();
  if (!speck) return;
  let width = 0,
    height = 0,
    ready = false;
  const at = (name: string) => gl.getUniformLocation(pen, name);
  let time: WebGLUniformLocation | null, strength: WebGLUniformLocation | null;
  let pointer: WebGLUniformLocation | null, ripples: WebGLUniformLocation | null;

  const setup = () => {
    if (ready) return true;
    if (gl.isContextLost()) throw new Error('Context lost');
    if (linked && !gl.getProgramParameter(pen, linked.COMPLETION_STATUS_KHR)) return false;
    if (!gl.getProgramParameter(pen, gl.LINK_STATUS)) {
      const shaders = gl.getAttachedShaders(pen) || [];
      throw new Error(gl.getProgramInfoLog(pen) || shaders.map((s) => gl.getShaderInfoLog(s)).join(' '));
    }
    gl.useProgram(pen);
    gl.disable(gl.DEPTH_TEST);
    const paper = new Uint8Array(128 * 128 * 2);
    let seed = 1082;
    for (let i = 0; i < paper.length; i++) {
      seed ^= seed << 13;
      seed ^= seed >>> 17;
      seed ^= seed << 5;
      paper[i] = seed >>> 24;
    }
    gl.bindTexture(gl.TEXTURE_2D, speck);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RG8, 128, 128, 0, gl.RG, gl.UNSIGNED_BYTE, paper);
    time = at('t');
    strength = at('strength');
    pointer = at('gust');
    ripples = at('ring[0]');
    ready = true;
    return true;
  };
  const blank4 = [0, 0, 0, 0],
    blank2 = [0, 0];
  let prev: Scene | undefined;
  return {
    setup,
    size(w: number) {
      const next = Math.round(Math.min(2448, w * Math.min(2, devicePixelRatio || 1)));
      if (next < 1 || next === width) return;
      width = canvas.width = next;
      height = canvas.height = Math.round((next * 448) / 1440);
      gl.viewport(0, 0, width, height);
    },
    draw(scene: Scene, t: number, gain: number, tip: Float32Array, drops: Float32Array) {
      if (scene !== prev) {
        gl.uniform4fv(at('haze'), scene.haze);
        gl.uniform4fv(at('shore'), scene === scenes.contact && !el('contactLife') ? blank4 : scene.shore || blank4);
        gl.uniform2fv(at('glint'), scene.glint || blank2);
        gl.uniform4fv(at('reach'), scene.reach || blank4);
        gl.uniform2fv(at('bow'), scene.bow || blank2);
        gl.uniform2fv(at('hearth'), scene.hearth || blank2);
        gl.uniform2fv(at('fall'), (el('waterfall') && scene.fall) || blank2);
        prev = scene;
      }
      gl.uniform1f(time, t);
      gl.uniform1f(strength, gain);
      gl.uniform4fv(pointer, tip);
      gl.uniform3fv(ripples, drops);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
    fence() {
      const f = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      if (!f) throw new Error('No GPU fence');
      gl.flush();
      return () => {
        if (gl.isContextLost()) throw new Error('Context lost');
        const result = gl.clientWaitSync(f, 0, 0);
        if (result === gl.TIMEOUT_EXPIRED) return false;
        gl.deleteSync(f);
        if (result !== gl.ALREADY_SIGNALED && result !== gl.CONDITION_SATISFIED) throw new Error('GPU wait failed');
        return true;
      };
    },
    destroy() {
      gl.deleteTexture(speck);
      gl.useProgram(null);
      gl.deleteProgram(pen);
      gl.getExtension('WEBGL_lose_context')?.loseContext();
    },
  };
}

/** Only wake the visible part of the page. A pointer over water makes a
 * disturbance in the painting, never an interactive region or a link. */
export function mountWash(frame: HTMLElement, onFrame: () => void, lost: () => void) {
  const canvas = document.createElement('canvas');
  canvas.className = 'wash';
  const layer = brush(canvas);
  if (!layer) throw new Error('Could not start live pass');
  const pen = layer;
  const tip = new Float32Array(4),
    taps = new Float32Array(9);
  let touched = performance.now(),
    clock = 0,
    pageAt = 0,
    tap = 0,
    touchedWater = -9;
  let old = 0,
    id = 0,
    timer = 0,
    stop = false,
    active = true;
  let changes = 0,
    complete = 0,
    draws = 0,
    drawn = 0,
    issued = 0,
    waiting = 0;
  let current: HTMLElement | null = null;
  let art: Scene | undefined;
  let sync: (() => boolean) | null = null;
  let width = 0;
  let pointer: { x: number; y: number } | null = null;
  let crossing = false;
  let valid = false;
  let visible = true;
  let burst = false,
    lastX = -500,
    lastY = -500;
  const inWater = (r: Scene['shore'], x: number, y: number) =>
    r && x > r[0] + 13 && x < r[2] - 13 && y > r[1] + 6 && y < r[3] - 6;
  // Stay completely dormant after a minute of quiet or below the opening.
  const SCREEN_MS = 55000;
  const ready = () => active && !document.hidden && visible && art && !crossing && !stop;
  function cancel() {
    cancelAnimationFrame(id);
    clearTimeout(timer);
    timer = id = 0;
    old = 0;
  }
  function next() {
    if (!id && !timer && ready()) id = requestAnimationFrame(tick);
  }
  function wake() {
    touched = performance.now();
    next();
  }
  function follow() {
    const plate = frame.querySelector<HTMLElement>('.band__still:not(.is-waiting)');
    // The new still and its water are visible during a direct dissolve.
    const flight = !!frame.querySelector('.band__transit.is-flying:not(.is-direct)');
    if (plate === current && crossing === flight) return;
    crossing = flight;
    current = plate;
    pointer = null;
    tip.fill(0);
    taps.fill(-5);
    touchedWater = -9;
    lastX = lastY = -500;
    burst = false;
    pageAt = clock;
    art = plate ? scenes[plate.dataset.page as PageId] : undefined;
    canvas.hidden = true;
    valid = false;
    if (!plate || !art) {
      cancel();
      return;
    }
    if (crossing) cancel();
    if (canvas.parentElement !== plate) plate.append(canvas);
    changes++;
    wake();
  }
  function fail() {
    if (stop) return;
    end();
    lost();
  }
  function tick(time: number) {
    id = 0;
    if (!ready() || !art || !current) return;
    try {
      if (!pen.setup()) {
        if (++waiting > 180) return fail();
        next();
        return;
      }
      if (sync) {
        if (!sync()) {
          if (++waiting > 120) return fail();
          next();
          return;
        }
        sync = null;
        complete++;
        if (drawn !== issued) {
          drawn = issued;
          if (drawn === changes) onFrame();
        }
      }
      waiting = 0;
      const dt = old ? Math.min(0.099, Math.max(0, (time - old) * 0.001)) : 0;
      old = time;
      clock += dt;
      if (!width) width = canvas.parentElement?.querySelector('picture')?.clientWidth || 0;
      if (!width) {
        old = 0;
        canvas.hidden = false;
        return;
      }
      pen.size(width);
      for (let i = 2; i < taps.length; i += 3) if (taps[i]! >= 0) taps[i]! += dt;
      // A touch of wind catches the cloud, then carries on after the hand leaves.
      // gust.z is the driving impulse, gust.w the slower response of the vapour.
      tip[2] = tip[2]! * Math.exp(-2.3 * dt);
      tip[0] = tip[0]! + dt * 39;
      const shore = art.shore;
      if (pointer) {
        const box = canvas.getBoundingClientRect();
        if (box.width > 0 && box.height > 0) {
          const x = ((pointer.x - box.left) * 1440) / box.width;
          const y = ((pointer.y - box.top) * 448) / box.height + 320;
          const [cx, cy, sx] = art.haze;
          if (Math.abs(x - cx) < sx * 1.28 && Math.abs(y - cy) < 112) {
            const d = x - tip[0]!;
            if (Math.abs(d) > 240) tip[3] = 0;
            const ease = tip[3]! < 0.02 ? 1 : 1 - Math.exp(-16 * dt);
            tip[0] = tip[0]! + d * ease;
            tip[1] = tip[1]! + (y - tip[1]!) * ease;
            tip[2] = 1;
          }
          const spacing = (x - lastX) ** 2 + (y - lastY) ** 2;
          const since = clock - touchedWater;
          if (
            (inWater(shore, x, y) || inWater(art.reach, x, y)) &&
            (burst ? since > 0.18 : since > 0.35 && (spacing > 44 ** 2 || since > 2.1))
          ) {
            lastX = x;
            lastY = y;
            touchedWater = clock;
            taps[tap] = x;
            taps[tap + 1] = y;
            taps[tap + 2] = 0.02;
            tap = (tap + 3) % taps.length;
          }
        }
        burst = false;
        pointer = null;
      }
      tip[3] = tip[3]! + (tip[2]! - tip[3]!) * (1 - Math.exp(-13 * dt));
      const gain = Math.min(1, 0.1 + (clock - pageAt) * 1.32);
      pen.draw(art, clock, gain, tip, taps);
      draws++;
      issued = changes;
      sync = pen.fence();
      if (!valid) {
        valid = true;
        canvas.hidden = false;
      }
      if (time - touched < SCREEN_MS) {
        timer = window.setTimeout(
          () => {
            timer = 0;
            next();
          },
          tip[2]! > 0.05 || clock - touchedWater < 3.7 ? 22 : 37,
        );
      } else old = 0;
    } catch (error) {
      console.warn('Live pass unavailable', error);
      fail();
    }
  }
  function onPointer(e: PointerEvent) {
    if (
      !active ||
      e.pointerType === 'touch' ||
      scrollY > 2 ||
      e.clientY < 55 ||
      e.clientY > innerHeight * 0.71 ||
      (e.target instanceof Element && e.target.closest('a,button'))
    )
      return;
    pointer = { x: e.clientX, y: e.clientY };
    burst = e.type === 'pointerdown';
    wake();
  }
  function onScroll() {
    const shown = scrollY < Math.min(320, innerHeight * 0.36);
    if (shown && !visible) {
      visible = true;
      wake();
    }
    if (!shown && visible) {
      visible = false;
      cancel();
    }
  }
  function onVis() {
    if (document.hidden) cancel();
    else wake();
  }
  const ob = new ResizeObserver((list) => {
    for (const e of list)
      if (e.contentRect.width) {
        if (e.contentRect.width === width) continue;
        width = e.contentRect.width;
        wake();
      }
  });
  ob.observe(canvas);
  const changed = new MutationObserver(follow);
  changed.observe(frame, { childList: true, attributes: true, attributeFilter: ['class', 'data-page'], subtree: true });
  canvas.addEventListener('webglcontextlost', fail);
  document.addEventListener('visibilitychange', onVis);
  window.addEventListener('pointermove', onPointer, { passive: true });
  window.addEventListener('pointerdown', onPointer, { passive: true });
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();
  follow();
  function end() {
    if (stop) return;
    stop = true;
    active = false;
    cancel();
    ob.disconnect();
    changed.disconnect();
    document.removeEventListener('visibilitychange', onVis);
    window.removeEventListener('scroll', onScroll);
    window.removeEventListener('pointermove', onPointer);
    window.removeEventListener('pointerdown', onPointer);
    canvas.removeEventListener('webglcontextlost', fail);
    canvas.remove();
    pen.destroy();
  }
  return {
    destroy: end,
    setPaused(paused: boolean) {
      if (stop || active === !paused) return;
      active = !paused;
      changes++;
      width = 0;
      waiting = 0;
      if (paused) {
        cancel();
        canvas.hidden = true;
        valid = false;
      } else wake();
    },
    stats() {
      return {
        mode: 'webgl' as const,
        frames: draws,
        complete,
        drawn,
        page: current?.dataset.page,
        changes,
        active,
        visible,
        elapsed: clock,
        pending: !!id || !!timer,
      };
    },
  };
}
