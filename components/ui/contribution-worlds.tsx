"use client";

// Contribution Worlds by @anasaran05 · https://21st.dev/@anasaran05/components/contribution-worlds
// Refined for single-renderer lifetime, smooth variant transitions, wheel/touch safety,
// on-demand rendering, and full Strict Mode disposal.

import * as React from "react";
import { useReducedMotion } from "motion/react";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { cn } from "@/lib/utils";
import {
  type ContributionDay,
  buildWeekColumns,
  formatContributionCount,
  formatContributionDate,
  formatShortDate,
  summariseContributions,
} from "@/lib/github-calendar-core";

import {
  CONTRIBUTION_WORLD_META,
  type ContributionVariant,
  type ContributionWorldsApi,
  type FocusWeekWindow,
  type WorldThemeMeta,
} from "@/lib/contribution-world-meta";

export {
  CONTRIBUTION_WORLD_META,
  type ContributionVariant,
  type ContributionWorldsApi,
  type FocusWeekWindow,
  type WorldThemeMeta,
};

interface Piece {
  name: string;
  scale: [number, number, number];
  color: string;
}

interface InternalTheme {
  background: string;
  text: string;
  mutedText: string;
  border: string;
  tray: string;
  ink: string;
  light: [number, number, number, number];
  pieces: Piece[];
  legend: string;
  grain: { flecks: string[]; ripples?: string };
}

const THEMES: Record<ContributionVariant, InternalTheme> = {
  porcelain: {
    background: "#0d1117",
    text: "#f5f7fb",
    mutedText: "rgba(226, 232, 245, 0.78)",
    border: "rgba(255, 255, 255, 0.12)",
    tray: "#2b303d",
    ink: "#ccd4e6",
    light: [0xffffff, 0x2a3348, 1.9, 1.7],
    pieces: [
      { name: "tile", scale: [1, 0.35, 1], color: "#bcb8ab" },
      { name: "tile", scale: [1, 1.2, 1], color: "#9ec2ed" },
      { name: "tile", scale: [1, 2.1, 1], color: "#6194e6" },
      { name: "tile", scale: [1, 3, 1], color: "#366bd6" },
      { name: "tile", scale: [1, 4, 1], color: "#1c42b3" },
    ],
    legend: "Taller, deeper blue means busier",
    grain: { flecks: ["#343a49", "#232834", "#3b4254"] },
  },
  beach: {
    background: "#cfe5e6",
    text: "#123a40",
    mutedText: "rgba(18, 58, 64, 0.78)",
    border: "rgba(18, 58, 64, 0.14)",
    tray: "#dcc59c",
    ink: "#6b5332",
    light: [0xffffff, 0xc2a273, 1.8, 1.8],
    pieces: [
      { name: "tile", scale: [1, 0.08, 1], color: "#c9ae81" },
      { name: "cairn1", scale: [1.1, 2, 1.1], color: "#f7f1e4" },
      { name: "cairn2", scale: [1.15, 2, 1.15], color: "#cdbfa8" },
      { name: "cairn3", scale: [1.22, 2.2, 1.22], color: "#a8917a" },
      { name: "cairn4", scale: [1.3, 2.6, 1.3], color: "#83695a" },
    ],
    legend: "More stacked stones means busier",
    grain: {
      flecks: ["#ecd9b3", "#c7ac7c", "#fbf0d6", "#b39a6e"],
      ripples: "rgba(150,118,70,0.16)",
    },
  },
  zoo: {
    background: "#ece3cd",
    text: "#2f2a1d",
    mutedText: "rgba(47, 42, 29, 0.78)",
    border: "rgba(47, 42, 29, 0.14)",
    tray: "#7d9360",
    ink: "#fbf5e2",
    light: [0xffffff, 0x8a7a55, 1.8, 1.7],
    pieces: [
      { name: "tile", scale: [1, 0.08, 1], color: "#93a874" },
      { name: "tortoise", scale: [1.1, 1.5, 1.2], color: "#5c5a2c" },
      { name: "penguin", scale: [1.2, 1.3, 1.2], color: "#2e3846" },
      { name: "elephant", scale: [0.95, 1.4, 1.1], color: "#8b8f9c" },
      { name: "giraffe", scale: [1, 1.05, 1.3], color: "#d99a35" },
    ],
    legend: "Tortoise, penguin, elephant, giraffe: quiet to busiest",
    grain: { flecks: ["#93a96f", "#667a4a", "#a3b57c", "#5f7246"] },
  },
};

const VERTEX =
  "varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }";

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

const MONTHS = ["JAN", "FEB", "MAR", "APR", "MAY", "JUN", "JUL", "AUG", "SEP", "OCT", "NOV", "DEC"];
const ELEVATION = THREE.MathUtils.degToRad(34);
const YAW = THREE.MathUtils.degToRad(9);
const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v));
const easeOutCubic = (t: number) => 1 - (1 - t) ** 3;
const easeInCubic = (t: number) => t * t * t;

function hash(i: number, salt: number) {
  let n = Math.imul(i + 1, 374761393) + Math.imul(salt, 668265263);
  n = Math.imul(n ^ (n >>> 13), 1274126177);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967295;
}

function groundTexture(base: string, { flecks, ripples }: InternalTheme["grain"]) {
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
      for (let x = 0; x <= 2048; x += 16) {
        c.lineTo(x, y + Math.sin(x * 0.02 + y) * 5 + Math.sin(x * 0.007) * 7);
      }
      c.stroke();
    }
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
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

function trayBounds(weeks: number) {
  return { x0: -(weeks - 1) / 2 - 3.6, x1: (weeks - 1) / 2 + 2.4, z0: -5.6, z1: 6.5 };
}

function layoutDays(days: ContributionDay[]) {
  const { weeks, cells: rawCells } = buildWeekColumns(days);
  const cells = rawCells.map((c) => ({ week: c.week, weekday: c.weekday, level: c.day.level }));
  const months: { week: number; text: string }[] = [];
  days.forEach((d, i) => {
    const text = MONTHS[Number(d.date.slice(5, 7)) - 1];
    if (cells[i].weekday === 0 || i === 0) {
      if (months.at(-1)?.text !== text) months.push({ week: cells[i].week, text });
    }
  });
  if (months.length > 1 && months[1].week - months[0].week < 4) months.shift();
  if (months.length > 1 && weeks - months[months.length - 1].week < 2) months.pop();
  return { cells, weeks: Math.max(1, weeks), months };
}

