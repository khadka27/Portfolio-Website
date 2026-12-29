export type PlaygroundSettings = {
  hue: number;
  radius: number;
  blueprint: boolean;
  developerFont: boolean;
};

export const PLAYGROUND_STORAGE_KEY = "khadka27:playground:v1";
export const PLAYGROUND_OPEN_EVENT = "open-theme-configurator";
export const PLAYGROUND_TOGGLE_EVENT = "toggle-theme-configurator";

export const DEFAULT_PLAYGROUND_SETTINGS: PlaygroundSettings = {
  hue: 21,
  radius: 12,
  blueprint: false,
  developerFont: false,
};

export const PLAYGROUND_HUE_SWATCHES = [
  { name: "Orange", hue: 21, color: "#FF823E" },
  { name: "Amber", hue: 45, color: "#E6A800" },
  { name: "Green", hue: 147, color: "#22B567" },
  { name: "Cyan", hue: 185, color: "#14AFC4" },
  { name: "Blue", hue: 213, color: "#3B82F6" },
  { name: "Violet", hue: 260, color: "#8B5CF6" },
  { name: "Pink", hue: 321, color: "#EC4899" },
] as const;

export const PLAYGROUND_RADIUS_PRESETS = [
  { label: "Sharp", value: 0 },
  { label: "Soft", value: 12 },
  { label: "Round", value: 24 },
] as const;

function clampInt(value: unknown, min: number, max: number, fallback: number): number {
  const num = typeof value === "number" ? value : typeof value === "string" ? Number(value) : Number.NaN;
  if (!Number.isFinite(num)) return fallback;
  return Math.max(min, Math.min(max, Math.round(num)));
}

export function normalizePlaygroundSettings(input: unknown): PlaygroundSettings {
  if (!input || typeof input !== "object") {
    return { ...DEFAULT_PLAYGROUND_SETTINGS };
  }
  const raw = input as Record<string, unknown>;
  return {
    hue: clampInt(raw.hue, 0, 359, DEFAULT_PLAYGROUND_SETTINGS.hue),
    radius: clampInt(raw.radius, 0, 24, DEFAULT_PLAYGROUND_SETTINGS.radius),
    blueprint: Boolean(raw.blueprint),
    developerFont: Boolean(raw.developerFont),
  };
}

export function readPlaygroundSettings(): PlaygroundSettings {
  if (typeof window === "undefined") return { ...DEFAULT_PLAYGROUND_SETTINGS };
  try {
    const raw = window.sessionStorage.getItem(PLAYGROUND_STORAGE_KEY);
    if (!raw) return { ...DEFAULT_PLAYGROUND_SETTINGS };
    return normalizePlaygroundSettings(JSON.parse(raw));
  } catch {
    return { ...DEFAULT_PLAYGROUND_SETTINGS };
  }
}

export function writePlaygroundSettings(settings: PlaygroundSettings): void {
  if (typeof window === "undefined") return;
  try {
    window.sessionStorage.setItem(
      PLAYGROUND_STORAGE_KEY,
      JSON.stringify(normalizePlaygroundSettings(settings))
    );
  } catch {
    // Storage may be blocked in private/restricted browsing; keep in-memory state.
  }
}

export function clearPlaygroundSettings(): void {
  if (typeof window === "undefined") return;
  try {
    window.sessionStorage.removeItem(PLAYGROUND_STORAGE_KEY);
  } catch {
    // Ignore blocked storage.
  }
}

// ── WCAG 2.1 contrast-safe color helpers ─────────────────────────────────────
function hslToRgb(h: number, s: number, l: number): [number, number, number] {
  const sn = s / 100;
  const ln = l / 100;
  const c = (1 - Math.abs(2 * ln - 1)) * sn;
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
  const m = ln - c / 2;
  let r = 0;
  let g = 0;
  let b = 0;
  if (h < 60) [r, g, b] = [c, x, 0];
  else if (h < 120) [r, g, b] = [x, c, 0];
  else if (h < 180) [r, g, b] = [0, c, x];
  else if (h < 240) [r, g, b] = [0, x, c];
  else if (h < 300) [r, g, b] = [x, 0, c];
  else [r, g, b] = [c, 0, x];
  return [
    Math.round((r + m) * 255),
    Math.round((g + m) * 255),
    Math.round((b + m) * 255),
  ];
}

