import {
  CanvasTexture,
  InstancedBufferAttribute,
  InstancedBufferGeometry,
  LinearFilter,
  Mesh,
  NoColorSpace,
  OrthographicCamera,
  PlaneGeometry,
  Scene,
  ShaderMaterial,
  Texture,
  TextureLoader,
  Vector2,
  WebGLRenderer,
} from "three";
import { QUALITY, watchPace } from "./pace";

/** The languages the owner lives in, plus code. Whole letters only, no combining marks. */
const GLYPHS = [
  ..."অআইউএকখগঘচছজঞটডতদনপবমযরলশসহ", // Bengali
  ..."ابپتٹجچحخدڈرڑزژسشعغفقکگلمنوہیے", // Urdu
  ..."अआइउएकखगघचछजझटठडतदनपबमयरलशसह", // Hindi
  ..."ÄÖÜäöüß", // German
  ..."ABDEFGHKMNQRSWXYZ", // English
  ..."0123456789{}[]<>/=+*#;",
];
const COLUMNS = 16;
const ROWS = Math.ceil(GLYPHS.length / COLUMNS);
const CELL = 64;

/** Shared by both shaders: where glyph `n` sits in the atlas, given a position inside the glyph. */
const glyphAt = /* glsl */ `
const float GLYPHS = ${GLYPHS.length}.0;
vec2 glyphAt(float n, vec2 inside) {
  return (vec2(mod(n, ${COLUMNS}.0), ${ROWS - 1}.0 - floor(n / ${COLUMNS}.0)) + inside) / vec2(${COLUMNS}.0, ${ROWS}.0);
}`;
const LENS = 96;

const noise = (n: number) => {
  const x = Math.sin(n * 127.1) * 43758.5453;
  return x - Math.floor(x);
};

function glyphAtlas(fontFamily: string) {
  const canvas = document.createElement("canvas");
  canvas.width = COLUMNS * CELL;
  canvas.height = ROWS * CELL;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "#fff";
  ctx.font = `44px ${fontFamily}`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  GLYPHS.forEach((glyph, i) => ctx.fillText(glyph, (i % COLUMNS) * CELL + CELL / 2, Math.floor(i / COLUMNS) * CELL + 34));
  return new CanvasTexture(canvas);
}

const rainVertex = /* glsl */ `${glyphAt}
attribute vec4 cell;   // x, row, size, random
attribute vec3 column; // speed, offset, strength
uniform float time, height;
varying vec2 vGlyph;
varying float vGlow, vHead;
void main() {
  float y = cell.y * cell.z * 1.25;
  float p = fract(y / (height * 1.3) + time * column.x + column.y);
  vGlow = pow(1.0 - p, 5.0) * column.z;
  vHead = step(p, 0.018);
  float n = floor(mod(cell.w * GLYPHS + floor(time * (0.4 + cell.w) + cell.w * 9.0) * 37.0, GLYPHS));
  vGlyph = glyphAt(n, uv);
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position.xy * cell.z + vec2(cell.x, y), 0.0, 1.0);
}`;

const rainFragment = /* glsl */ `
uniform sampler2D atlas;
varying vec2 vGlyph;
varying float vGlow, vHead;
void main() {
  gl_FragColor = vec4(mix(vec3(0.3, 1.0, 0.53), vec3(0.93, 0.98, 0.92), vHead), texture2D(atlas, vGlyph).a * vGlow);
}`;

const figureVertex = /* glsl */ `
varying vec2 vUv;
void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;

/** Parallax from the depth map, a little wind in the coat, and a lens that shows the figure as code. */
const figureFragment = /* glsl */ `${glyphAt}
uniform sampler2D map, depth, atlas;
uniform vec2 pointer, size, lens;
uniform float time, radius;
varying vec2 vUv;

vec2 shift(vec2 uv) {
  float d = texture2D(depth, uv).r;
  uv += pointer * vec2(-0.02, 0.009) * (d - 0.35);
  float coat = smoothstep(0.16, 0.3, uv.y) * smoothstep(0.56, 0.38, uv.y);
  uv.x += sin(time * 1.5 + uv.y * 13.0) * 0.005 * coat * (1.0 - d);
  uv.y += sin(time * 1.3) * 0.0014 * smoothstep(0.55, 0.95, uv.y);
  return uv;
}