type PlaceFn = (
  name: string,
  color: string,
  x: number,
  z: number,
  scale?: number,
  turn?: number
) => void;

function addSetting(
  variant: ContributionVariant,
  parent: THREE.Group,
  weeks: number,
  place: PlaceFn,
  ownedGeometries: THREE.BufferGeometry[],
  ownedMaterials: THREE.Material[]
): { value: number } | null {
  const { x0, x1, z0 } = trayBounds(weeks);
  const width = x1 - x0;
  const middle = (x0 + x1) / 2;

  const bar = (
    color: string,
    w: number,
    h: number,
    d: number,
    x: number,
    y: number,
    z: number,
    metal = 0
  ) => {
    const geo = new THREE.BoxGeometry(w, h, d);
    const mat = new THREE.MeshStandardMaterial({
      color,
      metalness: metal,
      roughness: metal ? 0.35 : 0.85,
    });
    ownedGeometries.push(geo);
    ownedMaterials.push(mat);
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    parent.add(mesh);
  };

  const strip = (
    count: number,
    salt: number,
    z: number,
    spread: number,
    put: (x: number, z: number, i: number) => void
  ) => {
    for (let i = 0; i < count; i++) {
      put(
        x0 + 1 + ((width - 2) * (i + 0.2 + hash(i, salt) * 0.6)) / count,
        z + (hash(i, salt + 1) - 0.5) * spread,
        i
      );
    }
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
      place(
        star ? "starfish" : "shell",
        star ? "#d9714a" : i % 2 ? "#f6e3d3" : "#e9b9a8",
        x,
        z,
        0.75 + hash(i, 23) * 0.45,
        hash(i, 24) * Math.PI * 2
      );
    });
    strip(5, 31, -4.1, 0.3, (x, z, i) =>
      place("driftwood", "#a08a6c", x, z, 0.8, hash(i, 33) - 0.5)
    );
    strip(22, 41, -5.1, 0.7, (x, z, i) =>
      place("cairn1", i % 2 ? "#d9d0bf" : "#a89d8a", x, z, 0.3 + hash(i, 43) * 0.35, hash(i, 44) * 6)
    );

    const time = { value: 0 };
    const sea = new THREE.PlaneGeometry(width, 5);
    sea.rotateX(-Math.PI / 2);
    const seaMat = new THREE.ShaderMaterial({
      uniforms: { t: time },
      vertexShader: VERTEX,
      fragmentShader: TIDE,
      transparent: true,
      depthWrite: false,
    });
    ownedGeometries.push(sea);
    ownedMaterials.push(seaMat);
    const mesh = new THREE.Mesh(sea, seaMat);
    mesh.position.set(middle, -0.3, z0 - 2.1);
    parent.add(mesh);
    return time;
  }

  if (variant === "zoo") {
    for (const y of [0.45, 0.85]) {
      bar("#8a6a45", width - 0.5, 0.12, 0.12, middle, y, -4.1);
      for (const x of [x0 + 0.25, x1 - 0.25]) bar("#8a6a45", 0.12, 0.12, 10.3, x, y, 1.05);
    }
    for (let i = 0; i <= 22; i++) {
      bar("#8a6a45", 0.22, 1.1, 0.22, x0 + 0.25 + ((width - 0.5) * i) / 22, 0.55, -4.1);
    }
    for (let z = -2.05; z <= 6.2; z += 2.06) {
      for (const x of [x0 + 0.25, x1 - 0.25]) bar("#8a6a45", 0.22, 1.1, 0.22, x, 0.55, z);
    }
    strip(11, 51, -4.95, 0.4, (x, z, i) => {
      const scale = 0.7 + hash(i, 53) * 0.5;
      place("treetrunk", "#76553a", x, z, scale);
      place("treetop", ["#4f7a43", "#6d9150", "#416b42"][i % 3], x, z, scale, hash(i, 54) * 6);
    });
    strip(14, 61, 6, 0.4, (x, z, i) =>
      place("cairn1", "#9b978c", x, z, 0.3 + hash(i, 63) * 0.4, hash(i, 64) * 6)
    );
    const pondGeo = new THREE.CircleGeometry(1, 40);
    const pondMat = new THREE.MeshStandardMaterial({ color: "#5f9aa8", roughness: 0.2 });
    ownedGeometries.push(pondGeo);
    ownedMaterials.push(pondMat);
    const pond = new THREE.Mesh(pondGeo, pondMat);
    pond.rotation.x = -Math.PI / 2;
    pond.scale.set(1.5, 0.9, 1);
    pond.position.set(x0 + 2.2, 0.02, 4.6);
    parent.add(pond);
    return null;
  }

  // Porcelain: fine brass inlay framing the year.
  const half = (weeks - 1) / 2 + 0.8;
  for (const z of [-3.85, 3.85]) bar("#b9934c", half * 2, 0.06, 0.09, 0, 0.02, z, 0.6);
  for (const x of [-half, half]) bar("#b9934c", 0.09, 0.06, 7.79, x, 0.02, 0, 0.6);
  return null;
}

interface VariantBundle {
  variant: ContributionVariant;
  group: THREE.Group;
  levels: (THREE.InstancedMesh | null)[];
  members: number[][];
  tideTime: { value: number } | null;
  ownedGeometries: THREE.BufferGeometry[];
  ownedMaterials: THREE.Material[];
  ownedTextures: THREE.Texture[];
  dispose: () => void;
}

/** Module-level ref-counted GLB geometry loader cache per src URL (never mutates shared originals). */
const modelCache = new Map<string, Promise<Map<string, THREE.BufferGeometry>>>();

