"use client";

// Contribution Worlds by @anasaran05 · https://21st.dev/@anasaran05/components/contribution-worlds
// Starter source. The GLB is supplied separately. Place it in public/models/ or pass src.

import * as React from "react";
import { useReducedMotion } from "motion/react";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { cn } from "@/lib/utils";

export type ContributionVariant = "beach" | "zoo" | "porcelain";

export interface ContributionDay {
  /** ISO date, e.g. "2026-12-15". */
  date: string;
  count: number;
  /** 0–4, as GitHub reports it. Derived from the busiest day when left out. */
  level?: number;
}

export interface ContributionWorldsProps extends Omit<React.HTMLAttributes<HTMLDivElement>, "children"> {
  /** Consecutive days, oldest first. */
  days: ContributionDay[];
  /** URL of a replacement model file; the built-in one is used when left out. */
  src?: string;
  /** Heading; defaults to the total. */
  label?: string;
  /** The world the year is built in. */
  variant?: ContributionVariant;
}

interface Piece {
  /** Part name inside model.glb. */
  name: string;
  scale: [number, number, number];
  color: string;
}

interface Theme {
  background: string;
  text: string;
  tray: string;
  /** Month lettering on the tray. */
  ink: string;
  /** Sky light, bounce light, their strength, and the sun's. */
  light: [number, number, number, number];
  /** One piece per contribution level, quiet to busiest. */
  pieces: Piece[];
  legend: string;
  /** Ground texture: flecks scattered over the tray, and wind ripples for sand. */
  grain: { flecks: string[]; ripples?: string };
}

const tile = (height: number, color: string): Piece => ({ name: "tile", scale: [1, height, 1], color });
const piece = (name: string, scale: [number, number, number], color: string): Piece => ({ name, scale, color });

const THEMES: Record<ContributionVariant, Theme> = {
  porcelain: {
    background: "#0d1117",
    text: "#ffffff",
    tray: "#2b303d",
    ink: "#ccd4e6",
    light: [0xffffff, 0x2a3348, 1.9, 1.7],
    pieces: [tile(0.35, "#bcb8ab"), tile(1.2, "#9ec2ed"), tile(2.1, "#6194e6"), tile(3, "#366bd6"), tile(4, "#1c42b3")],
    legend: "Taller, deeper blue means busier",
    grain: { flecks: ["#343a49", "#232834", "#3b4254"] },
  },
  beach: {
    background: "#cfe5e6",
    text: "#123a40",
    tray: "#dcc59c",
    ink: "#6b5332",
    light: [0xffffff, 0xc2a273, 1.8, 1.8],
    pieces: [
      tile(0.08, "#c9ae81"),
      piece("cairn1", [1.1, 2, 1.1], "#f7f1e4"),
      piece("cairn2", [1.15, 2, 1.15], "#cdbfa8"),
      piece("cairn3", [1.22, 2.2, 1.22], "#a8917a"),
      piece("cairn4", [1.3, 2.6, 1.3], "#83695a"),
    ],
    legend: "More stones means busier",
    grain: { flecks: ["#ecd9b3", "#c7ac7c", "#fbf0d6", "#b39a6e"], ripples: "rgba(150,118,70,0.16)" },
  },
  zoo: {
    background: "#ece3cd",
    text: "#2f2a1d",
    tray: "#7d9360",
    ink: "#fbf5e2",
    light: [0xffffff, 0x8a7a55, 1.8, 1.7],
    pieces: [
      tile(0.08, "#93a874"),
      piece("tortoise", [1.1, 1.5, 1.2], "#5c5a2c"),
      piece("penguin", [1.2, 1.3, 1.2], "#2e3846"),
      piece("elephant", [0.95, 1.4, 1.1], "#8b8f9c"),
      piece("giraffe", [1, 1.05, 1.3], "#d99a35"),
    ],
    legend: "Tortoise, penguin, elephant, giraffe: quiet to busiest",
    grain: { flecks: ["#93a96f", "#667a4a", "#a3b57c", "#5f7246"] },
  },
};

