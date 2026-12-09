import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import type { AspectId } from './content.ts';
import type { Actor, EnemyKind, FX, Sim, Tint } from './sim.ts';

const CRYSTAL_VERT = `
varying vec3 vN;
varying vec3 vW;
void main() {
  vec4 world = modelMatrix * vec4(position, 1.0);
  vW = world.xyz;
  vN = mat3(modelMatrix) * normal;
  gl_Position = projectionMatrix * viewMatrix * world;
}
`;

const CRYSTAL_FRAG = `
precision highp float;
varying vec3 vN;
varying vec3 vW;
uniform vec3 uCore;
uniform vec3 uEdge;
uniform float uHurt;
uniform float uEmpower;
uniform float uAlpha;
void main() {
  vec3 N = normalize(vN);
  vec3 V = normalize(cameraPosition - vW);
  float fres = pow(1.0 - max(dot(N, V), 0.0), 1.7);
  float wrap = dot(N, normalize(vec3(-0.35, 0.86, 0.28))) * 0.5 + 0.5;
  float top = clamp(N.y * 0.65 + 0.35, 0.0, 1.0);
  vec3 edge = uEdge * 1.55;
  vec3 col = mix(uCore, edge, fres * 0.75 + top * 0.28);
  col *= 0.42 + wrap * 0.7;
  col += edge * fres * 0.22;
  col += edge * uEmpower * 0.35;
  col = mix(col, vec3(1.0), clamp(uHurt, 0.0, 1.0));
  gl_FragColor = vec4(col, uAlpha);
}
`;

const FLOOR_VERT = `
varying vec3 vPos;
void main() {
  vec4 world = modelMatrix * vec4(position, 1.0);
  vPos = world.xyz;
  gl_Position = projectionMatrix * viewMatrix * world;
}
`;

const FLOOR_FRAG = `
precision highp float;
varying vec3 vPos;
uniform float uTime;
uniform float uRadius;
void main() {
  float r = length(vPos.xz);
  float fade = smoothstep(uRadius + 1.1, uRadius - 0.35, r);
  vec3 col = vec3(0.015, 0.012, 0.028);
  float rings = abs(fract(r * 0.22 - uTime * 0.012) - 0.5);
  float line = smoothstep(0.04, 0.0, rings);
  col += vec3(0.78, 0.6, 0.32) * line * 0.2 * fade;
  float spokes = abs(fract(atan(vPos.z, vPos.x) * 1.90986) - 0.5);
  col += vec3(0.62, 0.46, 0.22) * smoothstep(0.485, 0.5, spokes) * 0.045 * fade * smoothstep(2.4, 5.5, r);
  float hex = sin(vPos.x * 0.72) * sin(vPos.z * 0.72 + uTime * 0.08);
  col += vec3(0.25, 0.5, 0.55) * smoothstep(0.94, 1.0, hex) * 0.035 * fade;
  float rim = smoothstep(uRadius - 0.7, uRadius - 0.12, r) * smoothstep(uRadius + 0.25, uRadius - 0.02, r);
  col += vec3(0.95, 0.74, 0.4) * rim * 0.85;
  float n = fract(sin(dot(floor(vPos.xz * 14.0), vec2(127.1, 311.7))) * 43758.5);
  col += (n - 0.5) * 0.004;
  gl_FragColor = vec4(col, fade);
}
`;

const SKY_VERT = `
varying vec3 vDir;
void main() {
  vDir = position;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`;

const SKY_FRAG = `
precision highp float;
varying vec3 vDir;
uniform float uTime;
void main() {
  vec3 dir = normalize(vDir);
  float h = clamp(dir.y * 0.5 + 0.5, 0.0, 1.0);
  vec3 col = mix(vec3(0.10, 0.04, 0.06), vec3(0.028, 0.022, 0.05), smoothstep(0.0, 0.4, h));
  col = mix(col, vec3(0.01, 0.008, 0.022), smoothstep(0.48, 1.0, h));
  float stars = step(0.9972, fract(sin(dot(floor(dir * 120.0), vec3(127.1, 311.7, 74.7))) * 43758.5));
  col += stars * smoothstep(0.2, 0.6, h) * vec3(0.75, 0.8, 0.86);
  float band = sin(dir.x * 5.0 + dir.z * 3.2 + uTime * 0.12) * sin(dir.y * 3.4 + uTime * 0.07);
  col += smoothstep(0.35, 0.9, band) * vec3(0.16, 0.42, 0.48) * 0.22 * smoothstep(0.05, 0.4, dir.y);
  float band2 = sin(dir.x * 2.2 - dir.z * 4.6 - uTime * 0.08);
  col += smoothstep(0.55, 0.95, band2) * vec3(0.42, 0.24, 0.16) * 0.1 * smoothstep(0.08, 0.5, dir.y);
  gl_FragColor = vec4(col, 1.0);
}
`;

const HAZARD_VERT = `
varying vec2 vC;
void main() {
  vC = uv * 2.0 - 1.0;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`;