function loadNormalizedGeometries(src: string): Promise<Map<string, THREE.BufferGeometry>> {
  const existing = modelCache.get(src);
  if (existing) return existing;

  const promise = new GLTFLoader().loadAsync(src).then(
    (gltf) => {
      const raw = new Map<string, THREE.BufferGeometry>();
      gltf.scene.traverse((o) => {
        if (!(o instanceof THREE.Mesh)) return;
        const mat = o.material;
        if (Array.isArray(mat)) mat.forEach((m) => m.dispose());
        else if (mat) mat.dispose();
        raw.set(o.name, o.geometry);
      });

      const offsets = new Map<string, [number, number, number]>();
      raw.forEach((g, name) => {
        g.computeBoundingBox();
        const { min, max } = g.boundingBox!;
        offsets.set(name, [-(min.x + max.x) / 2, -min.y, -(min.z + max.z) / 2]);
      });

      const trunks: Record<string, string> = { palmleaves: "palmtrunk", treetop: "treetrunk" };
      const normalized = new Map<string, THREE.BufferGeometry>();
      raw.forEach((g, name) => {
        // Clone once before translating so originals are never shifted twice.
        const cloned = g.clone();
        const [ox, oy, oz] = offsets.get(trunks[name] ?? name)!;
        cloned.translate(ox, oy, oz);
        cloned.computeBoundingBox();
        cloned.computeBoundingSphere();
        normalized.set(name, cloned);
        g.dispose();
      });

      return normalized;
    },
    (err) => {
      // Allow retry if network recovered later.
      modelCache.delete(src);
      throw err;
    }
  );

  modelCache.set(src, promise);
  return promise;
}

export interface ContributionWorldsProps
  extends Omit<React.HTMLAttributes<HTMLDivElement>, "children"> {
  /** Consecutive UTC days, oldest first. */
  days: ContributionDay[];
  /** URL of the GLB model file (defaults to /models/contribution-worlds.glb). */
  src?: string;
  /** Heading for standalone mode. */
  label?: string;
  /** Active world theme. Defaults to porcelain. */
  variant?: ContributionVariant;
  /** Controlled selected day index (or null). */
  selectedIndex?: number | null;
  /** Callback when a day is clicked/tapped, cleared, or moved by keyboard. */
  onSelectIndex?: (index: number | null) => void;
  /** Callback when a day is hovered (pointer only; does not mutate aria-live). */
  onHoverIndex?: (index: number | null) => void;
  /** Enable full direct drag/pinch/pan interaction (false on mobile preview so vertical swipes scroll page). */
  interactive?: boolean;
  /** Hide built-in header, stats, readout and legend when embedded inside a section wrapper. */
  hideChrome?: boolean;
  /** Expose zoom, rotate, reset, and week-window controls to parent. */
  apiRef?: React.MutableRefObject<ContributionWorldsApi | null>;
  /** Called if WebGL or GLB fails so parent can render a usable 2D calendar fallback. */
  onFallback?: (reason: string) => void;
  /** Called once the first GLB world is ready to display. */
  onReady?: () => void;
  /** Optional canvas wrapper height class. */
  canvasClassName?: string;
  /** Optional recent-weeks camera focus window. */
  focusWindow?: FocusWeekWindow | null;
}

/**
 * Interactive 3D year-of-contributions board with Porcelain, Beach, and Zoo worlds.
 * Uses a single persistent WebGLRenderer, camera, and OrbitControls across theme switches.
 */