const VERTEX = "varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }";

/** Stable 0..1 noise, so stones and animals keep their pose between renders. */
function hash(i: number, salt: number) {
  let n = Math.imul(i + 1, 374761393) + Math.imul(salt, 668265263);
  n = Math.imul(n ^ (n >>> 13), 1274126177);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967295;
}

function groundTexture(base: string, { flecks, ripples }: Theme["grain"]) {
  const canvas = document.createElement("canvas");
  canvas.width = 2048;
  canvas.height = 384;
  const c = canvas.getContext("2d")!;
  c.fillStyle = base;
  c.fillRect(0, 0, 2048, 384);
  for (let i = 0; i < 9000; i++) {
    c.fillStyle = flecks[i % flecks.length];
    const size = 1.5 + hash(i, 3) * 3;
    c.fillRect(hash(i, 1) * 2048, hash(i, 2) * 384, size, size);
  }
  if (ripples) {
    c.strokeStyle = ripples;
    c.lineWidth = 3;
    for (let y = 14; y < 384; y += 26) {
      c.beginPath();
      for (let x = 0; x <= 2048; x += 16) c.lineTo(x, y + Math.sin(x * 0.02 + y) * 5 + Math.sin(x * 0.007) * 7);
      c.stroke();
    }
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
}

/** The tray in board units: x runs along the weeks, z from the back (negative) to the front. */
function trayBounds(weeks: number) {
  return { x0: -(weeks - 1) / 2 - 3.6, x1: (weeks - 1) / 2 + 2.4, z0: -5.6, z1: 6.5 };
}

// A tide with two foam lines, the near one washing in and out.
const TIDE = `uniform float t; varying vec2 vUv;
void main() {
  float x = vUv.x;
  float shore = 0.16 + 0.07 * sin(t * 0.8) + 0.035 * sin(x * 38.0 + t * 0.9) + 0.025 * sin(x * 91.0 - t * 1.4);
  float d = vUv.y - shore;
  vec3 colour = mix(vec3(0.52, 0.80, 0.78), vec3(0.15, 0.46, 0.58), smoothstep(0.0, 0.75, d));
  float foam = 1.0 - smoothstep(0.015, 0.07, d);
  foam += (1.0 - smoothstep(0.0, 0.02, abs(d - 0.28 - 0.03 * sin(x * 52.0 - t)))) * 0.6;
  colour = mix(colour, vec3(1.0), clamp(foam, 0.0, 1.0));
  float edge = smoothstep(0.0, 0.03, x) * smoothstep(0.0, 0.03, 1.0 - x);
  gl_FragColor = vec4(colour, smoothstep(-0.01, 0.01, d) * (1.0 - smoothstep(0.7, 1.0, vUv.y)) * edge);
}`;

type Place = (name: string, color: string, x: number, z: number, scale?: number, turn?: number) => void;

/** Props stay in the margins, so a tile is only ever data. Returns the clock uniform when something moves. */
function addSetting(variant: ContributionVariant, board: THREE.Group, weeks: number, place: Place) {
  const { x0, x1, z0 } = trayBounds(weeks);
  const width = x1 - x0;
  const middle = (x0 + x1) / 2;
  const bar = (color: string, w: number, h: number, d: number, x: number, y: number, z: number, metal = 0) => {
    const mesh = new THREE.Mesh(
      new THREE.BoxGeometry(w, h, d),
      new THREE.MeshStandardMaterial({ color, metalness: metal, roughness: metal ? 0.35 : 0.85 }),
    );
    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    board.add(mesh);
  };
  // Evenly spaced along a strip, jittered so nothing looks stamped.
  const strip = (count: number, salt: number, z: number, spread: number, put: (x: number, z: number, i: number) => void) => {
    for (let i = 0; i < count; i++)
      put(x0 + 1 + ((width - 2) * (i + 0.2 + hash(i, salt) * 0.6)) / count, z + (hash(i, salt + 1) - 0.5) * spread, i);
  };

  if (variant === "beach") {
    strip(6, 11, -4.7, 0.6, (x, z, i) => {
      const scale = 0.85 + hash(i, 13) * 0.4;
      const turn = hash(i, 14) * Math.PI * 2;
      place("palmtrunk", "#8d6a45", x, z, scale, turn);
      place("palmleaves", i % 2 ? "#3f7d4f" : "#56955a", x, z, scale, turn);
    });
    strip(16, 21, 5.95, 0.4, (x, z, i) => {
      const star = i % 3 === 0;
      place(star ? "starfish" : "shell", star ? "#d9714a" : i % 2 ? "#f6e3d3" : "#e9b9a8", x, z, 0.75 + hash(i, 23) * 0.45, hash(i, 24) * Math.PI * 2);
    });
    strip(5, 31, -4.1, 0.3, (x, z, i) => place("driftwood", "#a08a6c", x, z, 0.8, hash(i, 33) - 0.5));
    strip(22, 41, -5.1, 0.7, (x, z, i) => place("cairn1", i % 2 ? "#d9d0bf" : "#a89d8a", x, z, 0.3 + hash(i, 43) * 0.35, hash(i, 44) * 6));

    const time = { value: 0 };
    const sea = new THREE.PlaneGeometry(width, 5);
    sea.rotateX(-Math.PI / 2);
    const mesh = new THREE.Mesh(
      sea,
      new THREE.ShaderMaterial({ uniforms: { t: time }, vertexShader: VERTEX, fragmentShader: TIDE, transparent: true, depthWrite: false }),
    );
    mesh.position.set(middle, -0.3, z0 - 2.1);
    board.add(mesh);
    return time;
  }

  if (variant === "zoo") {
    // A paddock fence on three sides; the front stays open for the month names.
    for (const y of [0.45, 0.85]) {
      bar("#8a6a45", width - 0.5, 0.12, 0.12, middle, y, -4.1);
      for (const x of [x0 + 0.25, x1 - 0.25]) bar("#8a6a45", 0.12, 0.12, 10.3, x, y, 1.05);
    }
    for (let i = 0; i <= 22; i++) bar("#8a6a45", 0.22, 1.1, 0.22, x0 + 0.25 + ((width - 0.5) * i) / 22, 0.55, -4.1);
    for (let z = -2.05; z <= 6.2; z += 2.06) for (const x of [x0 + 0.25, x1 - 0.25]) bar("#8a6a45", 0.22, 1.1, 0.22, x, 0.55, z);
    strip(11, 51, -4.95, 0.4, (x, z, i) => {
      const scale = 0.7 + hash(i, 53) * 0.5;
      place("treetrunk", "#76553a", x, z, scale);
      place("treetop", ["#4f7a43", "#6d9150", "#416b42"][i % 3], x, z, scale, hash(i, 54) * 6);
    });
    strip(14, 61, 6, 0.4, (x, z, i) => place("cairn1", "#9b978c", x, z, 0.3 + hash(i, 63) * 0.4, hash(i, 64) * 6));
    const pond = new THREE.Mesh(new THREE.CircleGeometry(1, 40), new THREE.MeshStandardMaterial({ color: "#5f9aa8", roughness: 0.2 }));
    pond.rotation.x = -Math.PI / 2;
    pond.scale.set(1.5, 0.9, 1);
    pond.position.set(x0 + 2.2, 0.02, 4.6);
    board.add(pond);
    return null;
  }

  // Porcelain: a fine brass inlay framing the year.
  const half = (weeks - 1) / 2 + 0.8;
  for (const z of [-3.85, 3.85]) bar("#b9934c", half * 2, 0.06, 0.09, 0, 0.02, z, 0.6);
  for (const x of [-half, half]) bar("#b9934c", 0.09, 0.06, 7.79, x, 0.02, 0, 0.6);
  return null;
}

/** Streaks and the busiest day, the numbers people look for under a contribution graph. */
function summarise(days: ContributionDay[]) {
  let total = 0;
  let longest = 0;
  let run = 0;
  let best: ContributionDay | undefined;
  for (const d of days) {
    total += d.count;
    run = d.count ? run + 1 : 0;
    longest = Math.max(longest, run);
    if (d.count > (best?.count ?? 0)) best = d;
  }
  // A quiet last day does not end the streak yet: that day is still going.
  let current = 0;
  for (let i = days.length - (days.at(-1)?.count ? 1 : 2); i >= 0 && days[i].count; i--) current++;
  return { total, longest, current, best };
}

// Original Sculta model extracted from the supplied embedded data.
async function loadModel(src?: string) {
  return new GLTFLoader().loadAsync(src ?? "/models/contribution-worlds.glb");
}

const MONTHS = ["JAN", "FEB", "MAR", "APR", "MAY", "JUN", "JUL", "AUG", "SEP", "OCT", "NOV", "DEC"];
const ELEVATION = THREE.MathUtils.degToRad(34);
const YAW = THREE.MathUtils.degToRad(9);
const dayFormat = new Intl.DateTimeFormat("en-GB", { weekday: "short", day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });

const shortFormat = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", timeZone: "UTC" });

const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v));