void main() {
  vec4 color = texture2D(map, shift(vUv));
  vec2 px = vUv * size;
  float distance = length(px - lens);
  if (distance < radius) {
    vec2 cell = vec2(7.0, 9.0);
    vec2 id = floor(px / cell);
    vec4 source = texture2D(map, shift((id + 0.5) * cell / size));
    float light = smoothstep(0.06, 0.55, dot(source.rgb, vec3(0.4, 0.5, 0.1)));
    float random = fract(sin(dot(id, vec2(12.98, 78.23))) * 43758.54);
    float n = floor(mod(random * GLYPHS + floor(time * 2.0 + random * 8.0) * 37.0, GLYPHS));
    float glyph = textureLod(atlas, glyphAt(n, fract(px / cell)), 1.5).a;
    vec3 code = mix(vec3(0.02, 0.05, 0.03), mix(vec3(0.05, 0.36, 0.16), vec3(0.75, 1.0, 0.82), light), glyph);
    float edge = smoothstep(radius, radius - 2.0, distance);
    color = mix(color, vec4(code, source.a), edge);
  }
  gl_FragColor = color;
}`;

type Options = { hero: HTMLElement; image: HTMLImageElement; depthUrl: string; fontFamily: string; signal: AbortSignal };

/** Draws the hero into its own canvas. Resolves once the first frame is on screen; stops when `signal` aborts. */
export async function startHeroScene({ hero, image, depthUrl, fontFamily, signal }: Options) {
  await image.decode();
  // three.js sizes textures by img.width, which for an element on the page is its layout size. A detached copy
  // (already in the browser cache) reports the file's real size.
  const art = new Image();
  art.src = image.currentSrc;
  await art.decode();
  const depth = await new TextureLoader().loadAsync(depthUrl);
  if (signal.aborted) return depth.dispose();

  const renderer = new WebGLRenderer({ alpha: true, antialias: false, powerPreference: "low-power" });
  let quality: (typeof QUALITY)[number] = QUALITY[0];
  const canvas = renderer.domElement;
  canvas.setAttribute("aria-hidden", "true");
  canvas.style.cssText = "position:absolute;inset:0;width:100%;height:100%;pointer-events:none";
  hero.prepend(canvas);

  const scene = new Scene();
  const camera = new OrthographicCamera(0, 1, 1, 0, -1, 1);
  const atlas = glyphAtlas(fontFamily);
  const map = new Texture(art);
  map.colorSpace = NoColorSpace;
  map.minFilter = LinearFilter;
  map.generateMipmaps = false;
  map.needsUpdate = true;

  const rainMaterial = new ShaderMaterial({
    vertexShader: rainVertex,
    fragmentShader: rainFragment,
    transparent: true,
    depthTest: false,
    uniforms: { atlas: { value: atlas }, time: { value: 0 }, height: { value: 1 } },
  });
  const plane = new PlaneGeometry(1, 1);
  let rain = new Mesh(new InstancedBufferGeometry(), rainMaterial);

  const figureMaterial = new ShaderMaterial({
    vertexShader: figureVertex,
    fragmentShader: figureFragment,
    transparent: true,
    depthTest: false,
    uniforms: {
      map: { value: map },
      depth: { value: depth },
      atlas: { value: atlas },
      pointer: { value: new Vector2() },
      size: { value: new Vector2(1, 1) },
      lens: { value: new Vector2() },
      radius: { value: 0 },
      time: { value: 0 },
    },
  });
  const figure = new Mesh(plane, figureMaterial);
  figure.renderOrder = 1;
  scene.add(rain, figure);

  function buildRain(width: number, height: number) {
    const wide = width >= 768;
    const columns = Math.round((width / (wide ? 58 : 44)) * quality.density);
    const cells: number[] = [];
    const props: number[] = [];
    for (let c = 0; c < columns; c++) {
      const near = noise(c + 1);
      const size = 11 + near * 9;
      const x = ((c + 0.2 + noise(c + 50) * 0.6) / columns) * width;
      // Quiet behind the headline, fuller behind the character
      const side = wide ? Math.min(1, Math.max(0.12, (x / width - 0.4) * 2.6)) : 0.45;
      const strength = (0.14 + near * 0.34) * side;
      const rows = Math.ceil(height / (size * 1.25)) + 1;
      for (let r = 0; r < rows; r++) {
        cells.push(x, r, size, noise(c * 97 + r));
        props.push(0.018 + near * 0.03, noise(c + 200), strength);
      }
    }
    // Its own quad: disposing a geometry deletes its buffers, so sharing the figure's would erase the figure
    const quad = new PlaneGeometry(1, 1);
    const geometry = new InstancedBufferGeometry();
    geometry.index = quad.index;
    geometry.setAttribute("position", quad.attributes.position);
    geometry.setAttribute("uv", quad.attributes.uv);
    geometry.setAttribute("cell", new InstancedBufferAttribute(new Float32Array(cells), 4));
    geometry.setAttribute("column", new InstancedBufferAttribute(new Float32Array(props), 3));
    geometry.instanceCount = cells.length / 4;
    const next = new Mesh(geometry, rainMaterial);
    next.frustumCulled = false;
    scene.remove(rain);
    rain.geometry.dispose();
    rain = next;
    scene.add(rain);
  }

  const u = figureMaterial.uniforms;
  function resize() {
    const box = hero.getBoundingClientRect();
    const art = image.getBoundingClientRect();
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, quality.ratio));
    renderer.setSize(box.width, box.height, false);
    camera.right = box.width;
    camera.top = box.height;
    camera.updateProjectionMatrix();
    figure.scale.set(art.width, art.height, 1);
    figure.position.set(art.left - box.left + art.width / 2, box.bottom - art.top - art.height / 2, 0);
    u.size.value.set(art.width, art.height);
    rainMaterial.uniforms.height.value = box.height;
    buildRain(box.width, box.height);
  }

  const target = { x: 0, y: 0, radius: 0 };
  function onMove(event: PointerEvent) {
    const box = hero.getBoundingClientRect();
    const art = image.getBoundingClientRect();
    target.x = ((event.clientX - box.left) / box.width) * 2 - 1;
    target.y = 1 - ((event.clientY - box.top) / box.height) * 2;
    const inside = event.clientX > art.left && event.clientX < art.right && event.clientY > art.top && event.clientY < art.bottom;
    target.radius = inside ? LENS : 0;
    if (inside) u.lens.value.set(event.clientX - art.left, art.bottom - event.clientY);
  }
  const onLeave = () => (target.radius = 0);

  let visible = true;
  let frame = 0;
  // One sweep of code over the whole figure when it first appears
  const sweep = () => {
    u.lens.value.set(image.clientWidth / 2, image.clientHeight);
    u.radius.value = image.clientHeight * 1.1;
  };
  sweep();
  // Behind the splash screen nobody saw it, so play it again
  document.addEventListener("splash-done", sweep, { signal });

  const pace = watchPace((step) => {
    quality = step;
    resize();
  });

  function draw(now: number) {
    frame = 0;
    pace(now);
    const time = now / 1000;
    u.time.value = rainMaterial.uniforms.time.value = time;
    u.pointer.value.x += (target.x - u.pointer.value.x) * 0.06;
    u.pointer.value.y += (target.y - u.pointer.value.y) * 0.06;
    u.radius.value += (target.radius - u.radius.value) * (u.radius.value > LENS * 1.1 ? 0.045 : 0.16);
    renderer.render(scene, camera);
    schedule();
  }
  function schedule() {
    if (!frame && visible && !document.hidden && !signal.aborted) frame = requestAnimationFrame(draw);
  }

  const sizes = new ResizeObserver(resize);
  const views = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    schedule();
  });
  resize();
  sizes.observe(hero);
  views.observe(hero);
  hero.addEventListener("pointermove", onMove, { signal });
  hero.addEventListener("pointerdown", onMove, { signal });
  hero.addEventListener("pointerleave", onLeave, { signal });
  document.addEventListener("visibilitychange", schedule, { signal });

  signal.addEventListener("abort", () => {
    cancelAnimationFrame(frame);
    sizes.disconnect();
    views.disconnect();
    for (const item of [rain.geometry, plane, rainMaterial, figureMaterial, atlas, map, depth]) item.dispose();
    renderer.dispose();
    canvas.remove();
  });

  draw(performance.now());
}