export function ContributionWorlds({
  days,
  src = "/models/contribution-worlds.glb",
  label,
  variant = "porcelain",
  selectedIndex,
  onSelectIndex,
  onHoverIndex,
  interactive = true,
  hideChrome = false,
  apiRef,
  onFallback,
  onReady,
  className,
  canvasClassName,
  focusWindow = null,
  style,
  ...props
}: ContributionWorldsProps) {
  const reduce = !!useReducedMotion();
  const hostRef = React.useRef<HTMLDivElement>(null);
  const canvasRef = React.useRef<HTMLCanvasElement>(null);

  const [internalPicked, setInternalPicked] = React.useState<number | null>(null);
  const [hovered, setHovered] = React.useState<number | null>(null);
  const [failed, setFailed] = React.useState<string | null>(null);

  const isControlled = selectedIndex !== undefined;
  const activePicked = isControlled ? selectedIndex : internalPicked;
  const displayIndex = hovered ?? activePicked;

  const setPickedSafe = React.useCallback(
    (idx: number | null) => {
      if (!isControlled) setInternalPicked(idx);
      onSelectIndex?.(idx);
    },
    [isControlled, onSelectIndex]
  );

  const setHoverSafe = React.useCallback(
    (idx: number | null) => {
      setHovered(idx);
      onHoverIndex?.(idx);
    },
    [onHoverIndex]
  );

  // Refs synced without recreating the WebGL renderer.
  const variantRef = React.useRef<ContributionVariant>(variant);
  const reduceRef = React.useRef(reduce);
  const interactiveRef = React.useRef(interactive);
  const selectedRef = React.useRef<number | null>(activePicked);
  const hoveredRef = React.useRef<number | null>(hovered);
  const focusWindowRef = React.useRef<FocusWeekWindow | null>(focusWindow);
  const onFallbackRef = React.useRef(onFallback);
  const onReadyRef = React.useRef(onReady);
  const pressRef = React.useRef<{ x: number; y: number; down: boolean }>({ x: 0, y: 0, down: false });
  const pendingPointerRef = React.useRef<{ x: number; y: number } | null>(null);
  const pendingTapRef = React.useRef<{ x: number; y: number } | null>(null);
  const setPickedSafeRef = React.useRef(setPickedSafe);
  const setHoverSafeRef = React.useRef(setHoverSafe);
  setPickedSafeRef.current = setPickedSafe;
  setHoverSafeRef.current = setHoverSafe;
  const internalControlRef = React.useRef<{
    requestVariant: (v: ContributionVariant) => void;
    syncSelection: () => void;
    syncInteractive: (enabled: boolean) => void;
    syncFocusWindow: (win: FocusWeekWindow | null) => void;
    kick: () => void;
  } | null>(null);

  variantRef.current = variant;
  reduceRef.current = reduce;
  interactiveRef.current = interactive;
  selectedRef.current = activePicked;
  hoveredRef.current = hovered;
  focusWindowRef.current = focusWindow;
  onFallbackRef.current = onFallback;
  onReadyRef.current = onReady;

  React.useEffect(() => {
    internalControlRef.current?.syncSelection();
  }, [activePicked, hovered]);

  React.useEffect(() => {
    internalControlRef.current?.requestVariant(variant);
  }, [variant]);

  React.useEffect(() => {
    internalControlRef.current?.syncInteractive(interactive);
  }, [interactive]);

  React.useEffect(() => {
    internalControlRef.current?.syncFocusWindow(focusWindow);
  }, [focusWindow]);

  React.useEffect(() => {
    const cv = canvasRef.current;
    const host = hostRef.current;
    if (!cv || !host || !days.length) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        canvas: cv,
        antialias: true,
        alpha: true,
        powerPreference: "high-performance",
      });
    } catch {
      const reason = "WebGL unavailable";
      setFailed(reason);
      onFallbackRef.current?.(reason);
      return;
    }

    const isLowPower =
      window.innerWidth < 768 ||
      ((navigator as Navigator & { deviceMemory?: number }).deviceMemory ?? 8) <= 4;
    const maxDpr = isLowPower ? 1.5 : 2;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = isLowPower ? THREE.BasicShadowMap : THREE.PCFSoftShadowMap;

    const { cells, weeks, months } = layoutDays(days);
    const left = -(weeks - 1) / 2;
    const bounds = trayBounds(weeks);

    const scene = new THREE.Scene();
    const board = new THREE.Group();
    board.rotation.y = YAW;
    scene.add(board);

    const initialTheme = THEMES[variantRef.current];
    const hemi = new THREE.HemisphereLight(
      initialTheme.light[0],
      initialTheme.light[1],
      initialTheme.light[2]
    );
    const sun = new THREE.DirectionalLight(0xffffff, initialTheme.light[3]);
    sun.position.set(-18, 30, 16);
    sun.castShadow = true;
    sun.shadow.mapSize.set(isLowPower ? 1024 : 2048, isLowPower ? 512 : 1024);
    Object.assign(sun.shadow.camera, {
      left: -38,
      right: 38,
      top: 18,
      bottom: -18,
      near: 1,
      far: 90,
    });
    sun.shadow.bias = -0.0005;
    scene.add(hemi, sun);

    const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 1, 300);
    camera.position.set(0, Math.sin(ELEVATION) * 100, Math.cos(ELEVATION) * 100);
    camera.lookAt(0, 0, 0);
    camera.updateMatrixWorld();

    // Measure full board bounding box including tall pieces, trees & margins.
    board.updateMatrixWorld();
    const fullBox = new THREE.Box2();
    for (const x of [bounds.x0 - 0.8, bounds.x1 + 0.8]) {
      for (const [y, z] of [
        [-0.7, bounds.z0 - 0.6],
        [-0.7, bounds.z1 + 0.5],
        [1.4, bounds.z1 + 0.5],
        [3.8, bounds.z0 - 0.6],
        [4.5, 3.6],
      ]) {
        const p = new THREE.Vector3(x, y, z)
          .applyMatrix4(board.matrixWorld)
          .applyMatrix4(camera.matrixWorldInverse);
        fullBox.expandByPoint(new THREE.Vector2(p.x, p.y));
      }
    }
    const fullSize = fullBox.getSize(new THREE.Vector2());
    const fullMiddle = fullBox.getCenter(new THREE.Vector2());
    const defaultTarget = new THREE.Vector3(fullMiddle.x, fullMiddle.y, -100).applyMatrix4(
      camera.matrixWorld
    );
    const defaultCameraPos = new THREE.Vector3(
      defaultTarget.x,
      Math.sin(ELEVATION) * 100 + defaultTarget.y,
      Math.cos(ELEVATION) * 100 + defaultTarget.z
    );
    camera.position.copy(defaultCameraPos);

    const controls = new OrbitControls(camera, cv);
    controls.target.copy(defaultTarget);
    controls.enableDamping = !reduceRef.current;
    controls.dampingFactor = 0.08;
    controls.zoomToCursor = true;
    controls.rotateSpeed = 0.5;
    controls.minZoom = 0.6;
    controls.maxZoom = 8;
    controls.maxPolarAngle = Math.PI * 0.47;
    controls.enablePan = false;
    controls.update();
    controls.saveState();

    // Gate OrbitControls' internal wheel listener so ordinary page scrolling is NEVER blocked.
    const gateWheel = (e: WheelEvent) => {
      if (!interactiveRef.current) {
        e.stopImmediatePropagation();
        return;
      }
      // Allow zoom only when modifier is held (Ctrl/Meta/Shift) or pinch gesture.
      if (!e.ctrlKey && !e.metaKey && !e.shiftKey) {
        e.stopImmediatePropagation();
      }
    };
    cv.addEventListener("wheel", gateWheel, { capture: true, passive: true });

    const applyInteractive = (enabled: boolean) => {
      controls.enableRotate = enabled;
      controls.enableZoom = enabled;
      controls.enablePan = enabled;
      cv.style.touchAction = enabled ? "none" : "pan-y";
    };
    applyInteractive(interactiveRef.current);

    let fitSize = fullSize.clone();
    let fitTarget = defaultTarget.clone();
    let viewW = 1;
    let viewH = 1;

    const computeFitForWindow = (win: FocusWeekWindow | null) => {
      if (!win) {
        fitSize = fullSize.clone();
        fitTarget = defaultTarget.clone();
        return;
      }
      const startX = left + Math.max(0, win.startWeek) - 1.4;
      const endX = left + Math.min(weeks - 1, win.startWeek + win.count - 1) + 1.4;
      const subBox = new THREE.Box2();
      for (const x of [startX, endX]) {
        for (const [y, z] of [
          [-0.6, -4.4],
          [-0.6, 5.6],
          [3.6, -4.4],
          [4.2, 3.5],
        ]) {
          const p = new THREE.Vector3(x, y, z)
            .applyMatrix4(board.matrixWorld)
            .applyMatrix4(camera.matrixWorldInverse);
          subBox.expandByPoint(new THREE.Vector2(p.x, p.y));
        }
      }
      fitSize = subBox.getSize(new THREE.Vector2());
      const subMid = subBox.getCenter(new THREE.Vector2());
      fitTarget = new THREE.Vector3(subMid.x, subMid.y, -100).applyMatrix4(camera.matrixWorld);
    };

    const applyCameraFrustum = () => {
      if (!viewW || !viewH) return;
      const aspect = viewW / viewH;
      const half = (Math.max(fitSize.x, fitSize.y * aspect) / 2) * 1.04;
      camera.left = -half;
      camera.right = half;
      camera.top = half / aspect;
      camera.bottom = -half / aspect;
      camera.updateProjectionMatrix();
    };

    const fit = () => {
      const w = cv.clientWidth;
      const h = cv.clientHeight;
      if (!w || !h) return;
      viewW = w;
      viewH = h;
      renderer.setPixelRatio(Math.min(maxDpr, window.devicePixelRatio || 1));
      renderer.setSize(w, h, false);
      applyCameraFrustum();
    };

    // Animation & transition state.
    let disposed = false;
    let visible = false;
    let pageVisible = !document.hidden;
    let raf = 0;
    let entranceStart = 0;
    let entranceDone = false;
    let loadedGeometries: Map<string, THREE.BufferGeometry> | null = null;
    const bundleCache = new Map<ContributionVariant, VariantBundle>();

    let activeBundle: VariantBundle | null = null;
    let pendingVariant: ContributionVariant | null = null;
    let transitionPhase: "idle" | "out" | "in" = "idle";
    let transitionStart = 0;
    const TRANSITION_OUT_MS = 175;
    const TRANSITION_IN_MS = 235;

    // Smooth camera reset / focus lerp.
    let camAnim: {
      start: number;
      dur: number;
      fromPos: THREE.Vector3;
      toPos: THREE.Vector3;
      fromTarget: THREE.Vector3;
      toTarget: THREE.Vector3;
      fromZoom: number;
      toZoom: number;
    } | null = null;

    const lift = new Float32Array(days.length);
    const dummy = new THREE.Object3D();
    const color = new THREE.Color();
    const white = new THREE.Color("#ffffff");
    const ray = new THREE.Raycaster();
    let staticMatricesValid = false;

    const buildBundle = (v: ContributionVariant, geometries: Map<string, THREE.BufferGeometry>): VariantBundle => {
      const cached = bundleCache.get(v);
      if (cached) return cached;

      const theme = THEMES[v];
      const group = new THREE.Group();
      const ownedGeometries: THREE.BufferGeometry[] = [];
      const ownedMaterials: THREE.Material[] = [];
      const ownedTextures: THREE.Texture[] = [];

      // Tray base
      const trayGeo = new RoundedBoxGeometry(
        bounds.x1 - bounds.x0,
        0.6,
        bounds.z1 - bounds.z0,
        3,
        0.25
      );
      const trayTex = groundTexture(theme.tray, theme.grain);
      const trayMat = new THREE.MeshStandardMaterial({ map: trayTex, roughness: 0.9 });
      ownedGeometries.push(trayGeo);
      ownedMaterials.push(trayMat);
      ownedTextures.push(trayTex);
      const tray = new THREE.Mesh(trayGeo, trayMat);
      tray.position.set((bounds.x0 + bounds.x1) / 2, -0.3, (bounds.z0 + bounds.z1) / 2);
      tray.receiveShadow = true;
      group.add(tray);

      // Month & weekday labels
      const addWord = (text: string, x: number, z: number, w: number) => {
        const tex = labelTexture(text, theme.ink);
        const mat = new THREE.SpriteMaterial({ map: tex, toneMapped: false });
        ownedTextures.push(tex);
        ownedMaterials.push(mat);
        const sprite = new THREE.Sprite(mat);
        sprite.position.set(x, 0.65, z);
        sprite.scale.set(w, w * 0.375, 1);
        group.add(sprite);
      };
      for (const [text, weekday] of [
        ["MON", 1],
        ["WED", 3],
        ["FRI", 5],
      ] as const) {
        addWord(text, left - 1.8, weekday - 3, 2.4);
      }
      months.forEach(({ week, text }) => addWord(text, left + week - 0.43 + 1.6, 5, 3.2));

      // World scenery (excluded from raycast hit testing).
      const tideTime = addSetting(
        v,
        group,
        weeks,
        (name, tint, x, z, scale = 1, turn = 0) => {
          const geo = geometries.get(name);
          if (!geo) return;
          const mat = new THREE.MeshStandardMaterial({ color: tint, roughness: 0.8 });
          ownedMaterials.push(mat);
          const mesh = new THREE.Mesh(geo, mat);
          mesh.position.set(x, 0, z);
          mesh.rotation.y = turn;
          mesh.scale.setScalar(scale);
          mesh.castShadow = true;
          mesh.receiveShadow = true;
          group.add(mesh);
        },
        ownedGeometries,
        ownedMaterials
      );

      // Instanced data pieces per level
      const members = theme.pieces.map((_, level) =>
        cells.flatMap((cell, i) => (cell.level === level ? [i] : []))
      );
      const levels = theme.pieces.map((p, level) => {
        if (!members[level].length) return null;
        const geo = geometries.get(p.name);
        if (!geo) return null;
        const mat = new THREE.MeshStandardMaterial({
          roughness: v === "porcelain" ? 0.35 : 0.75,
        });
        ownedMaterials.push(mat);
        const mesh = new THREE.InstancedMesh(geo, mat, members[level].length);
        mesh.castShadow = true;
        mesh.receiveShadow = true;
        group.add(mesh);
        return mesh;
      });

      const bundle: VariantBundle = {
        variant: v,
        group,
        levels,
        members,
        tideTime,
        ownedGeometries,
        ownedMaterials,
        ownedTextures,
        dispose: () => {
          ownedGeometries.forEach((g) => g.dispose());
          ownedMaterials.forEach((m) => m.dispose());
          ownedTextures.forEach((t) => t.dispose());
          levels.forEach((m) => m?.dispose());
        },
      };

      bundleCache.set(v, bundle);
      return bundle;
    };

    const applyLightingForVariant = (v: ContributionVariant) => {
      const [skyColor, bounce, ambient, sunlight] = THEMES[v].light;
      hemi.color.setHex(skyColor);
      hemi.groundColor.setHex(bounce);
      hemi.intensity = ambient;
      sun.intensity = sunlight;
    };

    const updateInstances = (bundle: VariantBundle, now: number, globalScaleY: number): boolean => {
      const theme = THEMES[bundle.variant];
      const highlightIdx = hoveredRef.current ?? selectedRef.current;
      const age = entranceDone || reduceRef.current ? 10 : (now - entranceStart) / 1000;
      let stillMoving = false;
      let anyEntranceActive = false;

      bundle.levels.forEach((mesh, level) => {
        if (!mesh) return;
        const { scale, color: glaze } = theme.pieces[level];
        bundle.members[level].forEach((i, n) => {
          const cell = cells[i];
          const k =
            reduceRef.current || entranceDone
              ? 1
              : clamp((age - cell.week * 0.0125) / 0.48, 0, 1);
          if (k < 1) {
            anyEntranceActive = true;
            stillMoving = true;
          }

          const goal = i === highlightIdx ? 0.65 : 0;
          if (reduceRef.current) {
            lift[i] = goal;
          } else {
            const delta = goal - lift[i];
            if (Math.abs(delta) > 0.004) {
              lift[i] += delta * 0.24;
              stillMoving = true;
            } else {
              lift[i] = goal;
            }
          }

          dummy.position.set(left + cell.week, lift[i], cell.weekday - 3);
          const loose = bundle.variant !== "porcelain" && cell.level > 0;
          const sz = loose ? 0.9 + hash(i, 7) * 0.18 : 1;
          dummy.rotation.y = loose
            ? (hash(i, 8) - 0.5) * (bundle.variant === "beach" ? 6 : 0.9)
            : 0;
          const hFactor = easeOutCubic(k) * globalScaleY;
          dummy.scale.set(
            scale[0] * sz,
            Math.max(0.02, scale[1] * sz * hFactor),
            scale[2] * sz
          );
          dummy.updateMatrix();
          mesh.setMatrixAt(n, dummy.matrix);

          color
            .set(glaze)
            .offsetHSL(0, 0, bundle.variant === "porcelain" ? 0 : (hash(i, 9) - 0.5) * 0.07);
          if (i === highlightIdx) color.lerp(white, 0.42);
          mesh.setColorAt(n, color);
        });
        mesh.instanceMatrix.needsUpdate = true;
        if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
        mesh.boundingSphere = null;
      });

      if (!anyEntranceActive && !entranceDone) entranceDone = true;
      return stillMoving;
    };

    const pickAt = (x: number, y: number): number | null => {
      if (!activeBundle) return null;
      const meshes = activeBundle.levels.filter((m): m is THREE.InstancedMesh => m !== null);
      if (!meshes.length) return null;
      const r = cv.getBoundingClientRect();
      if (!r.width || !r.height) return null;
      ray.setFromCamera(
        new THREE.Vector2(((x - r.left) / r.width) * 2 - 1, -((y - r.top) / r.height) * 2 + 1),
        camera
      );
      const hit = ray.intersectObjects(meshes, false)[0];
      if (!hit) return null;
      const lvl = activeBundle.levels.indexOf(hit.object as THREE.InstancedMesh);
      return lvl >= 0 ? activeBundle.members[lvl][hit.instanceId!] : null;
    };

    const startCameraLerp = (
      toPos: THREE.Vector3,
      toTarget: THREE.Vector3,
      toZoom: number,
      dur = 300
    ) => {
      if (reduceRef.current) {
        camAnim = null;
        camera.position.copy(toPos);
        controls.target.copy(toTarget);
        camera.zoom = toZoom;
        camera.updateProjectionMatrix();
        controls.update();
        kick();
        return;
      }
      camAnim = {
        start: performance.now(),
        dur,
        fromPos: camera.position.clone(),
        toPos: toPos.clone(),
        fromTarget: controls.target.clone(),
        toTarget: toTarget.clone(),
        fromZoom: camera.zoom,
        toZoom,
      };
      kick();
    };

    const frame = (now: number) => {
      raf = 0;
      if (disposed || !visible || !pageVisible) return;

      let moving = false;

      // Throttle hover picking to at most 1 raycast per animation frame.
      if (pendingTapRef.current) {
        const pt = pendingTapRef.current;
        pendingTapRef.current = null;
        pendingPointerRef.current = null;
        const idx = pickAt(pt.x, pt.y);
        setPickedSafeRef.current(idx);
        setHoverSafeRef.current(idx);
        staticMatricesValid = false;
      } else if (pendingPointerRef.current) {
        const pt = pendingPointerRef.current;
        pendingPointerRef.current = null;
        const idx = pickAt(pt.x, pt.y);
        if (idx !== hoveredRef.current) {
          setHoverSafeRef.current(idx);
          staticMatricesValid = false;
        }
      }

      // Smooth camera reset / focus window animation.
      if (camAnim) {
        const t = clamp((now - camAnim.start) / camAnim.dur, 0, 1);
        const e = easeOutCubic(t);
        camera.position.lerpVectors(camAnim.fromPos, camAnim.toPos, e);
        controls.target.lerpVectors(camAnim.fromTarget, camAnim.toTarget, e);
        camera.zoom = camAnim.fromZoom + (camAnim.toZoom - camAnim.fromZoom) * e;
        camera.updateProjectionMatrix();
        if (t >= 1) camAnim = null;
        else moving = true;
      }

      // Handle smooth variant cross-transitions.
      let globalScaleY = 1;
      if (activeBundle) {
        if (transitionPhase === "out") {
          const t = clamp((now - transitionStart) / TRANSITION_OUT_MS, 0, 1);
          globalScaleY = Math.max(0.05, 1 - easeInCubic(t));
          staticMatricesValid = false;
          if (t >= 1 && pendingVariant && loadedGeometries) {
            board.remove(activeBundle.group);
            activeBundle = buildBundle(pendingVariant, loadedGeometries);
            pendingVariant = null;
            board.add(activeBundle.group);
            applyLightingForVariant(activeBundle.variant);
            transitionPhase = "in";
            transitionStart = now;
            globalScaleY = 0.05;
          }
          moving = true;
        } else if (transitionPhase === "in") {
          const t = clamp((now - transitionStart) / TRANSITION_IN_MS, 0, 1);
          globalScaleY = Math.max(0.05, easeOutCubic(t));
          staticMatricesValid = false;
          if (t >= 1) {
            transitionPhase = "idle";
            globalScaleY = 1;
          } else {
            moving = true;
          }
        }

        if (!staticMatricesValid) {
          if (!entranceStart) entranceStart = now;
          const instancesMoving = updateInstances(activeBundle, now, globalScaleY);
          if (instancesMoving) {
            moving = true;
          } else if (transitionPhase === "idle") {
            staticMatricesValid = true;
          }
        }

        // Beach waves update ONLY the shader uniform — zero matrix/color recomputation.
        if (activeBundle.tideTime && !reduceRef.current) {
          activeBundle.tideTime.value = now / 1000;
          moving = true;
        }
      }

      if (controls.update()) moving = true;
      renderer.render(scene, camera);
      if (moving) kick();
    };

    const kick = () => {
      if (disposed || !visible || !pageVisible) return;
      if (!raf) raf = requestAnimationFrame(frame);
    };

    const swapToVariant = (target: ContributionVariant) => {
      if (!loadedGeometries) return;
      if (!activeBundle) {
        activeBundle = buildBundle(target, loadedGeometries);
        board.add(activeBundle.group);
        applyLightingForVariant(target);
        entranceStart = 0;
        entranceDone = reduceRef.current;
        staticMatricesValid = false;
        onReadyRef.current?.();
        kick();
        return;
      }

      if (activeBundle.variant === target && transitionPhase !== "out") {
        pendingVariant = null;
        return;
      }

      if (reduceRef.current) {
        board.remove(activeBundle.group);
        activeBundle = buildBundle(target, loadedGeometries);
        pendingVariant = null;
        board.add(activeBundle.group);
        applyLightingForVariant(target);
        transitionPhase = "idle";
        staticMatricesValid = false;
        kick();
        return;
      }

      pendingVariant = target;
      if (transitionPhase !== "out") {
        transitionPhase = "out";
        transitionStart = performance.now();
      }
      kick();
    };

    controls.addEventListener("change", kick);

    // WebGL context loss/restoration resilience.
    const handleContextLost = (e: Event) => {
      e.preventDefault();
      cancelAnimationFrame(raf);
      raf = 0;
      const reason = "WebGL context lost";
      setFailed(reason);
      onFallbackRef.current?.(reason);
    };
    const handleContextRestored = () => {
      setFailed(null);
      staticMatricesValid = false;
      kick();
    };
    cv.addEventListener("webglcontextlost", handleContextLost);
    cv.addEventListener("webglcontextrestored", handleContextRestored);

    // Load GLB once.
    loadNormalizedGeometries(src).then(
      (geometries) => {
        if (disposed) return;
        const missing = (["porcelain", "beach", "zoo"] as ContributionVariant[]).some((v) =>
          THEMES[v].pieces.some((p) => !geometries.has(p.name))
        );
        if (missing) {
          const reason = "Model missing required meshes";
          setFailed(reason);
          onFallbackRef.current?.(reason);
          return;
        }
        loadedGeometries = geometries;
        swapToVariant(variantRef.current);
      },
      () => {
        if (disposed) return;
        const reason = "Could not load 3D model";
        setFailed(reason);
        onFallbackRef.current?.(reason);
      }
    );

    const api: ContributionWorldsApi = {
      zoom: (factor) => {
        const nextZoom = clamp(camera.zoom * factor, controls.minZoom, controls.maxZoom);
        startCameraLerp(camera.position, controls.target, nextZoom, 220);
      },
      turn: (yaw, pitch) => {
        const arm = new THREE.Spherical().setFromVector3(
          camera.position.clone().sub(controls.target)
        );
        arm.theta += yaw;
        arm.phi = clamp(arm.phi + pitch, 0.02, controls.maxPolarAngle);
        const nextPos = new THREE.Vector3().setFromSpherical(arm).add(controls.target);
        startCameraLerp(nextPos, controls.target, camera.zoom, 180);
      },
      reset: () => {
        computeFitForWindow(focusWindowRef.current);
        applyCameraFrustum();
        const targetPos = new THREE.Vector3(
          fitTarget.x,
          Math.sin(ELEVATION) * 100 + fitTarget.y,
          Math.cos(ELEVATION) * 100 + fitTarget.z
        );
        startCameraLerp(targetPos, fitTarget, 1, 300);
      },
      focusWeeks: (win) => {
        focusWindowRef.current = win;
        computeFitForWindow(win);
        applyCameraFrustum();
        const targetPos = new THREE.Vector3(
          fitTarget.x,
          Math.sin(ELEVATION) * 100 + fitTarget.y,
          Math.cos(ELEVATION) * 100 + fitTarget.z
        );
        startCameraLerp(targetPos, fitTarget, 1, 320);
      },
    };
    if (apiRef) apiRef.current = api;

    internalControlRef.current = {
      requestVariant: (v) => swapToVariant(v),
      syncSelection: () => {
        staticMatricesValid = false;
        kick();
      },
      syncInteractive: (enabled) => applyInteractive(enabled),
      syncFocusWindow: (win) => api.focusWeeks(win),
      kick,
    };

    const resize = new ResizeObserver(() => {
      requestAnimationFrame(() => {
        if (disposed) return;
        fit();
        kick();
      });
    });
    resize.observe(host);

    const seen = new IntersectionObserver(
      ([entry]) => {
        visible = entry.isIntersecting;
        if (visible) {
          staticMatricesValid = false;
          kick();
        } else if (raf) {
          cancelAnimationFrame(raf);
          raf = 0;
        }
      },
      { rootMargin: "80px 0px" }
    );
    seen.observe(host);

    const handleVisibility = () => {
      pageVisible = !document.hidden;
      if (pageVisible && visible) kick();
      else if (raf) {
        cancelAnimationFrame(raf);
        raf = 0;
      }
    };
    document.addEventListener("visibilitychange", handleVisibility);

    // Apply initial window/fit.
    computeFitForWindow(focusWindowRef.current);
    fit();

    return () => {
      disposed = true;
      cancelAnimationFrame(raf);
      if (apiRef) apiRef.current = null;
      internalControlRef.current = null;
      resize.disconnect();
      seen.disconnect();
      document.removeEventListener("visibilitychange", handleVisibility);
      cv.removeEventListener("wheel", gateWheel, { capture: true });
      cv.removeEventListener("webglcontextlost", handleContextLost);
      cv.removeEventListener("webglcontextrestored", handleContextRestored);
      controls.dispose();
      bundleCache.forEach((b) => {
        board.remove(b.group);
        b.dispose();
      });
      bundleCache.clear();
      sun.shadow.dispose();
      renderer.dispose();
    };
    // Renderer lifecycle strictly excludes `variant`, `interactive`, and selection state.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [days, src]);

  const meta = CONTRIBUTION_WORLD_META[variant];
  const day = displayIndex !== null && displayIndex >= 0 ? days[displayIndex] : undefined;
  const summary = React.useMemo(() => summariseContributions(days), [days]);
  const heading =
    label ?? `${summary.total} contributions in ${days.length >= 364 ? "the last year" : `${days.length} days`}`;
  const readout = day
    ? `${formatContributionDate(day.date)} · ${formatContributionCount(day.count)}`
    : interactive
      ? "Drag to rotate · Ctrl+scroll to zoom · Click a day to pin"
      : "Tap Explore 3D to orbit and inspect days";

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (!days.length) return;
    const last = days.length - 1;
    const from = activePicked ?? last;
    const turnMap: Record<string, [number, number]> = {
      ArrowLeft: [-0.15, 0],
      ArrowRight: [0.15, 0],
      ArrowUp: [0, -0.1],
      ArrowDown: [0, 0.1],
    };
    const moveMap: Record<string, number> = {
      ArrowLeft: from - 7,
      ArrowRight: from + 7,
      ArrowUp: from - 1,
      ArrowDown: from + 1,
      Home: 0,
      End: last,
    };

    if (e.shiftKey && turnMap[e.key]) {
      apiRef?.current?.turn(turnMap[e.key][0], turnMap[e.key][1]);
    } else if (moveMap[e.key] !== undefined) {
      setPickedSafe(clamp(moveMap[e.key], 0, last));
    } else if (e.key === "+" || e.key === "=") {
      apiRef?.current?.zoom(1.25);
    } else if (e.key === "-") {
      apiRef?.current?.zoom(0.8);
    } else if (e.key === "0") {
      apiRef?.current?.reset();
    } else if (e.key === "Escape") {
      setPickedSafe(null);
      setHoverSafe(null);
    } else {
      return;
    }
    e.preventDefault();
  };

  const handleCanvasPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    pressRef.current = { x: e.clientX, y: e.clientY, down: true };
  };

  const handleCanvasPointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (pressRef.current.down || e.buttons) return;
    if (!interactive) return;
    pendingPointerRef.current = { x: e.clientX, y: e.clientY };
    internalControlRef.current?.kick();
  };

  const handleCanvasPointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const wasDown = pressRef.current.down;
    pressRef.current.down = false;
    if (!wasDown) return;
    // Small movement threshold separates a click/tap from an orbit drag.
    if (Math.hypot(e.clientX - pressRef.current.x, e.clientY - pressRef.current.y) < 6) {
      if (!interactive) return;
      pendingTapRef.current = { x: e.clientX, y: e.clientY };
      internalControlRef.current?.kick();
    }
  };

  const handleCanvasPointerLeave = (e: React.PointerEvent<HTMLCanvasElement>) => {
    pressRef.current.down = false;
    if (e.pointerType === "mouse") {
      pendingPointerRef.current = null;
      setHoverSafe(null);
    }
  };

  return (
    <div
      style={{
        backgroundColor: meta.background,
        color: meta.text,
        transitionProperty: reduce ? "none" : "background-color, color",
        transitionDuration: "380ms",
        transitionTimingFunction: "ease",
        ...style,
      }}
      className={cn(
        "relative w-full overflow-hidden",
        !hideChrome && "rounded-2xl border border-black/10",
        className
      )}
      {...props}
    >
      {!hideChrome && (
        <>
          <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 px-5 pt-4">
            <p className="text-base font-semibold tracking-tight tabular-nums">{heading}</p>
            <div className="flex items-center gap-3">
              <p className="text-xs tabular-nums opacity-80">{readout}</p>
              <button
                type="button"
                onClick={() => apiRef?.current?.reset()}
                className="rounded-md border border-current/25 px-2.5 py-1 text-xs font-medium outline-none hover:bg-current/10 focus-visible:ring-2 focus-visible:ring-ring"
              >
                Reset view
              </button>
            </div>
          </div>
          <dl className="grid grid-cols-2 gap-x-4 gap-y-2 px-5 pt-3 sm:flex sm:gap-x-8">
            {[
              ["Current streak", `${summary.currentStreak} ${summary.currentStreak === 1 ? "day" : "days"}`],
              ["Longest streak", `${summary.longestStreak} ${summary.longestStreak === 1 ? "day" : "days"}`],
              [
                "Busiest day",
                summary.busiestDay
                  ? `${summary.busiestDay.count} on ${formatShortDate(summary.busiestDay.date)}`
                  : "No active days",
              ],
              ["Active days", `${summary.activeDays} of ${summary.totalDays}`],
            ].map(([term, value]) => (
              <div key={term}>
                <dt className="text-[11px] uppercase tracking-wider opacity-75">{term}</dt>
                <dd className="text-sm font-semibold tabular-nums">{value}</dd>
              </div>
            ))}
          </dl>
        </>
      )}

      {failed ? (
        <div className="px-5 py-10 text-center text-sm opacity-85">
          The 3D view could not be rendered on this device.
        </div>
      ) : (
        <div
          ref={hostRef}
          role="slider"
          tabIndex={0}
          aria-label={`${heading}. Arrow keys pick a day, Shift with arrows rotates, plus and minus zoom, 0 resets, Escape clears selection.`}
          aria-valuemin={1}
          aria-valuemax={Math.max(1, days.length)}
          aria-valuenow={(activePicked ?? Math.max(0, days.length - 1)) + 1}
          aria-valuetext={
            activePicked !== null && days[activePicked]
              ? `${formatContributionDate(days[activePicked].date)}, ${formatContributionCount(days[activePicked].count)}`
              : heading
          }
          onKeyDown={handleKeyDown}
          className={cn(
            "relative w-full outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring",
            canvasClassName ?? "aspect-[16/10] sm:aspect-[12/5] max-h-[68vh]"
          )}
        >
          <canvas
            ref={canvasRef}
            aria-hidden="true"
            className={cn(
              "block h-full w-full",
              interactive ? "cursor-grab active:cursor-grabbing" : "cursor-default"
            )}
            onPointerDown={handleCanvasPointerDown}
            onPointerMove={handleCanvasPointerMove}
            onPointerUp={handleCanvasPointerUp}
            onPointerLeave={handleCanvasPointerLeave}
          />
        </div>
      )}

      {!hideChrome && (
        <div className="flex flex-wrap items-center justify-between gap-2 px-5 pb-3 text-xs">
          <p className="opacity-80">{meta.legend}</p>
          <p className="flex items-center gap-1.5">
            Less
            {meta.swatches.map((hex, i) => (
              <span
                key={i}
                aria-hidden="true"
                className="size-3 rounded-[3px] border border-black/15"
                style={{ backgroundColor: hex }}
              />
            ))}
            More
          </p>
        </div>
      )}
    </div>
  );
}