const HAZARD_FRAG = `
precision highp float;
varying vec2 vC;
uniform vec3 uColor;
uniform float uInner;
uniform float uArc;
uniform float uGap;
uniform float uAlpha;
uniform float uMode;
void main() {
  float d = length(vC);
  if (d > 1.0) discard;
  float ang = atan(vC.y, vC.x);
  float a = uAlpha;
  if (uMode < 0.5) {
    float rim = smoothstep(0.08, 0.0, abs(d - 0.9));
    a *= rim + 0.16 * smoothstep(1.0, 0.2, d);
  } else if (uMode < 1.5) {
    float band = smoothstep(uInner - 0.03, uInner + 0.01, d) * smoothstep(1.0, 0.9, d);
    float gap = step(uGap, abs(ang));
    a *= band * gap;
  } else {
    float wedge = step(abs(ang), uArc);
    a *= wedge * smoothstep(1.0, 0.82, d);
  }
  if (a < 0.02) discard;
  gl_FragColor = vec4(uColor * 1.6, a);
}
`;

const POINT_VERT = `
attribute float aSize;
attribute vec3 aColor;
varying vec3 vColor;
void main() {
  vColor = aColor;
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  gl_PointSize = aSize * (190.0 / max(1.0, -mv.z));
  gl_Position = projectionMatrix * mv;
}
`;

const POINT_FRAG = `
precision highp float;
varying vec3 vColor;
void main() {
  float d = length(gl_PointCoord - vec2(0.5));
  if (d > 0.5) discard;
  float a = smoothstep(0.5, 0.05, d);
  gl_FragColor = vec4(vColor, a);
}
`;

const TINTS: Record<Tint, string> = {
  gold: '#ffd7a1',
  cyan: '#9af4ff',
  ember: '#ff6a45',
  violet: '#d2c0ff',
};

const ENEMY_COLOR: Record<EnemyKind, [string, string]> = {
  mote: ['#2a0c10', '#ff5d42'],
  dart: ['#2a0a18', '#ff5d8f'],
  spire: ['#2a160c', '#ffb15e'],
  aegis: ['#241018', '#ff7d62'],
  wisp: ['#2c1014', '#ffb099'],
  warden: ['#1c0a0c', '#ff3d32'],
  boss: ['#14080e', '#ffd0aa'],
};

interface Spark {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  life: number;
  max: number;
  size: number;
  r: number;
  g: number;
  b: number;
}

interface EnemyView {
  group: THREE.Group;
  mat: THREE.ShaderMaterial;
  fill: THREE.Mesh;
  bars: THREE.Group;
  shield?: THREE.Object3D;
  eclipse?: THREE.Object3D;
}

function flatGeometry(source: THREE.BufferGeometry): THREE.BufferGeometry {
  const geo = source.index ? source.toNonIndexed() : source.clone();
  geo.computeVertexNormals();
  source.dispose();
  return geo;
}

function crystalMaterial(core: string, edge: string, alpha = 1): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    transparent: alpha < 1,
    depthWrite: alpha >= 1,
    uniforms: {
      uCore: { value: new THREE.Color(core) },
      uEdge: { value: new THREE.Color(edge) },
      uHurt: { value: 0 },
      uEmpower: { value: 0 },
      uAlpha: { value: alpha },
    },
    vertexShader: CRYSTAL_VERT,
    fragmentShader: CRYSTAL_FRAG,
  });
}

export class GameView {
  readonly canvas: HTMLCanvasElement;
  readonly renderer: THREE.WebGLRenderer;
  private readonly scene = new THREE.Scene();
  private readonly camera: THREE.PerspectiveCamera;
  private readonly composer: EffectComposer;
  private readonly bloom: UnrealBloomPass;
  private readonly floorMat: THREE.ShaderMaterial;
  private readonly skyMat: THREE.ShaderMaterial;
  private readonly player: THREE.Group;
  private readonly playerMat: THREE.ShaderMaterial;
  private readonly sword: THREE.Mesh;
  private readonly staff: THREE.Mesh;
  private readonly charge: THREE.Mesh;
  private readonly edge: THREE.Mesh;
  private readonly deco: THREE.Group;
  private readonly ghosts: THREE.Mesh[] = [];
  private readonly ghostQueue: { x: number; z: number; life: number }[] = [];
  private readonly enemies = new Map<number, EnemyView>();
  private readonly shots = new Map<number, THREE.Object3D>();
  private readonly loots = new Map<number, THREE.Object3D>();
  private readonly orbs: THREE.Object3D[] = [];
  private readonly zonePool: THREE.Mesh[] = [];
  private readonly discPool: { pivot: THREE.Group; plane: THREE.Mesh; mat: THREE.ShaderMaterial }[] = [];
  private readonly linePool: { pivot: THREE.Group; plane: THREE.Mesh; mat: THREE.MeshBasicMaterial }[] = [];
  private readonly waves: { mesh: THREE.Mesh; life: number; max: number }[] = [];
  private readonly sparks: Spark[] = [];
  private readonly pointGeo: THREE.BufferGeometry;
  private readonly pointPos: Float32Array;
  private readonly pointCol: Float32Array;
  private readonly pointSize: Float32Array;
  private readonly ray = new THREE.Raycaster();
  private readonly ndc = new THREE.Vector2();
  private readonly focus = new THREE.Vector3();
  private readonly camPos = new THREE.Vector3(0, 16, 14);
  private readonly look = new THREE.Vector3();
  private readonly color = new THREE.Color();
  private readonly screenV = new THREE.Vector3();
  private arenaShown = 13.6;
  private tier = 0;
  private stress = 0;
  private direct = false;
  private particleCap = 420;
  private reduceMotion: boolean;
  private geo: {
    ico: THREE.BufferGeometry;
    oct: THREE.BufferGeometry;
    cone: THREE.BufferGeometry;
    tetra: THREE.BufferGeometry;
    dodec: THREE.BufferGeometry;
    plane: THREE.PlaneGeometry;
    bar: THREE.PlaneGeometry;
  };