function rgbToHex(r: number, g: number, b: number): string {
  return (
    "#" +
    [r, g, b]
      .map((v) => Math.max(0, Math.min(255, v)).toString(16).padStart(2, "0"))
      .join("")
      .toUpperCase()
  );
}

function relLuminance([r, g, b]: [number, number, number]): number {
  const lin = (c: number) => {
    const v = c / 255;
    return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
  };
  return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
}

function contrastRatio(rgbA: [number, number, number], rgbB: [number, number, number]): number {
  const l1 = relLuminance(rgbA);
  const l2 = relLuminance(rgbB);
  const light = Math.max(l1, l2);
  const dark = Math.min(l1, l2);
  return (light + 0.05) / (dark + 0.05);
}

const DARK_INK_RGB: [number, number, number] = [21, 16, 12]; // #15100C
const WHITE_INK_RGB: [number, number, number] = [255, 255, 255]; // #FFFFFF
const LIGHT_BG_RGB: [number, number, number] = [250, 248, 244]; // #FAF8F4
const DARK_CARD_RGB: [number, number, number] = [25, 27, 31]; // #191B1F

export type ComputedPlaygroundTokens = {
  vars: Record<string, string>;
  primary: string;
  primaryHover: string;
  primaryFg: string;
  accentTextLight: string;
  accentTextDark: string;
};

