import { Engine } from '@babylonjs/core/Engines/engine.js';
import { Scene } from '@babylonjs/core/scene.js';
import { FreeCamera } from '@babylonjs/core/Cameras/freeCamera.js';
import { Vector3 } from '@babylonjs/core/Maths/math.vector.js';
import { Color3, Color4 } from '@babylonjs/core/Maths/math.color.js';
import { DirectionalLight } from '@babylonjs/core/Lights/directionalLight.js';
import { ShadowGenerator } from '@babylonjs/core/Lights/Shadows/shadowGenerator.js';
import '@babylonjs/core/Lights/Shadows/shadowGeneratorSceneComponent.js';
import { PBRMaterial } from '@babylonjs/core/Materials/PBR/pbrMaterial.js';
import { HDRCubeTexture } from '@babylonjs/core/Materials/Textures/hdrCubeTexture.js';
import { DefaultRenderingPipeline } from '@babylonjs/core/PostProcesses/RenderPipeline/Pipelines/defaultRenderingPipeline.js';
import { ImageProcessingConfiguration } from '@babylonjs/core/Materials/imageProcessingConfiguration.js';
import { DynamicTexture } from '@babylonjs/core/Materials/Textures/dynamicTexture.js';
import '@babylonjs/core/Engines/Extensions/engine.dynamicTexture.js';
import '@babylonjs/core/Meshes/thinInstanceMesh.js';
import { rgb } from './kit.js';

export const PALETTES = [
  { name: 'dusk',   sky: ['#1b2a6b', '#5a56a8', '#f0a3a6', '#ffd0a8'], fog: '#e0a3b4', sun: '#ffd9b0', sunI: 2.9, env: 0.52, stars: 0.35, aurora: null },
  { name: 'night',  sky: ['#0b1440', '#1d2f7a', '#4a62b8', '#8a9be0'], fog: '#6f86cf', sun: '#cfdcff', sunI: 2.5, env: 0.5, stars: 1, aurora: null },
  { name: 'aurora', sky: ['#081a3c', '#12406b', '#2f8a96', '#9fe3cf'], fog: '#6fbfba', sun: '#dff5ff', sunI: 2.5, env: 0.52, stars: 0.9, aurora: ['#5dffb0', '#58b8ff', '#c77dff'] },
  { name: 'mall',   sky: ['#2a2350', '#5c4a8c', '#d99a7c', '#ffe0ac'], fog: '#e9c3a4', sun: '#fff0d6', sunI: 2.7, env: 0.66, stars: 0, aurora: null },
  { name: 'hell',   sky: ['#1a0410', '#52101c', '#c4331d', '#ff9a3c'], fog: '#a8321f', sun: '#ffb486', sunI: 3.1, env: 0.62, stars: 0, aurora: ['#ff5a1f', '#ff2d2d', '#ffb03a'] },
  { name: 'dawn',   sky: ['#3a5bb0', '#8f9be0', '#ffc2b0', '#ffe6b8'], fog: '#f6cfb8', sun: '#fff0d0', sunI: 3.0, env: 0.6, stars: 0, aurora: null },
];

/** A small photo-studio environment, generated in memory: cool dome, warm key softbox, snowy bounce. */
function studioHdr() {
  const w = 256, h = 128, head = new TextEncoder().encode(`#?RADIANCE\nFORMAT=32-bit_rle_rgbe\n\n-Y ${h} +X ${w}\n`);
  const out = new Uint8Array(head.length + w * h * 4);
  out.set(head);
  const box = (u, v, cu, cv, su, sv) => {
    let du = Math.abs(u - cu); du = Math.min(du, 1 - du);
    const f = (d, s) => Math.max(0, Math.min(1, (s - d) / 0.02));
    return f(du, su) * f(Math.abs(v - cv), sv);
  };
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const u = x / w, v = y / h; // v=0 is up
    const t = Math.max(0, Math.min(1, (v - 0.44) / 0.12));
    const up = 1 - v * 2;
    const c = [0.42 + up * 0.1, 0.5 + up * 0.16, 0.78 + up * 0.3].map((a, i) => a * (1 - t) + [0.62, 0.64, 0.8][i] * t);
    const k1 = box(u, v, 0.2, 0.22, 0.09, 0.09) * 9, k2 = box(u, v, 0.72, 0.3, 0.035, 0.16) * 6, k3 = box(u, v, 0.47, 0.12, 0.2, 0.035) * 3;
    c[0] += k1 + k2 * 0.6 + k3; c[1] += k1 * 0.93 + k2 * 0.85 + k3; c[2] += k1 * 0.8 + k2 + k3 * 1.05;
    const m = Math.max(...c), e = Math.ceil(Math.log2(m)), s = 255.99 / 2 ** e, o = head.length + (y * w + x) * 4;
    out[o] = c[0] * s; out[o + 1] = c[1] * s; out[o + 2] = c[2] * s; out[o + 3] = e + 128;
  }
  return URL.createObjectURL(new Blob([out]));
}

