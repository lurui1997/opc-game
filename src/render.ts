import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { RING_MOODS, type AspectId } from './content.ts';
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
uniform vec3 uFog;
uniform float uTime;
void main() {
  vec3 N = normalize(vN);
  vec3 V = normalize(cameraPosition - vW);
  vec3 L = normalize(vec3(-0.42, 0.84, 0.34));
  float fres = pow(1.0 - max(dot(N, V), 0.0), 1.7);
  float ndl = dot(N, L);
  float band = ndl > 0.42 ? 1.0 : ndl > 0.02 ? 0.55 : 0.22;
  float rim = smoothstep(0.28, 0.7, fres);
  float ink = smoothstep(0.58, 0.86, fres);
  float spec = step(0.78, pow(max(dot(reflect(-L, N), V), 0.0), 20.0));
  float flow = 0.65 + 0.35 * sin(uTime * 1.7 + vW.y * 5.0);
  vec3 gold = vec3(0.98, 0.82, 0.42);
  vec3 col = uCore * (0.35 + band * 0.9);
  col = mix(col, uEdge, rim * 0.8);
  col += gold * rim * flow * 0.55;
  col += gold * spec * 0.7;
  col = mix(col, vec3(0.015, 0.01, 0.018), ink);
  col += uEdge * uEmpower * 0.5;
  col = mix(col, vec3(1.35), clamp(uHurt, 0.0, 1.0) * 0.85);
  float dist = length(cameraPosition - vW);
  col = mix(col, uFog, smoothstep(22.0, 48.0, dist));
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
uniform vec3 uTint;
uniform sampler2D uSeal;
void main() {
  float r = length(vPos.xz);
  float fade = smoothstep(uRadius + 1.15, uRadius - 0.4, r);
  float grain = sin(vPos.x * 9.0 + vPos.z * 7.0) * sin(vPos.x * 3.0 - vPos.z * 5.0);
  vec3 col = vec3(0.015, 0.012, 0.02) + vec3(0.004) * grain;
  float seal = texture2D(uSeal, vPos.xz * 0.034 + 0.5).r;
  col += mix(uTint, vec3(0.95, 0.8, 0.42), 0.45) * seal * 0.62 * fade;
  float rings = abs(fract(r * 0.19 - uTime * 0.012) - 0.5);
  float line = smoothstep(0.028, 0.0, rings);
  col += uTint * line * 0.42 * fade;
  float spokes = abs(fract(atan(vPos.z, vPos.x) * 2.228) - 0.5);
  col += uTint * smoothstep(0.488, 0.5, spokes) * 0.1 * fade * smoothstep(2.2, 5.4, r);
  float dais = smoothstep(2.35, 1.7, r) * 0.16 + smoothstep(2.15, 2.28, r) * smoothstep(2.55, 2.28, r);
  col += mix(uTint, vec3(0.9, 0.82, 0.62), 0.35) * dais;
  float pool = smoothstep(4.6, 0.2, r);
  col += uTint * pool * 0.07;
  float rim = smoothstep(uRadius - 1.05, uRadius - 0.2, r) * smoothstep(uRadius + 0.28, uRadius - 0.02, r);
  col += mix(uTint, vec3(1.0, 0.92, 0.7), 0.45) * rim * 1.15;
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
uniform vec3 uTint;
uniform vec2 uCam;
void main() {
  vec3 dir = normalize(vDir);
  vec3 sd = normalize(dir + vec3(uCam.x, 0.0, uCam.y) * 0.015);
  float h = clamp(dir.y * 0.5 + 0.5, 0.0, 1.0);
  vec3 col = mix(vec3(0.04, 0.018, 0.038), vec3(0.008, 0.007, 0.02), smoothstep(0.0, 0.55, h));
  float n1 = sin(dir.x * 2.2 + dir.z * 1.6 + uTime * 0.05);
  float n2 = sin(dir.y * 3.2 - dir.x * 1.8 + uTime * 0.035);
  float n3 = sin((dir.x - dir.z) * 4.8 + dir.y + uTime * 0.06);
  float neb = smoothstep(0.25, 0.95, n1 * 0.55 + n2 * 0.45);
  col += uTint * neb * 0.48 * smoothstep(0.0, 0.55, dir.y);
  col += vec3(uTint.b, uTint.g, uTint.r) * smoothstep(0.35, 0.92, n3 * n2) * 0.26 * smoothstep(0.02, 0.42, dir.y);
  float band = smoothstep(0.12, -0.08, dir.y) * smoothstep(-0.38, 0.02, dir.y);
  col += uTint * band * 0.28;
  float stars = step(0.987, fract(sin(dot(floor(sd * 80.0), vec3(127.1, 311.7, 74.7))) * 43758.5));
  float stars2 = step(0.995, fract(sin(dot(floor(sd * 190.0 + 3.0), vec3(269.5, 183.3, 41.1))) * 24634.6));
  col += (stars * 0.7 + stars2) * smoothstep(0.02, 0.35, h) * vec3(0.92, 0.94, 1.0);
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
  gl_PointSize = clamp(aSize * (150.0 / max(6.0, -mv.z)), 1.0, 42.0);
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

const SLASH_FRAG = `
precision highp float;
varying vec2 vC;
uniform vec3 uColor;
uniform float uArc;
uniform float uAlpha;
void main() {
  float d = length(vC);
  float ang = atan(vC.y, vC.x);
  float halfArc = max(0.2, uArc * 0.5);
  float wedge = smoothstep(halfArc, halfArc - 0.18, abs(ang));
  float band = smoothstep(0.38, 0.58, d) * smoothstep(1.0, 0.7, d);
  float core = smoothstep(0.12, 0.0, abs(d - 0.76));
  float ink = smoothstep(0.22, 0.05, abs(d - 0.9));
  float a = (band * 0.4 + core * 1.15 + ink * 0.35) * wedge * uAlpha;
  if (a < 0.03) discard;
  gl_FragColor = vec4(uColor * 1.35, a);
}
`;

function makeSealTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const g = canvas.getContext('2d');
  if (!g) return new THREE.CanvasTexture(canvas);
  g.clearRect(0, 0, 512, 512);
  g.strokeStyle = 'rgba(255,255,255,0.92)';
  g.fillStyle = 'rgba(255,255,255,0.8)';
  g.lineWidth = 2;
  g.beginPath();
  g.arc(256, 256, 188, 0, Math.PI * 2);
  g.stroke();
  g.beginPath();
  g.arc(256, 256, 112, 0, Math.PI * 2);
  g.stroke();
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    g.beginPath();
    g.moveTo(256 + Math.cos(a) * 96, 256 + Math.sin(a) * 96);
    g.quadraticCurveTo(
      256 + Math.cos(a + 0.45) * 160,
      256 + Math.sin(a + 0.45) * 160,
      256 + Math.cos(a) * 214,
      256 + Math.sin(a) * 214,
    );
    g.stroke();
  }
  g.font = '32px serif';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  const marks = '流光坠星环纪';
  for (let i = 0; i < marks.length; i++) {
    const a = (i / marks.length) * Math.PI * 2 - Math.PI / 2;
    g.fillText(marks[i] ?? '', 256 + Math.cos(a) * 150, 256 + Math.sin(a) * 150);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

const fogColor = new THREE.Color('#14101c');
const timeU = { value: 0 };

const GRADE_SHADER = {
  uniforms: {
    tDiffuse: { value: null },
    uPunch: { value: 0 },
  },
  vertexShader: `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: `
    precision highp float;
    uniform sampler2D tDiffuse;
    uniform float uPunch;
    varying vec2 vUv;
    void main() {
      vec2 uv = vUv;
      float d = length(uv - 0.5);
      vec2 off = (uv - 0.5) * d * (0.002 + uPunch * 0.012);
      float r = texture2D(tDiffuse, uv + off).r;
      float g = texture2D(tDiffuse, uv).g;
      float b = texture2D(tDiffuse, uv - off).b;
      vec3 col = vec3(r, g, b);
      col = pow(max(col, 0.0), vec3(0.94));
      col = (col - 0.5) * (1.08 + uPunch * 0.16) + 0.5;
      col += uPunch * vec3(0.08, 0.03, 0.01);
      col *= smoothstep(0.92, 0.42, d);
      gl_FragColor = vec4(col, 1.0);
    }
  `,
};

const SHAFT_VERT = `
varying vec2 vLocal;
varying float vH;
void main() {
  vLocal = position.xz;
  vH = uv.y;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`;

const SHAFT_FRAG = `
precision highp float;
varying vec2 vLocal;
varying float vH;
uniform vec3 uTint;
void main() {
  float rad = length(vLocal);
  float limit = mix(3.1, 0.55, vH);
  float soft = smoothstep(limit, limit * 0.12, rad);
  float a = soft * smoothstep(0.0, 0.12, vH) * (1.0 - vH) * 0.14;
  gl_FragColor = vec4(uTint * 1.35, a);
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
  coreMat: THREE.Material;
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
      uFog: { value: fogColor },
      uTime: timeU,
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
  private readonly body: THREE.Group;
  private readonly weaponPivot: THREE.Group;
  private readonly cape: THREE.Group;
  private readonly shadow: THREE.Mesh;
  private readonly shaft: THREE.Mesh;
  private readonly arches: THREE.Group;
  private readonly grade: ShaderPass;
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
  private readonly waves: { mesh: THREE.Mesh; life: number; max: number; power: number }[] = [];
  private readonly slashes: { mesh: THREE.Mesh; life: number; max: number }[] = [];
  private readonly shards: THREE.Mesh[] = [];
  private readonly lockRing: THREE.Mesh;
  private readonly moodTint = new THREE.Color('#e4c48a');
  private readonly moodTarget = new THREE.Color('#e4c48a');
  private shakeGain = 0.42;
  private accent = '';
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
  private fovKick = 0;
  private bossSeen = false;
  private qualityLow = false;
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
      uniforms: {
        uTime: { value: 0 },
        uTint: { value: this.moodTint },
        uCam: { value: new THREE.Vector2() },
      },
      vertexShader: SKY_VERT,
      fragmentShader: SKY_FRAG,
    });
    this.scene.add(new THREE.Mesh(new THREE.SphereGeometry(90, 32, 24), this.skyMat));
    this.scene.add(this.makeStars(420));

    this.floorMat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: { uTime: { value: 0 }, uRadius: { value: 13.6 }, uTint: { value: this.moodTint }, uSeal: { value: makeSealTexture() } },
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
    const far = new THREE.Group();
    for (let i = 0; i < 10; i++) {
      const mesh = new THREE.Mesh(i % 2 ? this.geo.tetra : this.geo.oct, crystalMaterial('#0c1218', i % 2 ? '#9ad7e8' : '#f0d7a8'));
      const a = (i / 10) * Math.PI * 2 + 0.3;
      const rad = 16.5 + (i % 3) * 1.4;
      mesh.position.set(Math.cos(a) * rad, 2.4 + (i % 4) * 0.7, Math.sin(a) * rad);
      mesh.scale.setScalar(0.45 + (i % 3) * 0.2);
      far.add(mesh);
    }
    this.scene.add(far);

    this.playerMat = crystalMaterial('#24180c', '#ffe0ad');
    this.player = new THREE.Group();
    this.body = new THREE.Group();
    const hip = new THREE.Mesh(flatGeometry(new THREE.BoxGeometry(0.36, 0.12, 0.22)), this.playerMat);
    hip.position.y = 0.12;
    const torso = new THREE.Mesh(flatGeometry(new THREE.CylinderGeometry(0.16, 0.26, 0.46, 6)), this.playerMat);
    torso.position.y = 0.4;
    const chest = new THREE.Mesh(flatGeometry(new THREE.BoxGeometry(0.46, 0.16, 0.22)), this.playerMat);
    chest.position.y = 0.58;
    const head = new THREE.Mesh(this.geo.oct, this.playerMat);
    head.scale.set(0.34, 0.4, 0.28);
    head.position.y = 0.9;
    const visor = new THREE.Mesh(
      new THREE.BoxGeometry(0.22, 0.05, 0.08),
      new THREE.MeshBasicMaterial({ color: 0xfff6dd }),
    );
    visor.position.set(0.1, 0.9, 0);
    const pauldron = flatGeometry(new THREE.BoxGeometry(0.18, 0.1, 0.18));
    const pa = new THREE.Mesh(pauldron, this.playerMat);
    pa.position.set(0.28, 0.6, 0);
    const pb = new THREE.Mesh(pauldron, this.playerMat);
    pb.position.set(-0.28, 0.6, 0);
    const legGeo = flatGeometry(new THREE.BoxGeometry(0.09, 0.32, 0.1));
    const legL = new THREE.Mesh(legGeo, this.playerMat);
    legL.position.set(-0.1, -0.02, 0);
    const legR = new THREE.Mesh(legGeo, this.playerMat);
    legR.position.set(0.1, -0.02, 0);
    this.cape = new THREE.Group();
    this.cape.position.set(-0.16, 0.62, 0);
    const capeMat = new THREE.MeshBasicMaterial({
      color: 0xe7c78a,
      transparent: true,
      opacity: 0.78,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    for (let i = 0; i < 4; i++) {
      const rib = new THREE.Mesh(new THREE.PlaneGeometry(0.14, 0.72), capeMat);
      rib.position.set(0, -0.32, (i - 1.5) * 0.07);
      this.cape.add(rib);
    }
    this.body.add(hip, torso, chest, head, visor, pa, pb, legL, legR, this.cape);
    const halo = new THREE.Mesh(
      new THREE.TorusGeometry(0.78, 0.02, 8, 48),
      new THREE.MeshBasicMaterial({ color: 0xe7c78a }),
    );
    halo.rotation.x = Math.PI / 2;
    halo.position.y = 0.04;
    const halo2 = new THREE.Mesh(
      new THREE.TorusGeometry(0.96, 0.012, 6, 40),
      new THREE.MeshBasicMaterial({ color: 0xfff3d2, transparent: true, opacity: 0.7 }),
    );
    halo2.rotation.x = Math.PI / 2.4;
    halo2.position.y = 0.5;
    const glow = new THREE.Mesh(
      new THREE.CircleGeometry(0.9, 28),
      new THREE.MeshBasicMaterial({ color: 0xe7c78a, transparent: true, opacity: 0.2, depthWrite: false, blending: THREE.AdditiveBlending }),
    );
    glow.rotation.x = -Math.PI / 2;
    glow.position.y = 0.03;
    this.weaponPivot = new THREE.Group();
    this.weaponPivot.position.set(0.34, 0.48, 0.02);
    this.sword = new THREE.Mesh(flatGeometry(new THREE.BoxGeometry(0.92, 0.06, 0.1)), crystalMaterial('#4a3518', '#ffe7c2'));
    this.sword.position.set(0.5, 0, 0);
    this.staff = new THREE.Mesh(flatGeometry(new THREE.BoxGeometry(0.08, 1.05, 0.08)), crystalMaterial('#1a1028', '#e4d4ff'));
    this.staff.position.set(0.12, 0.2, 0);
    this.staff.visible = false;
    const lamp = new THREE.Mesh(
      this.geo.oct,
      new THREE.MeshBasicMaterial({ color: 0xfff6e4, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false }),
    );
    lamp.scale.setScalar(0.16);
    lamp.position.y = 0.72;
    this.staff.add(lamp);
    this.weaponPivot.add(this.sword, this.staff);
    for (let i = 0; i < 3; i++) {
      const shard = new THREE.Mesh(this.geo.tetra, crystalMaterial('#1a140c', '#ffe7bf'));
      shard.scale.setScalar(0.22 + i * 0.04);
      this.player.add(shard);
      this.shards.push(shard);
    }
    this.shadow = new THREE.Mesh(
      new THREE.CircleGeometry(0.62, 24),
      new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.45, depthWrite: false }),
    );
    this.shadow.rotation.x = -Math.PI / 2;
    this.scene.add(this.shadow);
    this.player.add(this.body, halo, halo2, glow, this.weaponPivot);
    this.scene.add(this.player);

    this.arches = new THREE.Group();
    const stone = crystalMaterial('#121018', '#8d7d68');
    const pillar = flatGeometry(new THREE.BoxGeometry(0.32, 2.8, 0.32));
    const lintel = flatGeometry(new THREE.BoxGeometry(1.7, 0.24, 0.32));
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2;
      const gate = new THREE.Group();
      const rad = 16.4;
      gate.position.set(Math.cos(a) * rad, 0, Math.sin(a) * rad);
      gate.lookAt(0, 0, 0);
      const left = new THREE.Mesh(pillar, stone);
      left.position.set(-0.7, 1.4, 0);
      const right = new THREE.Mesh(pillar, stone);
      right.position.set(0.7, 1.4, 0);
      const top = new THREE.Mesh(lintel, stone);
      top.position.y = 2.9;
      gate.add(left, right, top);
      this.arches.add(gate);
    }
    this.scene.add(this.arches);

    this.shaft = new THREE.Mesh(
      new THREE.CylinderGeometry(0.55, 3.1, 18, 28, 1, true),
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        uniforms: { uTint: { value: this.moodTint } },
        vertexShader: SHAFT_VERT,
        fragmentShader: SHAFT_FRAG,
      }),
    );
    this.shaft.position.y = 8.2;
    this.scene.add(this.shaft);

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
      this.waves.push({ mesh, life: 0, max: 1, power: 1 });
    }
    for (let i = 0; i < 8; i++) {
      const mat = new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        uniforms: {
          uColor: { value: new THREE.Color('#ffe1a8') },
          uArc: { value: 1.2 },
          uAlpha: { value: 0 },
        },
        vertexShader: HAZARD_VERT,
        fragmentShader: SLASH_FRAG,
      });
      const mesh = new THREE.Mesh(this.geo.plane, mat);
      mesh.rotation.x = -Math.PI / 2;
      mesh.visible = false;
      this.scene.add(mesh);
      this.slashes.push({ mesh, life: 0, max: 0.16 });
    }

    this.lockRing = new THREE.Mesh(
      new THREE.TorusGeometry(1, 0.02, 6, 40),
      new THREE.MeshBasicMaterial({
        color: 0xffe7b0,
        transparent: true,
        opacity: 0.8,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    );
    this.lockRing.rotation.x = Math.PI / 2;
    this.lockRing.visible = false;
    this.scene.add(this.lockRing);

    this.composer = new EffectComposer(this.renderer);
    this.composer.addPass(new RenderPass(this.scene, this.camera));
    this.bloom = new UnrealBloomPass(new THREE.Vector2(window.innerWidth, window.innerHeight), 0.34, 0.24, 1.05);
    this.composer.addPass(this.bloom);
    this.grade = new ShaderPass(GRADE_SHADER);
    this.composer.addPass(this.grade);
    this.composer.addPass(new OutputPass());
    this.setQuality(coarse ? 'low' : 'high');
    window.addEventListener('resize', () => this.resize());
  }

  setQuality(level: 'high' | 'low') {
    this.qualityLow = level === 'low';
    this.shaft.visible = !this.qualityLow;
    this.arches.visible = !this.qualityLow;
    this.grade.enabled = !this.qualityLow;
    if (this.qualityLow) {
      this.tier = Math.max(this.tier, 1);
      this.particleCap = Math.min(this.particleCap, 160);
      this.bloom.strength = 0.24;
      this.bloom.threshold = 1.05;
      this.renderer.setPixelRatio(1);
      this.composer.setPixelRatio(1);
    } else if (this.tier === 0) {
      this.particleCap = 420;
      this.bloom.strength = 0.34;
      this.bloom.threshold = 1.05;
      const ratio = Math.min(window.devicePixelRatio || 1, 1.6);
      this.renderer.setPixelRatio(ratio);
      this.composer.setPixelRatio(ratio);
    }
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

  setShake(level: 'off' | 'soft' | 'full') {
    this.shakeGain = level === 'off' ? 0 : level === 'full' ? 0.88 : 0.4;
  }

  private applyMood(ring: number | null) {
    const mood = ring == null ? null : RING_MOODS[((ring % 6) + 6) % 6];
    this.moodTarget.set(mood?.sky ?? '#e4c48a');
    const ui = mood?.ui ?? '#e4c48a';
    if (ui !== this.accent) {
      this.accent = ui;
      document.documentElement.style.setProperty('--accent', ui);
    }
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
      const hex = ev.crit ? '#fff6d8' : ev.heavy ? '#ffe0a8' : '#ffd7a1';
      this.spray(ev.x, 0.7, ev.z, ev.quiet ? 3 : ev.crit ? 28 : ev.heavy ? 20 : 14, ev.heavy ? 6.2 : 3.4, hex, 0.48);
      if (!ev.quiet) this.shock(ev.x, ev.z, hex, ev.heavy ? 1.45 : ev.crit ? 1.1 : 0.55);
      if (ev.heavy || ev.crit) this.fovKick = Math.max(this.fovKick, ev.heavy ? 4.2 : 2.4);
    } else if (ev.t === 'hit' && ev.target === 'player') {
      this.spray(ev.x, 0.7, ev.z, 16, 3.6, '#ff5a42', 0.4);
      this.shock(ev.x, ev.z, '#ff6a4a', 0.7);
    } else if (ev.t === 'kill') {
      const hex = ev.kind === 'boss' ? '#ffe1b0' : '#ff7a55';
      this.spray(ev.x, 0.8, ev.z, ev.kind === 'boss' ? 56 : 30, 6.2, hex, 0.85);
      this.shock(ev.x, ev.z, hex, ev.kind === 'boss' ? 2.2 : 1.2);
      this.fovKick = Math.max(this.fovKick, ev.kind === 'boss' ? 7 : 3);
    } else if (ev.t === 'dash') {
      this.spray(ev.x, 0.4, ev.z, 8, 1.4, '#9af4ff', 0.28);
    } else if (ev.t === 'boom') {
      this.spray(ev.x, 0.5, ev.z, 14, ev.r * 0.8, TINTS[ev.color], 0.4);
      this.shock(ev.x, ev.z, TINTS[ev.color], 1.2);
    } else if (ev.t === 'perfect') {
      this.spray(ev.x, 0.8, ev.z, 20, 3.8, '#fff4d2', 0.55);
      this.shock(ev.x, ev.z, '#fff6d2', 0.85);
    } else if (ev.t === 'clang') {
      this.spray(ev.x, 0.6, ev.z, 8, 2.4, '#fff1c4', 0.25);
      this.shock(ev.x, ev.z, '#fff1c4', 0.45);
    } else if (ev.t === 'swing') {
      this.spawnSlash(ev.x, ev.z, ev.ang, ev.r, ev.arc, TINTS[ev.color]);
      this.spawnSlash(ev.x, ev.z, ev.ang, ev.r * 1.22, ev.arc * 1.2, TINTS[ev.color]);
      this.shock(ev.x + Math.cos(ev.ang) * ev.r * 0.45, ev.z + Math.sin(ev.ang) * ev.r * 0.45, TINTS[ev.color], 0.42);
      this.spark(ev.x + Math.cos(ev.ang) * ev.r * 0.6, 0.55, ev.z + Math.sin(ev.ang) * ev.r * 0.6, 0, 0.3, 0, 0.22, 16, TINTS[ev.color]);
    } else if (ev.t === 'swap') {
      const hex = ev.kind === 'blade' ? '#ffe0ad' : ev.kind === 'orbit' ? '#9af4ff' : '#d8c6ff';
      this.spray(ev.x, 0.8, ev.z, 24, 3.4, hex, 0.55);
      this.shock(ev.x, ev.z, '#fff6d2', 1.15);
      this.fovKick = Math.max(this.fovKick, 3.5);
    } else if (ev.t === 'break') {
      this.spray(ev.x, 0.9, ev.z, 16, 2.4, '#fff1c4', 0.4);
      this.shock(ev.x, ev.z, '#fff6d2', 0.7);
    } else if (ev.t === 'execute') {
      this.spray(ev.x, 1.2, ev.z, 42, 5.6, '#ffe1b0', 0.75);
      this.shock(ev.x, ev.z, '#fff6d2', 2.5);
      this.fovKick = Math.max(this.fovKick, 8);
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
    this.applyMood(sim ? sim.ring : null);
    this.moodTint.lerp(this.moodTarget, 1 - Math.exp(-2.2 * dt));
    fogColor.setRGB(this.moodTint.r * 0.22 + 0.03, this.moodTint.g * 0.16 + 0.02, this.moodTint.b * 0.24 + 0.05);
    (this.edge.material as THREE.MeshBasicMaterial).color.copy(this.moodTint);
    (this.skyMat.uniforms.uCam.value as THREE.Vector2).set(this.focus.x, this.focus.z);
    for (const tint of this.bloom.bloomTintColors) {
      tint.set(0.72 + this.moodTint.r * 0.28, 0.72 + this.moodTint.g * 0.28, 0.72 + this.moodTint.b * 0.28);
    }
    const showShaft = !this.qualityLow && (!sim || sim.phase === 'combat' || sim.phase === 'ceremony');
    this.shaft.visible = showShaft;
    timeU.value = elapsed;
    this.skyMat.uniforms.uTime.value = elapsed;
    this.floorMat.uniforms.uTime.value = elapsed;
    const bossAlive = !!sim?.enemies.some((e) => e.kind === 'boss' && !e.dead && e.dying <= 0);
    if (bossAlive && !this.bossSeen) {
      this.bossSeen = true;
      this.camPos.y += 8;
      this.camPos.z += 6;
      this.fovKick = Math.max(this.fovKick, 8);
    }
    if (!bossAlive) this.bossSeen = false;
    const targetR = sim ? sim.arenaR : 13.6;
    this.arenaShown += (targetR - this.arenaShown) * (1 - Math.exp(-3 * dt));
    this.floorMat.uniforms.uRadius.value = this.arenaShown;
    this.edge.scale.setScalar(this.arenaShown / 13.6);
    this.deco.rotation.y += dt * (this.reduceMotion ? 0.02 : 0.08);
    this.deco.children.forEach((child, i) => {
      child.position.y = 1.15 + Math.sin(elapsed * 0.8 + i) * 0.25;
      child.rotation.y += dt * 0.4;
    });

    const shake = sim ? sim.shake * sim.shake * this.shakeGain * (this.reduceMotion ? 0.2 : 1) : 0;
    if (!sim) {
      this.focus.set(Math.sin(elapsed * 0.18) * 0.8, 0, Math.cos(elapsed * 0.14) * 0.4);
      this.player.position.set(0, 0.22 + Math.sin(elapsed * 1.4) * 0.1, 0);
      this.player.rotation.y = elapsed * 0.22;
      this.player.scale.setScalar(1.28);
      this.poseFigure(elapsed, null);
      this.playerMat.uniforms.uHurt.value = 0;
      this.playerMat.uniforms.uEmpower.value = 0;
    } else {
      const p = sim.player;
      this.focus.set(p.x + Math.cos(p.facing) * 0.85, 0, p.z + Math.sin(p.facing) * 0.85);
      this.player.position.set(p.x, p.dashT > 0 ? 0.36 : 0.16 + Math.sin(elapsed * 2.4) * 0.04, p.z);
      this.player.rotation.y = -p.facing;
      this.player.scale.setScalar(1);
      this.playerMat.uniforms.uHurt.value = p.hurt > 0 ? 1 : 0;
      this.playerMat.uniforms.uEmpower.value = p.empowerT > 0 ? 1 : 0;
      this.poseFigure(elapsed, p);
      const charge = p.heavyWind > 0 ? 1 - p.heavyWind / 0.32 : 0;
      this.charge.visible = charge > 0.02;
      this.charge.scale.setScalar(0.55 + charge * 2.1);
      if (p.dashT > 0) this.ghostQueue.push({ x: p.x, z: p.z, life: 0.26 });
      if (Math.hypot(p.vx, p.vz) + (p.dashT > 0 ? 1 : 0) > 0 && Math.random() < 0.6) {
        const tint = sim.aspect === 'pulse' ? '#d8c6ff' : sim.aspect === 'orbit' ? '#9af4ff' : '#ffe0ad';
        this.spark(p.x, 0.35, p.z, 0, 0.25, 0, 0.28, 6, tint);
      }
    }
    this.shadow.position.set(this.player.position.x, 0.03, this.player.position.z);
    this.shadow.scale.setScalar(this.player.scale.x * (0.85 + Math.sin(elapsed * 2) * 0.04));

    const bossLift = bossAlive ? 3.4 : 0;
    const desired = new THREE.Vector3(
      this.focus.x + Math.sin(elapsed * 42) * shake * 0.42,
      (sim ? 15.2 : 9.6) + bossLift,
      this.focus.z + (sim ? 10.8 : 12.8) + bossLift * 0.85 + Math.cos(elapsed * 36) * shake * 0.42,
    );
    const damp = 1 - Math.exp(-4.2 * dt);
    this.camPos.lerp(desired, damp);
    this.look.lerp(this.focus, 1 - Math.exp(-6 * dt));
    this.camera.position.copy(this.camPos);
    this.camera.lookAt(this.look.x, sim ? 0.55 : 0.85, this.look.z);
    const fov = (sim ? 36 : 32) + this.fovKick;
    if (Math.abs(this.camera.fov - fov) > 0.04) {
      this.camera.fov = fov;
      this.camera.updateProjectionMatrix();
    }
    this.fovKick *= Math.exp(-3.2 * dt);
    const punch = this.grade.uniforms.uPunch;
    if (punch) punch.value = Math.min(1, this.fovKick / 7 + (sim?.player.hurt ?? 0));

    this.shards.forEach((mesh, i) => {
      const a = elapsed * (0.9 + i * 0.35) + i * 2.1;
      const rad = 0.82 + (i % 2) * 0.18;
      mesh.position.set(Math.cos(a) * rad, 0.2 + Math.sin(elapsed * 2.2 + i) * 0.08, Math.sin(a) * rad);
      mesh.rotation.y += dt * 1.6;
    });
    this.syncGhosts(dt);
    this.syncEnemies(sim, elapsed);
    this.syncShots(sim, elapsed);
    this.syncLoot(sim, elapsed);
    this.syncOrbits(sim, elapsed);
    this.syncZones(sim);
    this.syncHazards(sim, elapsed);
    this.syncWaves(dt);
    this.syncSlashes(dt);
    this.syncSparks(dt);
    this.syncLock(sim, elapsed);
    if (this.direct) this.renderer.render(this.scene, this.camera);
    else this.composer.render();
  }

  private poseFigure(elapsed: number, p: Sim['player'] | null) {
    const idle = Math.sin(elapsed * 1.8);
    if (!p) {
      this.body.rotation.set(0.08, 0, idle * 0.05);
      this.body.scale.set(1, 1 + idle * 0.03, 1);
      this.weaponPivot.rotation.set(0, 0.45 + idle * 0.12, Math.sin(elapsed * 0.9) * 0.2);
      this.cape.rotation.x = 0.65 + idle * 0.12;
      return;
    }
    if (p.swingT > 0 && p.swingDur > 0) {
      const u = 1 - p.swingT / p.swingDur;
      const dir = p.swingStep % 2 === 0 ? 1 : -1;
      const wind = u < 0.22 ? u / 0.22 : 1;
      const strike = u < 0.22 ? -1.5 * wind : -1.5 + ((u - 0.22) / 0.78) * 3.1;
      this.weaponPivot.rotation.set(0, dir * strike, u < 0.22 ? -0.55 : 0.2);
      this.body.rotation.set(0, dir * strike * 0.18, 0);
      this.body.scale.set(1 + (u < 0.22 ? 0.08 : 0), 1 - (u < 0.22 ? 0.1 : 0), 1);
      this.cape.rotation.x = 0.4 + u * 0.5;
    } else if (p.heavyWind > 0) {
      const w = 1 - p.heavyWind / 0.32;
      this.weaponPivot.rotation.set(0, -1.7 * w, -0.95 * w);
      this.body.rotation.set(-0.2 * w, -0.4 * w, 0);
      this.body.scale.set(1 + w * 0.1, 1 - w * 0.14, 1 + w * 0.1);
      this.cape.rotation.x = 0.3;
    } else if (p.lungeT > 0) {
      this.body.rotation.set(0.7, 0, 0);
      this.weaponPivot.rotation.set(0, 0.2, -0.4);
      this.body.scale.set(1, 1, 1.15);
      this.cape.rotation.x = 1.2;
    } else if (p.dashT > 0) {
      this.body.rotation.set(0.55, 0, 0);
      this.weaponPivot.rotation.set(0, 0.2, 0);
      this.body.scale.set(1, 0.92, 1.08);
      this.cape.rotation.x = 1.15;
    } else {
      this.body.rotation.set(idle * 0.04, 0, idle * 0.05);
      this.body.scale.set(1, 1 + idle * 0.035, 1);
      this.weaponPivot.rotation.set(0, 0.42 + Math.sin(elapsed * 1.5) * 0.06, 0);
      this.cape.rotation.x = 0.5 + idle * 0.1;
    }
    this.cape.children.forEach((rib, i) => {
      rib.rotation.z = Math.sin(elapsed * 3 + i) * 0.08;
    });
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

  private syncLock(sim: Sim | null, elapsed: number) {
    if (!sim || sim.lockId === 0) {
      this.lockRing.visible = false;
      return;
    }
    const e = sim.enemies.find((item) => item.id === sim.lockId && !item.dead && item.dying <= 0);
    if (!e) {
      this.lockRing.visible = false;
      return;
    }
    this.lockRing.visible = true;
    this.lockRing.position.set(e.x, 0.05, e.z);
    const pulse = 1 + Math.sin(elapsed * 5.5) * 0.05;
    this.lockRing.scale.setScalar(Math.max(0.55, e.r * 1.7) * pulse);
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
        view.group.position.set(e.x, (e.dying > 0 ? (1 - die) * 1.4 : 0.02 + Math.sin(elapsed * 2 + e.id) * 0.06), e.z);
        view.group.rotation.y = -e.facing + (e.hurt > 0 ? e.hurt * 0.6 : 0);
        const punch = e.hurt > 0 ? 1 + e.hurt * 1.6 : 1;
        view.group.scale.setScalar(die * (e.elite ? 1.12 : 1) * punch);
        const orbit = view.group.getObjectByName('orbit');
        if (orbit) orbit.rotation.y = elapsed * (e.kind === 'boss' ? 0.7 : 1.8);
        const crest = view.group.getObjectByName('crest');
        if (crest) crest.position.y = (crest.userData.baseY as number) + Math.sin(elapsed * 2.4 + e.id) * 0.06;
        const wings = view.group.getObjectByName('wings');
        if (wings && e.kind === 'boss') {
          const prev = (wings.userData.phase as number) ?? e.phase;
          if (e.phase > prev) this.fovKick = Math.max(this.fovKick, 6);
          wings.userData.phase = e.phase;
          const open = e.phase >= 3 ? 1.45 : e.phase === 2 ? 1.05 : 0.55;
          wings.scale.setScalar(open + Math.sin(elapsed * 1.6) * 0.03);
          wings.rotation.y = -view.group.rotation.y;
        }
        const poiseBar = view.bars.getObjectByName('poise') as THREE.Mesh | null;
        const poiseBg = view.bars.getObjectByName('poiseBg');
        const showPoise = e.poiseMax > 0 && e.dying <= 0 && e.kind !== 'boss';
        if (poiseBar) poiseBar.visible = showPoise;
        if (poiseBg) poiseBg.visible = showPoise;
        if (poiseBar && showPoise) {
          const pr = e.broken > 0 ? 0.02 : Math.max(0.02, e.poise / e.poiseMax);
          poiseBar.scale.x = pr;
          poiseBar.position.x = ((pr - 1) * 0.9) / 2;
        }
        view.mat.uniforms.uHurt.value = Math.min(1, e.hurt * 6.5);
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
      view.coreMat.dispose();
      this.enemies.delete(id);
    }
  }

  private makeEnemy(e: Actor): EnemyView {
    const pal = ENEMY_COLOR[e.kind as EnemyKind];
    const mat = crystalMaterial(e.elite ? '#3a2a12' : pal[0], e.elite ? '#ffe3ae' : pal[1]);
    const group = new THREE.Group();
    const coreMat = new THREE.MeshBasicMaterial({
      color: e.elite ? 0xffe3ae : pal[1],
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const core = new THREE.Mesh(this.geo.oct, coreMat);
    if (e.kind === 'dart') {
      const needle = new THREE.Mesh(this.geo.cone, mat);
      needle.rotation.z = -Math.PI / 2;
      needle.scale.set(1.7, 0.42, 0.42);
      const fin = new THREE.Mesh(flatGeometry(new THREE.BoxGeometry(0.36, 0.06, 0.42)), mat);
      fin.position.set(-0.15, 0, 0);
      const fin2 = fin.clone();
      fin2.rotation.x = Math.PI / 2;
      group.add(needle, fin, fin2);
      core.scale.setScalar(0.22);
      core.position.x = 0.55;
    } else if (e.kind === 'spire') {
      const base = new THREE.Mesh(this.geo.oct, mat);
      base.scale.set(0.72, 1.05, 0.72);
      base.position.y = 0.45;
      const mid = new THREE.Mesh(this.geo.oct, mat);
      mid.scale.set(0.46, 0.85, 0.46);
      mid.position.y = 1.35;
      const tip = new THREE.Mesh(this.geo.oct, mat);
      tip.scale.set(0.24, 0.55, 0.24);
      tip.position.y = 2.05;
      tip.name = 'crest';
      tip.userData.baseY = 2.05;
      const eye = new THREE.Mesh(this.geo.oct, coreMat);
      eye.scale.setScalar(0.16);
      eye.position.set(0.28, 1.15, 0);
      group.add(base, mid, tip, eye);
      core.scale.setScalar(0.2);
      core.position.y = 0.7;
    } else if (e.kind === 'wisp') {
      const body = new THREE.Mesh(this.geo.tetra, mat);
      body.scale.setScalar(0.72);
      const orbit = new THREE.Group();
      orbit.name = 'orbit';
      for (let i = 0; i < 3; i++) {
        const bit = new THREE.Mesh(this.geo.tetra, mat);
        bit.scale.setScalar(0.28);
        const a = (i / 3) * Math.PI * 2;
        bit.position.set(Math.cos(a) * 0.55, 0.1, Math.sin(a) * 0.55);
        orbit.add(bit);
      }
      group.add(body, orbit);
      core.scale.setScalar(0.4);
    } else if (e.kind === 'warden') {
      const body = new THREE.Mesh(this.geo.dodec, mat);
      body.scale.set(1.05, 1.25, 0.85);
      body.position.y = 0.35;
      const shoulder = flatGeometry(new THREE.BoxGeometry(0.42, 0.16, 0.28));
      const s1 = new THREE.Mesh(shoulder, mat);
      s1.position.set(0.55, 0.72, 0);
      const s2 = new THREE.Mesh(shoulder, mat);
      s2.position.set(-0.55, 0.72, 0);
      const crest = new THREE.Mesh(this.geo.cone, mat);
      crest.scale.set(0.28, 0.7, 0.28);
      crest.position.y = 1.35;
      crest.name = 'crest';
      crest.userData.baseY = 1.35;
      const blade = new THREE.Mesh(flatGeometry(new THREE.BoxGeometry(1.2, 0.07, 0.14)), mat);
      blade.position.set(0.95, 0.5, 0);
      group.add(body, s1, s2, crest, blade);
      core.scale.setScalar(0.34);
      core.position.y = 0.55;
    } else if (e.kind === 'boss') {
      const skirt = new THREE.Mesh(this.geo.cone, mat);
      skirt.scale.set(2.15, 1.05, 2.15);
      skirt.position.y = 0.95;
      skirt.rotation.x = Math.PI;
      const torso = new THREE.Mesh(flatGeometry(new THREE.BoxGeometry(1.2, 1.25, 0.7)), mat);
      torso.position.y = 1.55;
      const mask = new THREE.Mesh(this.geo.oct, mat);
      mask.scale.set(0.7, 0.95, 0.38);
      mask.position.set(0.12, 2.4, 0);
      const hornL = new THREE.Mesh(this.geo.cone, mat);
      hornL.scale.set(0.16, 0.9, 0.16);
      hornL.position.set(-0.38, 2.95, 0);
      hornL.rotation.z = 0.55;
      const hornR = hornL.clone();
      hornR.position.x = 0.58;
      hornR.rotation.z = -0.4;
      const wings = new THREE.Group();
      wings.name = 'wings';
      const wingMat = coreMat.clone();
      wingMat.side = THREE.DoubleSide;
      for (const side of [-1, 1]) {
        const wing = new THREE.Mesh(new THREE.PlaneGeometry(2.8, 1.45), wingMat);
        wing.rotation.x = -Math.PI / 2;
        wing.position.set(side * 2.05, 1.15, -0.15);
        const feather = new THREE.Mesh(flatGeometry(new THREE.BoxGeometry(1.7, 0.08, 0.28)), mat);
        feather.position.set(side * 2.2, 1.35, 0.35);
        feather.rotation.y = side * 0.5;
        wings.add(wing, feather);
      }
      const beak = new THREE.Mesh(flatGeometry(new THREE.BoxGeometry(1.7, 0.1, 0.22)), coreMat);
      beak.position.set(1.45, 1.45, 0);
      const armL = new THREE.Mesh(flatGeometry(new THREE.BoxGeometry(1.05, 0.16, 0.2)), mat);
      armL.position.set(-1.05, 1.65, 0.12);
      const armR = armL.clone();
      armR.position.x = 1.05;
      group.add(skirt, torso, mask, hornL, hornR, wings, beak, armL, armR);
      core.scale.set(0.22, 0.34, 0.12);
      core.position.set(0.18, 2.38, 0.22);
    } else if (e.kind === 'aegis') {
      const body = new THREE.Mesh(this.geo.ico, mat);
      body.scale.set(1.15, 1.35, 0.9);
      body.position.y = 0.25;
      const plate = new THREE.Mesh(flatGeometry(new THREE.BoxGeometry(0.16, 1.15, 0.95)), mat);
      plate.position.set(0.72, 0.45, 0);
      group.add(body, plate);
      core.scale.setScalar(0.28);
      core.position.y = 0.45;
    } else {
      const body = new THREE.Mesh(this.geo.ico, mat);
      body.scale.setScalar(0.72);
      const orbit = new THREE.Group();
      orbit.name = 'orbit';
      for (let i = 0; i < 2; i++) {
        const bit = new THREE.Mesh(this.geo.tetra, mat);
        bit.scale.setScalar(0.32);
        bit.position.set(i === 0 ? 0.48 : -0.42, 0.12, i === 0 ? 0.1 : -0.16);
        orbit.add(bit);
      }
      group.add(body, orbit);
      core.scale.setScalar(0.26);
    }
    group.add(core);
    if (e.elite && e.kind !== 'boss') {
      const mark = new THREE.Mesh(
        new THREE.TorusGeometry(0.78, 0.028, 6, 20),
        new THREE.MeshBasicMaterial({ color: 0xffe3ae }),
      );
      mark.rotation.x = Math.PI / 2;
      mark.position.y = 0.9;
      group.add(mark);
    }
    const shade = new THREE.Mesh(
      new THREE.CircleGeometry(e.kind === 'boss' ? 1.8 : 0.55, 16),
      new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.35, depthWrite: false }),
    );
    shade.rotation.x = -Math.PI / 2;
    shade.position.y = 0.02;
    group.add(shade);
    const bars = new THREE.Group();
    const bg = new THREE.Mesh(this.geo.bar, new THREE.MeshBasicMaterial({ color: 0x140c10 }));
    const fill = new THREE.Mesh(this.geo.bar, new THREE.MeshBasicMaterial({ color: e.elite ? 0xffd58a : 0xff6a4a }));
    const tall = e.kind === 'spire' ? 2.4 : e.kind === 'boss' ? 2.2 : e.kind === 'warden' ? 1.1 : 0;
    bars.position.y = e.r * 2.2 + 0.55 + tall;
    bars.add(bg, fill);
    if (e.poiseMax > 0 && e.kind !== 'boss') {
      const poiseBg = new THREE.Mesh(this.geo.bar, new THREE.MeshBasicMaterial({ color: 0x1a1208 }));
      poiseBg.name = 'poiseBg';
      poiseBg.position.y = -0.18;
      poiseBg.scale.y = 0.42;
      const poise = new THREE.Mesh(this.geo.bar, new THREE.MeshBasicMaterial({ color: 0xf0d28a }));
      poise.name = 'poise';
      poise.position.y = -0.18;
      poise.scale.y = 0.42;
      bars.add(poiseBg, poise);
    }
    group.add(bars);
    let shield: THREE.Object3D | undefined;
    let eclipse: THREE.Object3D | undefined;
    if (e.kind === 'aegis') {
      shield = new THREE.Mesh(
        new THREE.SphereGeometry(0.95, 16, 10, -0.15, Math.PI * 0.7),
        new THREE.MeshBasicMaterial({
          color: 0xffc7a4,
          transparent: true,
          opacity: 0.32,
          side: THREE.DoubleSide,
          depthWrite: false,
        }),
      );
      shield.position.set(0.55, 0.4, 0);
      group.add(shield);
    }
    if (e.kind === 'boss') {
      eclipse = new THREE.Mesh(
        new THREE.TorusGeometry(2.35, 0.045, 8, 64),
        new THREE.MeshBasicMaterial({ color: 0xffd7a1 }),
      );
      eclipse.rotation.x = Math.PI / 2.15;
      eclipse.position.y = 0.85;
      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(1.7, 0.03, 8, 48),
        new THREE.MeshBasicMaterial({ color: 0xfff1d2 }),
      );
      ring.rotation.x = Math.PI / 2;
      ring.position.y = 2.15;
      group.add(eclipse, ring);
    }
    return { group, mat, fill, bars, shield, eclipse, coreMat };
  }

  private syncShots(sim: Sim | null, elapsed: number) {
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
        const last = (mesh.userData.trail as number) ?? 0;
        if (this.tier < 2 && elapsed - last > 0.035) {
          mesh.userData.trail = elapsed;
          const hex = pr.friendly ? (sim.aspect === 'pulse' ? '#d8c6ff' : '#ffe0ad') : '#ff6a45';
          this.spark(pr.x, 0.5, pr.z, -pr.vx * 0.04, 0.15, -pr.vz * 0.04, 0.2, pr.kind === 'lance' ? 8 : 5, hex);
        }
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
    slot.pivot.position.set(h.x, h.role === 'pillar' ? 0.08 : 0.045, h.z);
    let crystal = slot.pivot.getObjectByName('crystal');
    if (h.role === 'pillar' && !crystal) {
      crystal = new THREE.Mesh(
        new THREE.ConeGeometry(0.28, 1.45, 5),
        new THREE.MeshBasicMaterial({ color: 0xffe7b0 }),
      );
      crystal.name = 'crystal';
      crystal.position.y = 0.75;
      slot.pivot.add(crystal);
    }
    if (crystal) crystal.visible = h.role === 'pillar';
    if (h.role === 'pillar') {
      slot.plane.scale.set(0.85, 0.85, 1);
      slot.pivot.rotation.y = elapsed * 0.4;
      slot.mat.uniforms.uMode.value = 0;
      slot.mat.uniforms.uAlpha.value = 0.92;
      (slot.mat.uniforms.uColor.value as THREE.Color).set('#ffe7b0');
      return;
    }
    if (h.role === 'bless') {
      slot.plane.scale.set(Math.max(0.05, h.r), Math.max(0.05, h.r), 1);
      slot.pivot.rotation.y = -h.ang + elapsed * 0.2;
      slot.mat.uniforms.uMode.value = 0;
      slot.mat.uniforms.uAlpha.value = 0.22 + 0.1 * Math.sin(elapsed * 2.2);
      (slot.mat.uniforms.uColor.value as THREE.Color).set(h.color === 'cyan' ? '#9af4ff' : '#ffd58a');
      return;
    }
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
      wave.mesh.scale.setScalar(0.35 + u * (3.4 + wave.power * 2.2));
      (wave.mesh.material as THREE.MeshBasicMaterial).opacity = Math.max(0, wave.life / wave.max) * 0.85;
    }
  }

  private shock(x: number, z: number, color: string, power = 1) {
    const wave = this.waves.find((item) => item.life <= 0) ?? this.waves[0];
    wave.life = 0.34;
    wave.max = 0.34;
    wave.power = power;
    wave.mesh.position.set(x, 0.08, z);
    wave.mesh.scale.setScalar(0.35);
    (wave.mesh.material as THREE.MeshBasicMaterial).color.set(color);
  }

  private spawnSlash(x: number, z: number, ang: number, r: number, arc: number, color: string) {
    let slot = this.slashes[0];
    for (const item of this.slashes) if (item.life < slot.life) slot = item;
    slot.life = 0.32;
    slot.max = 0.32;
    slot.mesh.visible = true;
    slot.mesh.position.set(x, 0.14, z);
    slot.mesh.rotation.set(-Math.PI / 2, 0, -ang);
    slot.mesh.scale.set(r, r, r);
    const mat = slot.mesh.material as THREE.ShaderMaterial;
    (mat.uniforms.uColor.value as THREE.Color).set(color);
    mat.uniforms.uArc.value = arc;
    mat.uniforms.uAlpha.value = 0.95;
  }

  private syncSlashes(dt: number) {
    for (const slash of this.slashes) {
      if (slash.life <= 0) {
        slash.mesh.visible = false;
        continue;
      }
      slash.life -= dt;
      const mat = slash.mesh.material as THREE.ShaderMaterial;
      mat.uniforms.uAlpha.value = Math.max(0, slash.life / slash.max);
      slash.mesh.visible = slash.life > 0;
    }
  }

  private makeStars(count: number): THREE.Points {
    const pos = new Float32Array(count * 3);
    const col = new Float32Array(count * 3);
    const size = new Float32Array(count);
    for (let i = 0; i < count; i++) {
      const y = 16 + Math.random() * 28;
      const rad = 22 + Math.random() * 30;
      const a = Math.random() * Math.PI * 2;
      pos[i * 3] = Math.cos(a) * rad;
      pos[i * 3 + 1] = y;
      pos[i * 3 + 2] = Math.sin(a) * rad * 0.72;
      const warm = Math.random();
      col[i * 3] = 0.75 + warm * 0.25;
      col[i * 3 + 1] = 0.72 + Math.random() * 0.2;
      col[i * 3 + 2] = 0.8 + Math.random() * 0.2;
      size[i] = 0.7 + Math.random() * 1.6;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('aColor', new THREE.BufferAttribute(col, 3));
    geo.setAttribute('aSize', new THREE.BufferAttribute(size, 1));
    const points = new THREE.Points(
      geo,
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        vertexShader: POINT_VERT,
        fragmentShader: POINT_FRAG,
      }),
    );
    points.frustumCulled = false;
    return points;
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
      r: this.color.r * 1.15,
      g: this.color.g * 1.15,
      b: this.color.b * 1.15,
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