  constructor(parent: HTMLElement) {
    this.reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.canvas = document.createElement('canvas');
    this.canvas.id = 'view';
    parent.appendChild(this.canvas);
    const coarse = window.matchMedia('(pointer: coarse)').matches;
    const ratio = Math.min(window.devicePixelRatio || 1, coarse ? 1.25 : 1.6);
    this.renderer = new THREE.WebGLRenderer({
      canvas: this.canvas,
      antialias: !coarse,
      powerPreference: 'high-performance',
      alpha: false,
    });
    this.renderer.setPixelRatio(ratio);
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.setClearColor(0x07060d, 1);
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.0;
    this.camera = new THREE.PerspectiveCamera(40, window.innerWidth / window.innerHeight, 0.1, 180);
    this.camera.position.copy(this.camPos);

    this.skyMat = new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      uniforms: { uTime: { value: 0 } },
      vertexShader: SKY_VERT,
      fragmentShader: SKY_FRAG,
    });
    this.scene.add(new THREE.Mesh(new THREE.SphereGeometry(90, 32, 24), this.skyMat));

    this.floorMat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: { uTime: { value: 0 }, uRadius: { value: 13.6 } },
      vertexShader: FLOOR_VERT,
      fragmentShader: FLOOR_FRAG,
    });
    const floor = new THREE.Mesh(new THREE.CircleGeometry(40, 72), this.floorMat);
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = 0;
    this.scene.add(floor);

    this.edge = new THREE.Mesh(
      new THREE.TorusGeometry(13.6, 0.028, 8, 128),
      new THREE.MeshBasicMaterial({ color: 0xc6a36a }),
    );
    this.edge.rotation.x = Math.PI / 2;
    this.edge.position.y = 0.05;
    this.scene.add(this.edge);

    this.geo = {
      ico: flatGeometry(new THREE.IcosahedronGeometry(0.48, 1)),
      oct: flatGeometry(new THREE.OctahedronGeometry(0.22, 0)),
      cone: flatGeometry(new THREE.ConeGeometry(0.28, 0.95, 5)),
      tetra: flatGeometry(new THREE.TetrahedronGeometry(0.34, 0)),
      dodec: flatGeometry(new THREE.DodecahedronGeometry(0.72, 0)),
      plane: new THREE.PlaneGeometry(2, 2),
      bar: new THREE.PlaneGeometry(0.9, 0.07),
    };

    this.deco = new THREE.Group();
    for (let i = 0; i < 8; i++) {
      const mat = crystalMaterial(i % 2 ? '#102026' : '#24180e', i % 2 ? '#9aefff' : '#f0d7a8');
      const mesh = new THREE.Mesh(i % 2 ? this.geo.oct : this.geo.tetra, mat);
      const a = (i / 8) * Math.PI * 2;
      mesh.position.set(Math.cos(a) * 10.4, 1.2 + (i % 3) * 0.45, Math.sin(a) * 10.4);
      mesh.scale.setScalar(0.7 + (i % 3) * 0.15);
      this.deco.add(mesh);
    }
    this.scene.add(this.deco);

    this.playerMat = crystalMaterial('#24180c', '#ffe0ad');
    this.player = new THREE.Group();
    const body = new THREE.Mesh(this.geo.ico, this.playerMat);
    const core = new THREE.Mesh(this.geo.oct, crystalMaterial('#fff4d2', '#fffaf0'));
    core.scale.setScalar(0.72);
    const halo = new THREE.Mesh(
      new THREE.TorusGeometry(0.66, 0.018, 8, 40),
      new THREE.MeshBasicMaterial({ color: 0xe7c78a }),
    );
    halo.rotation.x = Math.PI / 2;
    halo.position.y = -0.28;
    const glow = new THREE.Mesh(
      new THREE.CircleGeometry(0.78, 24),
      new THREE.MeshBasicMaterial({ color: 0xe7c78a, transparent: true, opacity: 0.16, depthWrite: false, blending: THREE.AdditiveBlending }),
    );
    glow.rotation.x = -Math.PI / 2;
    glow.position.y = 0.02;
    this.sword = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.05, 0.08), crystalMaterial('#4a3518', '#ffe1a8'));
    this.sword.position.set(0.62, 0.05, 0);
    this.staff = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.9, 0.08), crystalMaterial('#1a1028', '#d8c6ff'));
    this.staff.position.set(0.42, 0.2, 0);
    this.staff.visible = false;
    this.player.add(body, core, halo, glow, this.sword, this.staff);
    this.scene.add(this.player);

    this.charge = new THREE.Mesh(
      new THREE.RingGeometry(0.72, 0.8, 48),
      new THREE.MeshBasicMaterial({ color: 0xffd7a1, transparent: true, opacity: 0.85, side: THREE.DoubleSide, depthWrite: false }),
    );
    this.charge.rotation.x = -Math.PI / 2;
    this.charge.visible = false;
    this.player.add(this.charge);

    for (let i = 0; i < 5; i++) {
      const ghost = new THREE.Mesh(this.geo.ico, crystalMaterial('#24180c', '#9af4ff', 0.35));
      ghost.visible = false;
      this.scene.add(ghost);
      this.ghosts.push(ghost);
    }

    const max = 480;
    this.pointPos = new Float32Array(max * 3);
    this.pointCol = new Float32Array(max * 3);
    this.pointSize = new Float32Array(max);
    this.pointGeo = new THREE.BufferGeometry();
    this.pointGeo.setAttribute('position', new THREE.BufferAttribute(this.pointPos, 3));
    this.pointGeo.setAttribute('aColor', new THREE.BufferAttribute(this.pointCol, 3));
    this.pointGeo.setAttribute('aSize', new THREE.BufferAttribute(this.pointSize, 1));
    this.pointGeo.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 80);
    const points = new THREE.Points(
      this.pointGeo,
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        vertexShader: POINT_VERT,
        fragmentShader: POINT_FRAG,
      }),
    );
    points.frustumCulled = false;
    this.scene.add(points);

    for (let i = 0; i < 6; i++) {
      const mesh = new THREE.Mesh(
        new THREE.TorusGeometry(1, 0.03, 6, 32),
        new THREE.MeshBasicMaterial({ color: 0xffd7a1, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }),
      );
      mesh.rotation.x = Math.PI / 2;
      mesh.visible = false;
      this.scene.add(mesh);
      this.waves.push({ mesh, life: 0, max: 1 });
    }

    this.composer = new EffectComposer(this.renderer);
    this.composer.addPass(new RenderPass(this.scene, this.camera));
    this.bloom = new UnrealBloomPass(new THREE.Vector2(window.innerWidth, window.innerHeight), 0.4, 0.22, 1.05);
    this.composer.addPass(this.bloom);
    this.composer.addPass(new OutputPass());
    if (coarse) {
      this.tier = 1;
      this.particleCap = 180;
      this.bloom.strength = 0.28;
      this.bloom.threshold = 1.12;
    }
    window.addEventListener('resize', () => this.resize());
  }

  resize() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    this.camera.aspect = w / Math.max(1, h);
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
    this.composer.setSize(w, h);
  }

  setAspect(aspect: AspectId | null) {
    const pal = aspect === 'orbit'
      ? ['#062126', '#b8fbff']
      : aspect === 'pulse'
        ? ['#160a22', '#d8c6ff']
        : ['#24180c', '#ffe0ad'];
    (this.playerMat.uniforms.uCore.value as THREE.Color).set(pal[0]);
    (this.playerMat.uniforms.uEdge.value as THREE.Color).set(pal[1]);
    this.sword.visible = aspect !== 'pulse' && aspect !== 'orbit';
    this.staff.visible = aspect === 'pulse';
  }

  groundPoint(clientX: number, clientY: number): { x: number; z: number } | null {
    const rect = this.canvas.getBoundingClientRect();
    this.ndc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    this.ndc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
    this.ray.setFromCamera(this.ndc, this.camera);
    const origin = this.ray.ray.origin;
    const dir = this.ray.ray.direction;
    if (Math.abs(dir.y) < 1e-5) return null;
    const t = -origin.y / dir.y;
    if (t < 0) return null;
    return { x: origin.x + dir.x * t, z: origin.z + dir.z * t };
  }

  toScreen(x: number, y: number, z: number): { x: number; y: number } | null {
    const v = this.screenV.set(x, y, z).project(this.camera);
    if (v.z > 1) return null;
    const w = this.canvas.clientWidth;
    const h = this.canvas.clientHeight;
    return { x: (v.x * 0.5 + 0.5) * w, y: (-v.y * 0.5 + 0.5) * h };
  }

  burst(ev: FX) {
    if (ev.t === 'hit' && ev.target === 'enemy') {
      this.spray(ev.x, 0.7, ev.z, ev.quiet ? 3 : ev.crit ? 16 : 10, ev.heavy ? 4.5 : 2.6, ev.crit ? '#fff6d8' : '#ffd7a1', 0.45);
    } else if (ev.t === 'hit' && ev.target === 'player') {
      this.spray(ev.x, 0.7, ev.z, 12, 3.2, '#ff5a42', 0.4);
    } else if (ev.t === 'kill') {
      this.spray(ev.x, 0.8, ev.z, ev.kind === 'boss' ? 40 : 18, 4.2, ev.kind === 'boss' ? '#ffe1b0' : '#ff7a55', 0.7);
      this.shock(ev.x, ev.z, ev.kind === 'boss' ? '#ffe1b0' : '#ff7a55');
    } else if (ev.t === 'dash') {
      this.spray(ev.x, 0.4, ev.z, 8, 1.4, '#9af4ff', 0.28);
    } else if (ev.t === 'boom') {
      this.spray(ev.x, 0.5, ev.z, 14, ev.r * 0.8, TINTS[ev.color], 0.4);
      this.shock(ev.x, ev.z, TINTS[ev.color]);
    } else if (ev.t === 'perfect') {
      this.spray(ev.x, 0.8, ev.z, 14, 3.4, '#fff4d2', 0.5);
    } else if (ev.t === 'clang') {
      this.spray(ev.x, 0.6, ev.z, 6, 2.2, '#fff1c4', 0.25);
    } else if (ev.t === 'link') {
      for (let i = 0; i <= 4; i++) {
        const k = i / 4;
        this.spark(
          ev.x + (ev.x2 - ev.x) * k,
          0.7,
          ev.z + (ev.z2 - ev.z) * k,
          0, 0.4, 0, 0.22, 7, '#d8fff8',
        );
      }
    } else if (ev.t === 'swing') {
      this.spark(ev.x + Math.cos(ev.ang) * ev.r * 0.6, 0.55, ev.z + Math.sin(ev.ang) * ev.r * 0.6, 0, 0.3, 0, 0.18, 12, TINTS[ev.color]);
    }
  }

  noteFrame(dt: number) {
    if (dt > 0.034) this.stress += 1;
    else this.stress = Math.max(0, this.stress - 1);
    if (this.stress > 50 && this.tier === 0) {
      this.tier = 1;
      this.particleCap = 160;
      this.renderer.setPixelRatio(1);
      this.bloom.strength = 0.22;
      this.composer.setPixelRatio(1);
    } else if (this.stress > 90 && this.tier === 1) {
      this.tier = 2;
      this.direct = true;
      this.particleCap = 70;
    }
  }

  update(sim: Sim | null, dt: number, elapsed: number) {
    this.skyMat.uniforms.uTime.value = elapsed;
    this.floorMat.uniforms.uTime.value = elapsed;
    const targetR = sim ? sim.arenaR : 13.6;
    this.arenaShown += (targetR - this.arenaShown) * (1 - Math.exp(-3 * dt));
    this.floorMat.uniforms.uRadius.value = this.arenaShown;
    this.edge.scale.setScalar(this.arenaShown / 13.6);
    this.deco.rotation.y += dt * (this.reduceMotion ? 0.02 : 0.08);
    this.deco.children.forEach((child, i) => {
      child.position.y = 1.15 + Math.sin(elapsed * 0.8 + i) * 0.25;
      child.rotation.y += dt * 0.4;
    });

    const shake = sim ? sim.shake * sim.shake * (this.reduceMotion ? 0.15 : 1) : 0;
    if (!sim) {
      this.focus.set(Math.sin(elapsed * 0.18) * 0.6, 0, Math.cos(elapsed * 0.14) * 0.35);
      this.player.position.set(0, 0.18 + Math.sin(elapsed * 1.4) * 0.08, 0);
      this.player.rotation.y = elapsed * 0.28;
      this.sword.rotation.z = Math.sin(elapsed * 0.9) * 0.25;
      this.playerMat.uniforms.uHurt.value = 0;
      this.playerMat.uniforms.uEmpower.value = 0;
    } else {
      const p = sim.player;
      this.focus.set(p.x, 0, p.z);
      this.player.position.set(p.x, p.dashT > 0 ? 0.32 : 0.14 + Math.sin(elapsed * 2.4) * 0.035, p.z);
      this.player.rotation.y = -p.facing;
      this.playerMat.uniforms.uHurt.value = p.hurt > 0 ? 1 : 0;
      this.playerMat.uniforms.uEmpower.value = p.empowerT > 0 ? 1 : 0;
      if (p.swingT > 0 && p.swingDur > 0) {
        const u = 1 - p.swingT / p.swingDur;
        const dir = p.swingStep % 2 === 0 ? 1 : -1;
        this.sword.rotation.y = dir * (-1.2 + u * 2.4);
        this.sword.rotation.z = 0;
      } else if (p.heavyWind > 0) {
        this.sword.rotation.y = -0.2;
        this.sword.rotation.z = -0.9;
      } else {
        this.sword.rotation.y = 0.4;
        this.sword.rotation.z = Math.sin(elapsed * 1.6) * 0.08;
      }
      const charge = p.heavyWind > 0 ? 1 - p.heavyWind / 0.32 : 0;
      this.charge.visible = charge > 0.02;
      this.charge.scale.setScalar(0.55 + charge * 2.1);
      if (p.dashT > 0) this.ghostQueue.push({ x: p.x, z: p.z, life: 0.26 });
      if (Math.hypot(p.vx, p.vz) + (p.dashT > 0 ? 1 : 0) > 0 && Math.random() < 0.6) {
        const tint = sim.aspect === 'pulse' ? '#d8c6ff' : sim.aspect === 'orbit' ? '#9af4ff' : '#ffe0ad';
        this.spark(p.x, 0.35, p.z, 0, 0.25, 0, 0.28, 6, tint);
      }
    }

    const desired = new THREE.Vector3(
      this.focus.x + Math.sin(elapsed * 42) * shake * 0.42,
      sim ? 16.2 : 13.2,
      this.focus.z + (sim ? 11.4 : 14.2) + Math.cos(elapsed * 36) * shake * 0.42,
    );
    const damp = 1 - Math.exp(-4.2 * dt);
    this.camPos.lerp(desired, damp);
    this.look.lerp(this.focus, 1 - Math.exp(-6 * dt));
    this.camera.position.copy(this.camPos);
    this.camera.lookAt(this.look.x, 0.4, this.look.z);

    this.syncGhosts(dt);
    this.syncEnemies(sim, elapsed);
    this.syncShots(sim);
    this.syncLoot(sim, elapsed);
    this.syncOrbits(sim, elapsed);
    this.syncZones(sim);
    this.syncHazards(sim, elapsed);
    this.syncWaves(dt);
    this.syncSparks(dt);
    if (this.direct) this.renderer.render(this.scene, this.camera);
    else this.composer.render();
  }

  private syncGhosts(dt: number) {
    for (const g of this.ghostQueue) g.life -= dt;
    while (this.ghostQueue.length && this.ghostQueue[0].life <= 0) this.ghostQueue.shift();
    if (this.ghostQueue.length > 8) this.ghostQueue.splice(0, this.ghostQueue.length - 8);
    this.ghosts.forEach((mesh, i) => {
      const g = this.ghostQueue[this.ghostQueue.length - 1 - i];
      if (!g) {
        mesh.visible = false;
        return;
      }
      mesh.visible = true;
      mesh.position.set(g.x, 0.2, g.z);
      const mat = mesh.material as THREE.ShaderMaterial;
      mat.uniforms.uAlpha.value = Math.max(0, g.life / 0.26) * 0.45;
    });
  }

  private syncEnemies(sim: Sim | null, elapsed: number) {
    const seen = new Set<number>();
    if (sim) {
      for (const e of sim.enemies) {
        seen.add(e.id);
        let view = this.enemies.get(e.id);
        if (!view) {
          view = this.makeEnemy(e);
          this.enemies.set(e.id, view);
          this.scene.add(view.group);
        }
        const die = e.dying > 0 ? Math.max(0.02, e.dying / (e.kind === 'boss' ? 0.9 : 0.32)) : 1;
        view.group.position.set(e.x, (e.dying > 0 ? (1 - die) * 0.9 : Math.sin(elapsed * 2 + e.id) * 0.05), e.z);
        view.group.rotation.y = -e.facing;
        view.group.scale.setScalar(die * (e.elite ? 1.12 : 1));
        view.mat.uniforms.uHurt.value = e.hurt > 0 ? 1 : 0;
        const ratio = Math.max(0.001, e.hp / e.maxHp);
        view.fill.scale.x = ratio;
        view.fill.position.x = ((ratio - 1) * 0.9) / 2;
        view.bars.visible = e.kind !== 'boss' && e.dying <= 0;
        view.bars.lookAt(this.camera.position);
        if (view.shield) view.shield.visible = e.shield > 0.5;
        if (view.eclipse) view.eclipse.rotation.z += 0.01;
      }
    }
    for (const [id, view] of this.enemies) {
      if (seen.has(id)) continue;
      this.scene.remove(view.group);
      view.mat.dispose();
      this.enemies.delete(id);
    }
  }

  private makeEnemy(e: Actor): EnemyView {
    const pal = ENEMY_COLOR[e.kind as EnemyKind];
    const mat = crystalMaterial(e.elite ? '#3a2a12' : pal[0], e.elite ? '#ffe3ae' : pal[1]);
    const group = new THREE.Group();
    let mesh: THREE.Mesh;
    if (e.kind === 'dart') {
      mesh = new THREE.Mesh(this.geo.cone, mat);
      mesh.rotation.z = -Math.PI / 2;
      mesh.scale.set(1.05, 0.8, 0.8);
    } else if (e.kind === 'spire') {
      mesh = new THREE.Mesh(this.geo.oct, mat);
      mesh.scale.set(0.7, 1.8, 0.7);
    } else if (e.kind === 'wisp') {
      mesh = new THREE.Mesh(this.geo.tetra, mat);
      mesh.scale.setScalar(0.7);
    } else if (e.kind === 'warden') {
      mesh = new THREE.Mesh(this.geo.dodec, mat);
    } else if (e.kind === 'boss') {
      mesh = new THREE.Mesh(this.geo.ico, mat);
      mesh.scale.setScalar(2.15);
    } else if (e.kind === 'aegis') {
      mesh = new THREE.Mesh(this.geo.ico, mat);
      mesh.scale.setScalar(1.25);
    } else {
      mesh = new THREE.Mesh(this.geo.ico, mat);
      mesh.scale.setScalar(0.85);
    }
    group.add(mesh);
    const bars = new THREE.Group();
    const bg = new THREE.Mesh(this.geo.bar, new THREE.MeshBasicMaterial({ color: 0x140c10 }));
    const fill = new THREE.Mesh(this.geo.bar, new THREE.MeshBasicMaterial({ color: e.elite ? 0xffd58a : 0xff6a4a }));
    bars.position.y = e.r * 2.2 + 0.45;
    bars.add(bg, fill);
    group.add(bars);
    let shield: THREE.Object3D | undefined;
    let eclipse: THREE.Object3D | undefined;
    if (e.kind === 'aegis') {
      shield = new THREE.Mesh(
        new THREE.SphereGeometry(0.78, 16, 10, -0.2, Math.PI * 0.72),
        new THREE.MeshBasicMaterial({
          color: 0xffc7a4,
          transparent: true,
          opacity: 0.28,
          side: THREE.DoubleSide,
          depthWrite: false,
        }),
      );
      shield.position.x = 0.25;
      group.add(shield);
    }
    if (e.kind === 'boss') {
      eclipse = new THREE.Mesh(
        new THREE.TorusGeometry(1.7, 0.03, 8, 48),
        new THREE.MeshBasicMaterial({ color: 0xffd7a1 }),
      );
      eclipse.rotation.x = Math.PI / 2.4;
      group.add(eclipse);
    }
    return { group, mat, fill, bars, shield, eclipse };
  }

  private syncShots(sim: Sim | null) {
    const seen = new Set<number>();
    if (sim) {
      for (const pr of sim.projectiles) {
        seen.add(pr.id);
        let mesh = this.shots.get(pr.id);
        if (!mesh) {
          const color = pr.friendly ? (sim.aspect === 'pulse' ? 0xd8c6ff : 0xffe0ad) : 0xff6a45;
          const geo = pr.kind === 'lance' ? new THREE.BoxGeometry(0.9, 0.12, 0.12) : new THREE.SphereGeometry(pr.r, 8, 6);
          mesh = new THREE.Mesh(
            geo,
            new THREE.MeshBasicMaterial({ color, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }),
          );
          this.shots.set(pr.id, mesh);
          this.scene.add(mesh);
        }
        mesh.position.set(pr.x, 0.55, pr.z);
        if (pr.kind !== 'orb') mesh.rotation.y = -Math.atan2(pr.vz, pr.vx);
      }
    }
    for (const [id, mesh] of this.shots) {
      if (seen.has(id)) continue;
      this.scene.remove(mesh);
      const shot = mesh as THREE.Mesh;
      shot.geometry.dispose();
      (shot.material as THREE.Material).dispose();
      this.shots.delete(id);
    }
  }

  private syncLoot(sim: Sim | null, elapsed: number) {
    const seen = new Set<number>();
    if (sim) {
      for (const it of sim.pickups) {
        seen.add(it.id);
        let mesh = this.loots.get(it.id);
        if (!mesh) {
          mesh = new THREE.Mesh(this.geo.oct, crystalMaterial('#3a2c12', '#ffe1a8'));
          this.loots.set(it.id, mesh);
          this.scene.add(mesh);
        }
        mesh.position.set(it.x, 0.45 + Math.sin(elapsed * 3 + it.id) * 0.08, it.z);
        mesh.rotation.y += 0.04;
      }
    }
    for (const [id, mesh] of this.loots) {
      if (seen.has(id)) continue;
      this.scene.remove(mesh);
      this.loots.delete(id);
    }
  }

  private syncOrbits(sim: Sim | null, elapsed: number) {
    const count = sim ? sim.orbiters.length : 0;
    while (this.orbs.length < count) {
      const mesh = new THREE.Mesh(this.geo.oct, crystalMaterial('#083036', '#d8ffff'));
      mesh.scale.setScalar(0.38);
      this.scene.add(mesh);
      this.orbs.push(mesh);
    }
    this.orbs.forEach((mesh, i) => {
      const o = sim?.orbiters[i];
      if (!sim || !o) {
        mesh.visible = false;
        return;
      }
      mesh.visible = true;
      const radius = 1.48;
      mesh.position.set(
        sim.player.x + Math.cos(o.ang) * radius,
        0.55 + Math.sin(elapsed * 4 + i) * 0.05,
        sim.player.z + Math.sin(o.ang) * radius,
      );
      mesh.rotation.y += 0.08;
    });
  }

  private syncZones(sim: Sim | null) {
    const zones = sim?.zones ?? [];
    while (this.zonePool.length < zones.length) {
      const mesh = new THREE.Mesh(
        new THREE.CircleGeometry(1, 16),
        new THREE.MeshBasicMaterial({ color: 0xff8a4a, transparent: true, opacity: 0.35, depthWrite: false, blending: THREE.AdditiveBlending }),
      );
      mesh.rotation.x = -Math.PI / 2;
      this.scene.add(mesh);
      this.zonePool.push(mesh);
    }
    this.zonePool.forEach((mesh, i) => {
      const z = zones[i];
      mesh.visible = !!z;
      if (!z) return;
      mesh.position.set(z.x, 0.04, z.z);
      mesh.scale.setScalar(z.r);
      (mesh.material as THREE.MeshBasicMaterial).opacity = Math.max(0.05, z.life);
    });
  }

  private syncHazards(sim: Sim | null, elapsed: number) {
    const list = sim?.hazards ?? [];
    let discs = 0;
    let lines = 0;
    for (const h of list) {
      if (h.kind === 'line') this.placeLine(lines++, h, elapsed);
      else this.placeDisc(discs++, h, elapsed);
    }
    for (let i = discs; i < this.discPool.length; i++) this.discPool[i].pivot.visible = false;
    for (let i = lines; i < this.linePool.length; i++) this.linePool[i].pivot.visible = false;
  }

  private placeDisc(index: number, h: Sim['hazards'][number], elapsed: number) {
    while (this.discPool.length <= index) {
      const mat = new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        uniforms: {
          uColor: { value: new THREE.Color('#ff6a45') },
          uInner: { value: 0 },
          uArc: { value: 1 },
          uGap: { value: 0 },
          uAlpha: { value: 0.4 },
          uMode: { value: 0 },
        },
        vertexShader: HAZARD_VERT,
        fragmentShader: HAZARD_FRAG,
      });
      const plane = new THREE.Mesh(this.geo.plane, mat);
      plane.rotation.x = -Math.PI / 2;
      const pivot = new THREE.Group();
      pivot.add(plane);
      this.scene.add(pivot);
      this.discPool.push({ pivot, plane, mat });
    }
    const slot = this.discPool[index];
    slot.pivot.visible = true;
    slot.pivot.position.set(h.x, 0.045, h.z);
    slot.pivot.rotation.y = -h.ang;
    slot.plane.scale.set(Math.max(0.05, h.r), Math.max(0.05, h.r), 1);
    const warn = h.delay > 0 || h.mode === 'warn';
    slot.mat.uniforms.uMode.value = h.kind === 'ring' ? 1 : h.kind === 'sector' ? 2 : 0;
    slot.mat.uniforms.uInner.value = h.r > 0 ? THREE.MathUtils.clamp(h.inner / h.r, 0, 0.96) : 0;
    slot.mat.uniforms.uArc.value = h.arc * 0.5;
    slot.mat.uniforms.uGap.value = h.gap * 0.5;
    (slot.mat.uniforms.uColor.value as THREE.Color).set(h.color === 'gold' ? '#ffd58a' : TINTS[h.color]);
    const pulse = 0.7 + 0.3 * Math.sin(elapsed * (warn ? 9 : 3));
    slot.mat.uniforms.uAlpha.value = (warn ? 0.34 : 0.5) * pulse;
  }

  private placeLine(index: number, h: Sim['hazards'][number], elapsed: number) {
    while (this.linePool.length <= index) {
      const mat = new THREE.MeshBasicMaterial({
        color: 0xffd58a,
        transparent: true,
        opacity: 0.7,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const plane = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), mat);
      plane.rotation.x = -Math.PI / 2;
      const pivot = new THREE.Group();
      pivot.add(plane);
      this.scene.add(pivot);
      this.linePool.push({ pivot, plane, mat });
    }
    const slot = this.linePool[index];
    slot.pivot.visible = true;
    slot.pivot.position.set(h.x + Math.cos(h.ang) * h.r * 0.5, 0.06, h.z + Math.sin(h.ang) * h.r * 0.5);
    slot.pivot.rotation.y = -h.ang;
    slot.plane.scale.set(h.r, 0.16, 1);
    slot.mat.opacity = 0.35 + 0.35 * Math.sin(elapsed * 10);
    slot.mat.color.set(h.color === 'ember' ? '#ff6a45' : '#ffd58a');
  }

  private syncWaves(dt: number) {
    for (const wave of this.waves) {
      if (wave.life <= 0) {
        wave.mesh.visible = false;
        continue;
      }
      wave.life -= dt;
      const u = 1 - wave.life / wave.max;
      wave.mesh.visible = true;
      wave.mesh.scale.setScalar(0.4 + u * 4.5);
      (wave.mesh.material as THREE.MeshBasicMaterial).opacity = Math.max(0, wave.life / wave.max) * 0.7;
    }
  }

  private shock(x: number, z: number, color: string) {
    const wave = this.waves.find((item) => item.life <= 0) ?? this.waves[0];
    wave.life = 0.42;
    wave.max = 0.42;
    wave.mesh.position.set(x, 0.08, z);
    wave.mesh.scale.setScalar(0.4);
    (wave.mesh.material as THREE.MeshBasicMaterial).color.set(color);
  }

  private syncSparks(dt: number) {
    for (let i = this.sparks.length - 1; i >= 0; i--) {
      const s = this.sparks[i];
      s.life -= dt;
      if (s.life <= 0) {
        this.sparks.splice(i, 1);
        continue;
      }
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      s.z += s.vz * dt;
      s.vy -= dt * 0.8;
    }
    const n = Math.min(this.sparks.length, this.pointPos.length / 3);
    for (let i = 0; i < n; i++) {
      const s = this.sparks[i];
      this.pointPos[i * 3] = s.x;
      this.pointPos[i * 3 + 1] = s.y;
      this.pointPos[i * 3 + 2] = s.z;
      const fade = s.life / s.max;
      this.pointCol[i * 3] = s.r * (0.4 + fade);
      this.pointCol[i * 3 + 1] = s.g * (0.4 + fade);
      this.pointCol[i * 3 + 2] = s.b * (0.4 + fade);
      this.pointSize[i] = s.size * fade;
    }
    this.pointGeo.setDrawRange(0, n);
    (this.pointGeo.getAttribute('position') as THREE.BufferAttribute).needsUpdate = true;
    (this.pointGeo.getAttribute('aColor') as THREE.BufferAttribute).needsUpdate = true;
    (this.pointGeo.getAttribute('aSize') as THREE.BufferAttribute).needsUpdate = true;
  }

  private spray(x: number, y: number, z: number, count: number, speed: number, hex: string, life: number) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const sp = speed * (0.35 + Math.random());
      this.spark(x, y, z, Math.cos(a) * sp, Math.random() * speed, Math.sin(a) * sp, life * (0.55 + Math.random() * 0.6), 7 + Math.random() * 10, hex);
    }
  }

  private spark(x: number, y: number, z: number, vx: number, vy: number, vz: number, life: number, size: number, hex: string) {
    if (this.sparks.length >= this.particleCap) this.sparks.shift();
    this.color.set(hex);
    this.sparks.push({
      x, y, z, vx, vy, vz, life, max: life, size,
      r: this.color.r * 1.6,
      g: this.color.g * 1.6,
      b: this.color.b * 1.6,
    });
  }
}

export function createView(parent: HTMLElement): GameView | null {
  try {
    const view = new GameView(parent);
    if (!view.renderer.getContext()) return null;
    return view;
  } catch {
    return null;
  }
}