export class Stage {
  constructor(canvas, settings) {
    this.settings = settings;
    this.engine = new Engine(canvas, false, { powerPreference: 'high-performance', stencil: false, audioEngine: false, adaptToDeviceRatio: false, doNotHandleContextLost: false }, false);
    const scene = this.scene = new Scene(this.engine);
    scene.clearColor = new Color4(0.1, 0.13, 0.3, 1);
    scene.skipPointerMovePicking = true;
    scene.autoClear = false; scene.autoClearDepthAndStencil = true;
    scene.fogMode = Scene.FOGMODE_LINEAR; scene.fogStart = 42; scene.fogEnd = 98;
    scene.detachControl();

    this.camera = new FreeCamera('cam', new Vector3(0, 9, -11), scene);
    this.camera.minZ = 0.5; this.camera.maxZ = 240;

    this.env = new HDRCubeTexture(studioHdr(), scene, 128, false, true, false, true);
    scene.environmentTexture = this.env;

    this.sun = new DirectionalLight('sun', new Vector3(0.42, -1, 0.5), scene);
    this.sun.autoUpdateExtends = false; this.sun.autoCalcShadowZBounds = false;
    this.sun.position = new Vector3(-10, 24, -6);
    Object.assign(this.sun, { orthoLeft: -10, orthoRight: 10, orthoBottom: -14, orthoTop: 20, shadowMinZ: 1, shadowMaxZ: 60 });

    this.toy = this.pbr('toy', { rough: 0.46 });
    this.toy.clearCoat.isEnabled = true; this.toy.clearCoat.intensity = 0.32; this.toy.clearCoat.roughness = 0.22;
    this.matte = this.pbr('matte', { rough: 0.85 });
    this.glow = this.pbr('glow', {}); this.glow.unlit = true;
    this.add = this.pbr('add', {}); this.add.unlit = true; this.add.alpha = 0.55; this.add.alphaMode = 1; this.add.disableDepthWrite = true;

    // Alpha-blended tint for anything that must read against bright snow. Per-instance alpha does the fading.
    this.tint = this.pbr('tint', {}); this.tint.unlit = true; this.tint.transparencyMode = 2; this.tint.alphaMode = 2; this.tint.disableDepthWrite = true; this.tint.backFaceCulling = false;

    this.pipeline = null;
    this.level = -1;
    this.setQuality(settings.quality);
    this.buildSky();
    this.setPalette('dusk');
    this.frames = 0; this.acc = 0; this.slow = 0;
    addEventListener('resize', () => this.resize());
    visualViewport?.addEventListener('resize', () => this.resize());
    this.resize();
  }

  pbr(name, { rough = 0.5 }) {
    const m = new PBRMaterial(name, this.scene);
    m.albedoColor = Color3.White(); m.metallic = 0; m.roughness = rough;
    m.enableSpecularAntiAliasing = false;
    return m;
  }

  // ---- quality -----------------------------------------------------------
  /** 0 low, 1 medium, 2 high. Auto starts high and steps down only when frames run long. */
  setQuality(q) {
    this.auto = q === 'auto'; this.startMs = this.capMs = undefined;
    this.apply({ low: 0, medium: 1, high: 2, auto: 2 }[q] ?? 2);
  }