export function computePlaygroundTokens(settings: PlaygroundSettings): ComputedPlaygroundTokens {
  const hue = clampInt(settings.hue, 0, 359, 21);
  const radius = clampInt(settings.radius, 0, 24, 12);

  const isBrandOrange = hue === 21;

  // Primary fill (vibrant, balanced across the whole spectrum, guaranteed >= 4.5:1 button contrast)
  let primaryL = hue >= 38 && hue <= 185 ? 54 : 62;
  let primaryRgb: [number, number, number] = isBrandOrange
    ? [255, 130, 62] // #FF823E
    : hslToRgb(hue, 88, primaryL);
  if (!isBrandOrange) {
    while (
      Math.max(contrastRatio(primaryRgb, DARK_INK_RGB), contrastRatio(primaryRgb, WHITE_INK_RGB)) < 4.55 &&
      primaryL < 74
    ) {
      primaryL += 2;
      primaryRgb = hslToRgb(hue, 88, primaryL);
    }
  }
  const primaryHoverRgb: [number, number, number] = isBrandOrange
    ? [255, 148, 87] // #FF9457
    : hslToRgb(hue, 90, Math.min(76, primaryL + 6));
  const primary = rgbToHex(...primaryRgb);
  const primaryHover = rgbToHex(...primaryHoverRgb);

  // Choose highest-contrast foreground ink on the accent fill
  const cDark = contrastRatio(primaryRgb, DARK_INK_RGB);
  const cWhite = contrastRatio(primaryRgb, WHITE_INK_RGB);
  const primaryFg = cDark >= cWhite ? "#15100C" : "#FFFFFF";

  // Light-mode accent text: guarantee >= 4.9:1 on #FAF8F4
  let lightL = 36;
  let accentLightRgb: [number, number, number] = isBrandOrange
    ? [168, 59, 12] // #A83B0C
    : hslToRgb(hue, 82, lightL);
  if (!isBrandOrange) {
    while (lightL > 18 && contrastRatio(accentLightRgb, LIGHT_BG_RGB) < 4.9) {
      lightL -= 2;
      accentLightRgb = hslToRgb(hue, 82, lightL);
    }
  }
  const accentTextLight = rgbToHex(...accentLightRgb);

  // Dark-mode accent text: guarantee >= 4.9:1 on #191B1F
  let darkL = 66;
  let accentDarkRgb: [number, number, number] = isBrandOrange
    ? [255, 130, 62] // #FF823E
    : hslToRgb(hue, 90, darkL);
  if (!isBrandOrange) {
    while (darkL < 86 && contrastRatio(accentDarkRgb, DARK_CARD_RGB) < 4.9) {
      darkL += 2;
      accentDarkRgb = hslToRgb(hue, 90, darkL);
    }
  }
  const accentTextDark = rgbToHex(...accentDarkRgb);

  const [pr, pg, pb] = primaryRgb;
  const [lr, lg, lb] = accentLightRgb;

  const rSm = Math.round(Math.max(0, Math.min(12, radius * 0.5)));
  const rMd = Math.round(Math.max(0, Math.min(18, radius * 0.75)));
  const rLg = radius;
  const rXl = Math.round(Math.max(0, Math.min(28, radius * 1.25)));

  const vars: Record<string, string> = {
    "--pg-hue": String(hue),
    "--primary-hue": String(hue),
    "--pg-accent": primary,
    "--pg-accent-hover": primaryHover,
    "--pg-accent-fg": primaryFg,
    "--pg-accent-rgb": `${pr}, ${pg}, ${pb}`,
    "--pg-accent-text-light": accentTextLight,
    "--pg-accent-text-dark": accentTextDark,
    "--pg-accent-soft-light": `rgba(${lr}, ${lg}, ${lb}, 0.09)`,
    "--pg-accent-soft-dark": `rgba(${pr}, ${pg}, ${pb}, 0.12)`,
    "--pg-accent-selection": `rgba(${pr}, ${pg}, ${pb}, 0.28)`,
    "--pg-accent-arc-light": `rgba(${lr}, ${lg}, ${lb}, 0.5)`,
    "--pg-accent-arc-dark": `rgba(${pr}, ${pg}, ${pb}, 0.62)`,
    "--pg-accent-disc-light": `rgba(${pr}, ${pg}, ${pb}, 0.22)`,
    "--pg-accent-disc-dark": `rgba(${pr}, ${pg}, ${pb}, 0.14)`,
    "--pg-blueprint-light": `rgba(${lr}, ${lg}, ${lb}, 0.14)`,
    "--pg-blueprint-dark": `rgba(${pr}, ${pg}, ${pb}, 0.13)`,
    "--pg-radius": `${rLg}px`,
    "--pg-radius-sm": `${rSm}px`,
    "--pg-radius-md": `${rMd}px`,
    "--pg-radius-lg": `${rLg}px`,
    "--pg-radius-xl": `${rXl}px`,
    "--radius": `${rLg}px`,
  };

  return { vars, primary, primaryHover, primaryFg, accentTextLight, accentTextDark };
}

export function applyPlaygroundSettingsToRoot(settings: PlaygroundSettings): void {
  if (typeof document === "undefined") return;
  const root = document.documentElement;
  const normalized = normalizePlaygroundSettings(settings);
  const { vars } = computePlaygroundTokens(normalized);

  for (const [key, val] of Object.entries(vars)) {
    root.style.setProperty(key, val);
  }
  root.dataset.blueprint = normalized.blueprint ? "true" : "false";
  root.dataset.developerFont = normalized.developerFont ? "true" : "false";
}

/**
 * Self-contained synchronous pre-paint script injected into <head> so saved
 * session settings apply immediately with zero flash of default colors/font/radius.
 */