/** Places each day in its week column (Sunday at the back) and finds where each month begins. */
function layout(days: ContributionDay[]) {
  const offset = days.length ? new Date(days[0].date).getUTCDay() : 0;
  const max = Math.max(1, ...days.map((d) => d.count));
  const cells = days.map((d, i) => ({
    week: Math.floor((i + offset) / 7),
    weekday: (i + offset) % 7,
    level: clamp(d.level ?? Math.ceil((d.count / max) * 4), 0, 4),
  }));
  const weeks = cells.length ? cells[cells.length - 1].week + 1 : 1;
  const months: { week: number; text: string }[] = [];
  days.forEach((d, i) => {
    const text = MONTHS[Number(d.date.slice(5, 7)) - 1];
    if (cells[i].weekday === 0 || i === 0) if (months.at(-1)?.text !== text) months.push({ week: cells[i].week, text });
  });
  // Stubs at either end would collide with a neighbour or hang off the tray.
  if (months.length > 1 && months[1].week - months[0].week < 4) months.shift();
  if (months.length > 1 && weeks - months[months.length - 1].week < 2) months.pop();
  return { cells, weeks, months };
}

function labelTexture(text: string, ink: string) {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 96;
  const c = canvas.getContext("2d")!;
  c.font = "700 72px ui-sans-serif, system-ui, sans-serif";
  c.textBaseline = "middle";
  c.fillStyle = ink;
  c.fillText(text, 4, 52);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
}