  apply(level) {
    if (level === this.level) return;
    this.level = level;
    const { scene } = this;
    const casters = this.shadow?.getShadowMap().renderList || [];
    this.shadow?.dispose(); this.shadow = null;
    if (level > 0) {
      const sg = this.shadow = new ShadowGenerator(level === 2 ? 1536 : 1024, this.sun);
      sg.usePercentageCloserFiltering = true;
      sg.filteringQuality = level === 2 ? ShadowGenerator.QUALITY_HIGH : ShadowGenerator.QUALITY_LOW;
      sg.bias = 0.004; sg.normalBias = 0.01; sg.darkness = 0.12;
      sg.getShadowMap().renderList = casters;
    }
    this.casters = casters;
    if (!this.pipeline) {
      const p = this.pipeline = new DefaultRenderingPipeline('p', true, scene, [this.camera]);
      p.imageProcessing.toneMappingEnabled = true;
      p.imageProcessing.toneMappingType = ImageProcessingConfiguration.TONEMAPPING_KHR_PBR_NEUTRAL;
      p.imageProcessing.exposure = 1.0; p.imageProcessing.contrast = 1.12;
      p.imageProcessing.vignetteEnabled = true; p.imageProcessing.vignetteWeight = 1.5;
      p.imageProcessing.vignetteColor = new Color4(0.05, 0.05, 0.25, 0); p.imageProcessing.vignetteBlendMode = ImageProcessingConfiguration.VIGNETTEMODE_MULTIPLY;
    }
    const p = this.pipeline;
    p.bloomEnabled = level > 0;
    if (level > 0) { p.bloomThreshold = 1.15; p.bloomWeight = 0.38; p.bloomKernel = 48; p.bloomScale = 0.5; }
    p.samples = level === 2 ? 4 : 1;
    p.fxaaEnabled = level < 2;
    this.resize();
  }

  resize() {
    const dpr = Math.min(devicePixelRatio || 1, [1.25, 1.6, 2][this.level]);
    this.engine.setHardwareScalingLevel(1 / dpr);
    this.engine.resize();
    this.aspect = this.engine.getRenderWidth() / Math.max(1, this.engine.getRenderHeight());
    this.onResize?.();
  }

  /**
   * Watches real frame time and steps quality down if a device can't hold ~45fps.
   * If even the lowest level is no faster, the browser itself is capping frames
   * (iPhone Low Power Mode, Chrome's battery saver), so go back up to medium.
   */
  watch(ms) {
    if (!this.auto || ms > 250) return;
    this.acc += ms; this.frames++;
    if (this.acc < 2000) return;
    const avg = this.acc / this.frames;
    this.acc = 0; this.frames = 0;
    const slow = avg > (this.capMs ? this.capMs * 1.25 : 22);
    this.slow = slow ? this.slow + 1 : 0;
    if (this.slow < 2) return;
    this.slow = 0;
    if (this.level > 0) { this.startMs ??= avg; this.apply(this.level - 1); }
    else if (!this.capMs && avg > this.startMs * 0.92) { this.capMs = avg; this.apply(1); }
  }

  // ---- sky & mood --------------------------------------------------------
  buildSky() {
    this.skyTex = new DynamicTexture('sky', { width: 1024, height: 512 }, this.scene, true);
  }

  setPalette(name) {
    const p = PALETTES.find((q) => q.name === name) || PALETTES[0];
    if (p === this.palette) return;
    this.palette = p;
    const c = this.skyTex.getContext(), W = 1024, H = 512;
    const g = c.createLinearGradient(0, 0, 0, H * 0.56);
    p.sky.forEach((s, k) => g.addColorStop([0, 0.5, 0.86, 1][k], s));
    c.globalCompositeOperation = 'source-over'; c.fillStyle = g; c.fillRect(0, 0, W, H);
    if (p.aurora) {
      c.globalCompositeOperation = 'screen';
      p.aurora.forEach((col, k) => {
        for (let x = 0; x < W; x += 3) {
          const y = 120 + k * 26 + Math.sin(x * 0.0123 + k * 2) * 26 + Math.sin(x * 0.031 + k) * 12, h = 70 + Math.sin(x * 0.05 + k) * 26;
          const a = c.createLinearGradient(0, y - h, 0, y + 12);
          a.addColorStop(0, `${col}00`); a.addColorStop(0.8, `${col}3c`); a.addColorStop(1, `${col}00`);
          c.fillStyle = a; c.fillRect(x, y - h, 3, h + 12);
        }
      });
    }
    c.globalCompositeOperation = 'source-over';
    let s = 7; const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
    for (let k = 0; k < 420; k++) {
      const y = rnd() ** 1.3 * H * 0.42, a = p.stars * (1 - y / (H * 0.46)) * rnd();
      c.fillStyle = `rgba(255,255,255,${a})`; c.beginPath(); c.arc(rnd() * W, y, 0.4 + rnd() * 0.9, 0, 7); c.fill();
    }
    this.skyTex.update();
    const f = Color3.FromHexString(p.fog);
    this.scene.fogColor = f;
    const sc = rgb(p.sun);
    this.sun.diffuse = new Color3(...sc); this.sun.intensity = p.sunI;
    this.scene.environmentIntensity = p.env;
  }
}