export const PLAYGROUND_INIT_SCRIPT = `(function(){try{
var k=${JSON.stringify(PLAYGROUND_STORAGE_KEY)};
var raw=window.sessionStorage.getItem(k);
if(!raw)return;
var p=JSON.parse(raw);
if(!p||typeof p!=="object")return;
var clamp=function(v,lo,hi,fb){var n=typeof v==="number"?v:Number(v);return isFinite(n)?Math.max(lo,Math.min(hi,Math.round(n))):fb;};
var hue=clamp(p.hue,0,359,21);
var rad=clamp(p.radius,0,24,12);
var bp=Boolean(p.blueprint);
var df=Boolean(p.developerFont);
var hsl=function(h,s,l){s/=100;l/=100;var c=(1-Math.abs(2*l-1))*s,x=c*(1-Math.abs((h/60)%2-1)),m=l-c/2,r=0,g=0,b=0;if(h<60){r=c;g=x;}else if(h<120){r=x;g=c;}else if(h<180){g=c;b=x;}else if(h<240){g=x;b=c;}else if(h<300){r=x;b=c;}else{r=c;b=x;}return[Math.round((r+m)*255),Math.round((g+m)*255),Math.round((b+m)*255)];};
var hex=function(a){return"#"+a.map(function(v){return Math.max(0,Math.min(255,v)).toString(16).padStart(2,"0");}).join("").toUpperCase();};
var lum=function(a){var f=function(c){c/=255;return c<=0.03928?c/12.92:Math.pow((c+0.055)/1.055,2.4);};return 0.2126*f(a[0])+0.7152*f(a[1])+0.0722*f(a[2]);};
var cr=function(a,b){var x=lum(a),y=lum(b);return(Math.max(x,y)+0.05)/(Math.min(x,y)+0.05);};
var isDef=hue===21;
var baseL=(hue>=38&&hue<=185)?54:62;
var pr=isDef?[255,130,62]:hsl(hue,88,baseL);
if(!isDef){while(Math.max(cr(pr,[21,16,12]),cr(pr,[255,255,255]))<4.55&&baseL<74){baseL+=2;pr=hsl(hue,88,baseL);}}
var ph=isDef?[255,148,87]:hsl(hue,90,Math.min(76,baseL+6));
var pfg=cr(pr,[21,16,12])>=cr(pr,[255,255,255])?"#15100C":"#FFFFFF";
var ll=36,al=isDef?[168,59,12]:hsl(hue,82,ll);
if(!isDef){while(ll>18&&cr(al,[250,248,244])<4.9){ll-=2;al=hsl(hue,82,ll);}}
var dl=66,ad=isDef?[255,130,62]:hsl(hue,90,dl);
if(!isDef){while(dl<86&&cr(ad,[25,27,31])<4.9){dl+=2;ad=hsl(hue,90,dl);}}
var r=document.documentElement;
var s=r.style;
s.setProperty("--pg-hue",String(hue));
s.setProperty("--primary-hue",String(hue));
s.setProperty("--pg-accent",hex(pr));
s.setProperty("--pg-accent-hover",hex(ph));
s.setProperty("--pg-accent-fg",pfg);
s.setProperty("--pg-accent-rgb",pr.join(", "));
s.setProperty("--pg-accent-text-light",hex(al));
s.setProperty("--pg-accent-text-dark",hex(ad));
s.setProperty("--pg-accent-soft-light","rgba("+al.join(", ")+", 0.09)");
s.setProperty("--pg-accent-soft-dark","rgba("+pr.join(", ")+", 0.12)");
s.setProperty("--pg-accent-selection","rgba("+pr.join(", ")+", 0.28)");
s.setProperty("--pg-accent-arc-light","rgba("+al.join(", ")+", 0.5)");
s.setProperty("--pg-accent-arc-dark","rgba("+pr.join(", ")+", 0.62)");
s.setProperty("--pg-accent-disc-light","rgba("+pr.join(", ")+", 0.22)");
s.setProperty("--pg-accent-disc-dark","rgba("+pr.join(", ")+", 0.14)");
s.setProperty("--pg-blueprint-light","rgba("+al.join(", ")+", 0.14)");
s.setProperty("--pg-blueprint-dark","rgba("+pr.join(", ")+", 0.13)");
s.setProperty("--pg-radius",rad+"px");
s.setProperty("--pg-radius-sm",Math.round(Math.max(0,Math.min(12,rad*0.5)))+"px");
s.setProperty("--pg-radius-md",Math.round(Math.max(0,Math.min(18,rad*0.75)))+"px");
s.setProperty("--pg-radius-lg",rad+"px");
s.setProperty("--pg-radius-xl",Math.round(Math.max(0,Math.min(28,rad*1.25)))+"px");
s.setProperty("--radius",rad+"px");
r.dataset.blueprint=bp?"true":"false";
r.dataset.developerFont=df?"true":"false";
}catch(e){}})();`;