/** A year of contributions as a 3D board you can orbit, in beach stones, zoo animals or porcelain tiles. */
export function ContributionWorlds({ days, src, label, variant = "beach", className, style, ...props }: ContributionWorldsProps) {
  const theme = THEMES[variant];
  const reduce = !!useReducedMotion();
  const canvas = React.useRef<HTMLCanvasElement>(null);
  const api = React.useRef<{
    pick: (i: number | null) => void;
    at: (x: number, y: number) => number | null;
    turn: (yaw: number, pitch: number) => void;
    zoom: (factor: number) => void;
    reset: () => void;
  } | null>(null);
  const press = React.useRef({ x: 0, y: 0 });
  const [picked, setPicked] = React.useState<number | null>(null);
  const pickedRef = React.useRef(picked);
  const [failed, setFailed] = React.useState(false);
  const { total, longest, current, best } = summarise(days);
  const day = picked === null ? undefined : days[picked];
  const heading = label ?? `${total} contributions in ${days.length >= 365 ? "the last year" : `${days.length} days`}`;
  const readout = day
    ? `${day.count} ${day.count === 1 ? "contribution" : "contributions"} on ${dayFormat.format(new Date(day.date))}`
    : "Drag to rotate, scroll to zoom";

  React.useEffect(() => {
    pickedRef.current = picked;
    api.current?.pick(picked);
  }, [picked]);

  React.useEffect(() => {
    const cv = canvas.current;
    if (!cv || !days.length) return;
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ canvas: cv, antialias: true, alpha: true });
    } catch {
      setFailed(true);
      return;
    }
    renderer.shadowMap.enabled = true;
    const { cells, weeks, months } = layout(days);
    const left = -(weeks - 1) / 2;

    const scene = new THREE.Scene();
    const board = new THREE.Group();
    board.rotation.y = YAW;
    const [skyColor, bounce, ambient, sunlight] = theme.light;
    scene.add(board, new THREE.HemisphereLight(skyColor, bounce, ambient));
    const sun = new THREE.DirectionalLight(0xffffff, sunlight);
    sun.position.set(-18, 30, 16);
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 1024);
    Object.assign(sun.shadow.camera, { left: -36, right: 36, top: 18, bottom: -18, near: 1, far: 90 });
    sun.shadow.bias = -0.0005;
    scene.add(sun);

    const bounds = trayBounds(weeks);
    const tray = new THREE.Mesh(
      new RoundedBoxGeometry(bounds.x1 - bounds.x0, 0.6, bounds.z1 - bounds.z0, 3, 0.25),
      new THREE.MeshStandardMaterial({ map: groundTexture(theme.tray, theme.grain), roughness: 0.9 }),
    );
    tray.position.set((bounds.x0 + bounds.x1) / 2, -0.3, (bounds.z0 + bounds.z1) / 2);
    tray.receiveShadow = true;
    board.add(tray);

    const word = (text: string, x: number, z: number, w: number) => {
      const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: labelTexture(text, theme.ink), toneMapped: false }));
      sprite.position.set(x, 0.65, z);
      sprite.scale.set(w, w * 0.375, 1);
      board.add(sprite);
    };
    for (const [text, weekday] of [["MON", 1], ["WED", 3], ["FRI", 5]] as const) word(text, left - 1.8, weekday - 3, 2.4);
    months.forEach(({ week, text }) => word(text, left + week - 0.43 + 1.6, 5, 3.2));

    // Scenery is placed once the models arrive.
    let time: { value: number } | null = null;

    const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 1, 300);
    camera.position.set(0, Math.sin(ELEVATION) * 100, Math.cos(ELEVATION) * 100);
    camera.lookAt(0, 0, 0);
    camera.updateMatrixWorld();

    // The tray plus the tallest possible tile, so the view never jumps when data changes.
    board.updateMatrixWorld();
    const box = new THREE.Box2();
    for (const x of [bounds.x0, bounds.x1])
      for (const [y, z] of [[-0.6, bounds.z0], [-0.6, bounds.z1], [1.3, bounds.z1], [3.2, bounds.z0], [4, 3.4]]) {
        const p = new THREE.Vector3(x, y, z).applyMatrix4(board.matrixWorld).applyMatrix4(camera.matrixWorldInverse);
        box.expandByPoint(new THREE.Vector2(p.x, p.y));
      }
    const size = box.getSize(new THREE.Vector2());
    const middle = box.getCenter(new THREE.Vector2());
    const target = new THREE.Vector3(middle.x, middle.y, -100).applyMatrix4(camera.matrixWorld);
    camera.position.add(target);

    const controls = new OrbitControls(camera, cv);
    controls.target.copy(target);
    controls.enableDamping = !reduce;
    controls.zoomToCursor = true;
    // The view is wide and short, so the default speed spins it too far.
    controls.rotateSpeed = 0.5;
    controls.minZoom = 0.6;
    controls.maxZoom = 8;
    // Never dip under the tray.
    controls.maxPolarAngle = Math.PI * 0.47;
    controls.update();
    controls.saveState();

    const fit = () => {
      const { clientWidth: w, clientHeight: h } = cv;
      if (!w || !h) return;
      renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
      renderer.setSize(w, h, false);
      const half = (Math.max(size.x, size.y * (w / h)) / 2) * 1.02;
      camera.left = -half;
      camera.right = half;
      camera.top = half / (w / h);
      camera.bottom = -half / (w / h);
      camera.updateProjectionMatrix();
    };

    const members = theme.pieces.map((_, level) => cells.flatMap((cell, i) => (cell.level === level ? [i] : [])));
    let levels: (THREE.InstancedMesh | null)[] = [];
    const geometries = new Set<THREE.BufferGeometry>();
    const white = new THREE.Color("#ffffff");
    let raf = 0;
    let born = 0;
    let visible = false;
    let disposed = false;
    let selected = pickedRef.current;
    const lift = new Float32Array(days.length);
    const dummy = new THREE.Object3D();
    const color = new THREE.Color();

    const frame = (now: number) => {
      raf = 0;
      if (!visible) return;
      born ||= now;
      const age = (now - born) / 1000;
      let moving = false;
      levels.forEach((mesh, level) => {
        if (!mesh) return;
        const { scale, color: glaze } = theme.pieces[level];
        members[level].forEach((i, n) => {
          const cell = cells[i];
          // Columns rise oldest first; a picked piece floats up.
          const k = reduce ? 1 : clamp((age - cell.week * 0.014) / 0.5, 0, 1);
          const goal = i === selected ? 0.7 : 0;
          lift[i] = reduce ? goal : lift[i] + (goal - lift[i]) * 0.25;
          if (k < 1 || Math.abs(goal - lift[i]) > 0.005) moving = true;
          dummy.position.set(left + cell.week, lift[i], cell.weekday - 3);
          // Stones and animals sit a little differently; porcelain tiles stay square.
          const loose = variant !== "porcelain" && cell.level > 0;
          const size = loose ? 0.9 + hash(i, 7) * 0.18 : 1;
          dummy.rotation.y = loose ? (hash(i, 8) - 0.5) * (variant === "beach" ? 6 : 0.9) : 0;
          dummy.scale.set(scale[0] * size, Math.max(0.02, scale[1] * size * (1 - (1 - k) ** 3)), scale[2] * size);
          dummy.updateMatrix();
          mesh.setMatrixAt(n, dummy.matrix);
          color.set(glaze).offsetHSL(0, 0, variant === "porcelain" ? 0 : (hash(i, 9) - 0.5) * 0.07);
          if (i === selected) color.lerp(white, 0.45);
          mesh.setColorAt(n, color);
        });
        mesh.instanceMatrix.needsUpdate = true;
        mesh.instanceColor!.needsUpdate = true;
        mesh.boundingSphere = null;
      });
      if (time && !reduce) {
        time.value = now / 1000;
        moving = true;
      }
      // Carries the drag momentum on; fires "change" (and so another frame) until it settles.
      controls.update();
      renderer.render(scene, camera);
      if (moving) kick();
    };
    const kick = () => {
      raf ||= requestAnimationFrame(frame);
    };

    controls.addEventListener("change", kick);

    loadModel(src).then(
      (gltf) => {
        const found = new Map<string, THREE.BufferGeometry>();
        gltf.scene.traverse((o) => {
          if (!(o instanceof THREE.Mesh)) return;
          (o.material as THREE.Material).dispose();
          found.set(o.name, o.geometry);
          geometries.add(o.geometry);
        });
        if (disposed || theme.pieces.some((p) => !found.has(p.name))) {
          geometries.forEach((g) => g.dispose());
          if (!disposed) setFailed(true);
          return;
        }
        // The pieces sit side by side in the file; stand each one on the origin. A crown shares its
        // trunk's offset, so it stays on top of it.
        const offsets = new Map<string, [number, number, number]>();
        found.forEach((g, name) => {
          g.computeBoundingBox();
          const { min, max } = g.boundingBox!;
          offsets.set(name, [-(min.x + max.x) / 2, -min.y, -(min.z + max.z) / 2]);
        });
        const trunks: Record<string, string> = { palmleaves: "palmtrunk", treetop: "treetrunk" };
        found.forEach((g, name) => g.translate(...offsets.get(trunks[name] ?? name)!));
        time = addSetting(variant, board, weeks, (name, tint, x, z, scale = 1, turn = 0) => {
          const geometry = found.get(name);
          if (!geometry) return;
          const mesh = new THREE.Mesh(geometry, new THREE.MeshStandardMaterial({ color: tint, roughness: 0.8 }));
          mesh.position.set(x, 0, z);
          mesh.rotation.y = turn;
          mesh.scale.setScalar(scale);
          mesh.castShadow = true;
          mesh.receiveShadow = true;
          board.add(mesh);
        });
        levels = theme.pieces.map((p, level) => {
          if (!members[level].length) return null;
          const material = new THREE.MeshStandardMaterial({ roughness: variant === "porcelain" ? 0.35 : 0.75 });
          const mesh = new THREE.InstancedMesh(found.get(p.name)!, material, members[level].length);
          mesh.castShadow = true;
          mesh.receiveShadow = true;
          board.add(mesh);
          return mesh;
        });
        born = 0;
        kick();
      },
      () => !disposed && setFailed(true),
    );

    const ray = new THREE.Raycaster();
    api.current = {
      pick: (i) => {
        selected = i;
        kick();
      },
      at: (x, y) => {
        const meshes = levels.filter((m) => m !== null);
        const r = cv.getBoundingClientRect();
        ray.setFromCamera(new THREE.Vector2(((x - r.left) / r.width) * 2 - 1, -((y - r.top) / r.height) * 2 + 1), camera);
        const hit = ray.intersectObjects(meshes, false)[0];
        return hit ? members[levels.indexOf(hit.object as THREE.InstancedMesh)][hit.instanceId!] : null;
      },
      turn: (yaw, pitch) => {
        const arm = new THREE.Spherical().setFromVector3(camera.position.clone().sub(controls.target));
        arm.theta += yaw;
        arm.phi = clamp(arm.phi + pitch, 0.02, controls.maxPolarAngle);
        camera.position.setFromSpherical(arm).add(controls.target);
        controls.update();
        kick();
      },
      zoom: (factor) => {
        camera.zoom = clamp(camera.zoom * factor, controls.minZoom, controls.maxZoom);
        camera.updateProjectionMatrix();
        kick();
      },
      reset: () => {
        controls.reset();
        kick();
      },
    };

    // Sizing the canvas can change layout, so it waits a frame: doing it inside the observer
    // raises "ResizeObserver loop" errors.
    const resize = new ResizeObserver(() => {
      requestAnimationFrame(() => {
        if (disposed) return;
        fit();
        kick();
      });
    });
    resize.observe(cv);
    const seen = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible) kick();
    });
    seen.observe(cv);

    return () => {
      disposed = true;
      api.current = null;
      cancelAnimationFrame(raf);
      resize.disconnect();
      controls.dispose();
      seen.disconnect();
      board.traverse((o) => {
        if (!(o instanceof THREE.Mesh || o instanceof THREE.Sprite)) return;
        // Sprites share one geometry inside three, so only mesh geometry is ours to free.
        if (o instanceof THREE.Mesh) o.geometry.dispose();
        const material = o.material as THREE.MeshBasicMaterial;
        material.map?.dispose();
        material.dispose();
        if (o instanceof THREE.InstancedMesh) o.dispose();
      });
      geometries.forEach((g) => g.dispose());
      sun.shadow.dispose();
      renderer.dispose();
    };
  }, [days, src, reduce, variant, theme]);

  return (
    <div
      // Each world brings its own colours, and keeps them in light and dark themes.
      style={{ backgroundColor: theme.background, color: theme.text, ...style }}
      className={cn("w-full overflow-hidden rounded-2xl border border-black/10", className)}
      {...props}
    >
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 px-5 pt-4">
        <p className="text-base font-semibold tracking-tight tabular-nums">{heading}</p>
        <div className="flex items-center gap-3">
          <p className="text-xs tabular-nums opacity-80">{readout}</p>
          <button
            type="button"
            onClick={() => api.current?.reset()}
            className="rounded-md border border-current/25 px-2.5 py-1 text-xs font-medium outline-none hover:bg-current/10 focus-visible:ring-2 focus-visible:ring-ring"
          >
            Reset view
          </button>
        </div>
      </div>
      <dl className="grid grid-cols-2 gap-x-4 gap-y-2 px-5 pt-3 sm:flex sm:gap-x-8">
        {[
          ["Current streak", `${current} ${current === 1 ? "day" : "days"}`],
          ["Longest streak", `${longest} ${longest === 1 ? "day" : "days"}`],
          ["Busiest day", best ? `${best.count} on ${shortFormat.format(new Date(best.date))}` : "None yet"],
          ["Active days", `${days.filter((d) => d.count).length} of ${days.length}`],
        ].map(([term, value]) => (
          <div key={term}>
            <dt className="text-[11px] uppercase tracking-wider opacity-75">{term}</dt>
            <dd className="text-sm font-semibold tabular-nums">{value}</dd>
          </div>
        ))}
      </dl>
      {failed ? (
        <p className="px-5 py-10 text-sm opacity-80">The 3D view could not load.</p>
      ) : (
        <div
          role="slider"
          tabIndex={0}
          aria-label={`${heading}. Arrow keys pick a day, Shift with arrows rotates, plus and minus zoom, 0 resets.`}
          aria-valuemin={1}
          aria-valuemax={days.length}
          aria-valuenow={(picked ?? days.length - 1) + 1}
          aria-valuetext={day ? readout : heading}
          onBlur={() => setPicked(null)}
          onKeyDown={(e) => {
            const last = days.length - 1;
            const from = picked ?? last;
            const turn = { ArrowLeft: [-0.15, 0], ArrowRight: [0.15, 0], ArrowUp: [0, -0.1], ArrowDown: [0, 0.1] }[e.key];
            // Left and right move by a week, up and down by a day, matching the grid.
            const to = { ArrowLeft: from - 7, ArrowRight: from + 7, ArrowUp: from - 1, ArrowDown: from + 1, Home: 0, End: last }[e.key];
            if (e.shiftKey && turn) api.current?.turn(turn[0], turn[1]);
            else if (to !== undefined) setPicked(clamp(to, 0, last));
            else if (e.key === "+" || e.key === "=") api.current?.zoom(1.25);
            else if (e.key === "-") api.current?.zoom(0.8);
            else if (e.key === "0") api.current?.reset();
            else if (e.key === "Escape") return setPicked(null);
            else return;
            e.preventDefault();
          }}
          className="outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
        >
          <canvas
            ref={canvas}
            aria-hidden
            className="block aspect-[12/5] max-h-[70vh] w-full cursor-grab active:cursor-grabbing"
            onPointerDown={(e) => (press.current = { x: e.clientX, y: e.clientY })}
            onPointerMove={(e) => {
              if (!e.buttons) setPicked(api.current?.at(e.clientX, e.clientY) ?? null);
            }}
            onPointerUp={(e) => {
              // A tap or click picks a tile; a drag only moves the view.
              if (Math.hypot(e.clientX - press.current.x, e.clientY - press.current.y) < 5)
                setPicked(api.current?.at(e.clientX, e.clientY) ?? null);
            }}
            onPointerLeave={(e) => e.pointerType === "mouse" && setPicked(null)}
          />
        </div>
      )}
      <div className="flex flex-wrap items-center justify-between gap-2 px-5 pb-3 text-xs">
        <p className="opacity-80">{theme.legend}</p>
        <p className="flex items-center gap-1.5">
          Less
          {theme.pieces.map((p, i) => (
            <span key={i} aria-hidden className="size-3 rounded-[3px] border border-black/15" style={{ backgroundColor: p.color }} />
          ))}
          More
        </p>
      </div>
    </div>
  );
}
