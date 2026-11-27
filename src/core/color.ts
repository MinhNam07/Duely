import { normalizeHex, tagKey } from "../../shared/logic";
import type { TagItem } from "../../shared/types";

export interface SwatchDef {
  id: string;
  label: string;
  hex: string;
  bg: string;
  fg: string;
  dot: string;
  bd: string;
}

export interface ColorSpec {
  bg: string;
  fg: string;
  dot: string;
  bd: string;
}

export const THEME_KEY = "calendar.theme";
export type ThemePref = "auto" | "light" | "dark";

export const mqDark = window.matchMedia("(prefers-color-scheme: dark)");

export function readThemePref(): ThemePref {
  try {
    const t = localStorage.getItem(THEME_KEY);
    if (t === "light" || t === "dark") return t;
  } catch {
    // localStorage bị chặn: dùng Tự động
  }
  return "auto";
}

export function isDark(pref: ThemePref = readThemePref()): boolean {
  return pref === "dark" || (pref === "auto" && mqDark.matches);
}

// Bảng màu Calm (9 màu) & tính màu tùy chỉnh đạt WCAG AA
export const CALM_SWATCHES: SwatchDef[] = [
  { id: "cobalt", label: "Xanh dương", hex: "#2383e2", bg: "#EEF6FF", fg: "#1B5FAB", dot: "#2383E2", bd: "#CFE4FA" },
  { id: "plum", label: "Tím mận", hex: "#8b5cf6", bg: "#F5F0FD", fg: "#65379C", dot: "#8B5CF6", bd: "#E3D7FA" },
  { id: "amber", label: "Hổ phách", hex: "#d97706", bg: "#FDF5E9", fg: "#984F08", dot: "#D97706", bd: "#F6DFC0" },
  { id: "emerald", label: "Ngọc lục", hex: "#10b981", bg: "#ECF7F3", fg: "#0D6E60", dot: "#10B981", bd: "#CBECE1" },
  { id: "rose", label: "Hồng cánh", hex: "#db2777", bg: "#FDF0F5", fg: "#A62B5C", dot: "#DB2777", bd: "#F6D2E0" },
  { id: "indigo", label: "Chàm", hex: "#4f46e5", bg: "#EFF2FE", fg: "#3B49B8", dot: "#4F46E5", bd: "#D5DCFB" },
  { id: "teal", label: "Xanh mòng", hex: "#0d9488", bg: "#EAF7F6", fg: "#0A665E", dot: "#0D9488", bd: "#C4EBE7" },
  { id: "coral", label: "San hô", hex: "#e15b3e", bg: "#FDF1EE", fg: "#A83B23", dot: "#E15B3E", bd: "#F7D5CD" },
  { id: "stone", label: "Xám đá", hex: "#7a7872", bg: "#F3F2EE", fg: "#4B4943", dot: "#7A7872", bd: "#E4E2DC" },
];

const SWATCH_BY_HEX = new Map(CALM_SWATCHES.map(s => [s.hex, s]));
const HASH_ORDER = CALM_SWATCHES.slice(0, 8).map(s => s.hex);

const TAG_COLOR: Record<string, string> = {
  "cong-viec": "#2383e2",
  hop: "#8b5cf6",
  "tai-chinh": "#d97706",
  "ca-nhan": "#10b981",
  "bao-cao": "#db2777",
  "hoc-tap": "#4f46e5",
  "su-kien": "#4f46e5",
};

const COLOR_SPEC_CACHE = new Map<string, ColorSpec>();
type Rgb = [number, number, number];
const RGB_WHITE: Rgb = [255, 255, 255];
const RGB_INK_DARK: Rgb = [31, 30, 26];
const RGB_BORDER_DARK: Rgb = [55, 53, 47];
const RGB_SURF_DARK: Rgb = [33, 33, 31];
const RGB_INK_LIGHT: Rgb = [240, 238, 233];

const hexToRgb = (h: string): Rgb => [
  parseInt(h.slice(1, 3), 16),
  parseInt(h.slice(3, 5), 16),
  parseInt(h.slice(5, 7), 16),
];

const rgbToHex = (rgb: Rgb): string =>
  "#" +
  rgb
    .map(v => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, "0"))
    .join("")
    .toUpperCase();

const mixRgb = (a: Rgb, b: Rgb, t: number): Rgb => [
  a[0] + (b[0] - a[0]) * t,
  a[1] + (b[1] - a[1]) * t,
  a[2] + (b[2] - a[2]) * t,
];

function chanLum(c: number): number {
  const s = c / 255;
  return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
}

function relLum(rgb: Rgb): number {
  return 0.2126 * chanLum(rgb[0]) + 0.7152 * chanLum(rgb[1]) + 0.0722 * chanLum(rgb[2]);
}

function contrastRatio(a: Rgb, b: Rgb): number {
  const l1 = relLum(a);
  const l2 = relLum(b);
  return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
}

function colorSpecDark(norm: string): ColorSpec {
  const base = hexToRgb(norm);
  const bgRgb = mixRgb(RGB_SURF_DARK, base, 0.16);
  const bdRgb = mixRgb(RGB_SURF_DARK, base, 0.4);
  const lift = (min: number): Rgb => {
    for (let step = 0; step <= 25; step++) {
      const cand = mixRgb(base, RGB_INK_LIGHT, step * 0.04);
      if (contrastRatio(cand, bgRgb) >= min && contrastRatio(cand, RGB_SURF_DARK) >= min) return cand;
    }
    return RGB_INK_LIGHT;
  };
  return { bg: rgbToHex(bgRgb), fg: rgbToHex(lift(4.5)), dot: rgbToHex(lift(3)), bd: rgbToHex(bdRgb) };
}

export function colorSpecFromHex(hex: string, darkMode = isDark()): ColorSpec {
  const norm = normalizeHex(hex) || "#7a7872";
  if (darkMode) {
    const ck = "d" + norm;
    const hit = COLOR_SPEC_CACHE.get(ck);
    if (hit) return hit;
    const spec = colorSpecDark(norm);
    COLOR_SPEC_CACHE.set(ck, spec);
    return spec;
  }
  const preset = SWATCH_BY_HEX.get(norm);
  if (preset) return { bg: preset.bg, fg: preset.fg, dot: preset.dot, bd: preset.bd };
  const hit = COLOR_SPEC_CACHE.get(norm);
  if (hit) return hit;

  const base = hexToRgb(norm);
  const bgRgb = mixRgb(RGB_WHITE, base, 0.1);
  let bdRgb = mixRgb(RGB_WHITE, base, 0.24);
  if (relLum(bdRgb) > 0.9) {
    const bdStart = bdRgb;
    for (let step = 1; step <= 20; step++) {
      const cand = mixRgb(bdStart, RGB_BORDER_DARK, step * 0.04);
      bdRgb = cand;
      if (relLum(cand) <= 0.9) break;
    }
  }
  let dotRgb: Rgb = base;
  if (contrastRatio(dotRgb, bgRgb) < 3.0 || contrastRatio(dotRgb, RGB_WHITE) < 2.5) {
    dotRgb = RGB_INK_DARK;
    for (let step = 1; step <= 25; step++) {
      const cand = mixRgb(base, RGB_INK_DARK, step * 0.04);
      if (contrastRatio(cand, bgRgb) >= 3.0 && contrastRatio(cand, RGB_WHITE) >= 2.5) {
        dotRgb = cand;
        break;
      }
    }
  }
  let fgRgb: Rgb = base;
  if (contrastRatio(fgRgb, bgRgb) < 4.5 || contrastRatio(fgRgb, RGB_WHITE) < 4.5) {
    fgRgb = RGB_INK_DARK;
    for (let step = 1; step <= 25; step++) {
      const cand = mixRgb(base, RGB_INK_DARK, step * 0.04);
      if (contrastRatio(cand, bgRgb) >= 4.5 && contrastRatio(cand, RGB_WHITE) >= 4.5) {
        fgRgb = cand;
        break;
      }
    }
  }
  const spec: ColorSpec = { bg: rgbToHex(bgRgb), fg: rgbToHex(fgRgb), dot: rgbToHex(dotRgb), bd: rgbToHex(bdRgb) };
  COLOR_SPEC_CACHE.set(norm, spec);
  return spec;
}

export function defaultHexForTag(tag: string): string {
  const k = tagKey(tag);
  if (!k) return "#7a7872";
  if (TAG_COLOR[k]) return TAG_COLOR[k];
  let h = 0;
  for (let i = 0; i < k.length; i++) h = (h * 31 + k.charCodeAt(i)) >>> 0;
  return HASH_ORDER[h % HASH_ORDER.length];
}

export function varsForSpec(c: ColorSpec): string {
  return `--t-bg:${c.bg};--t-fg:${c.fg};--t-dot:${c.dot};--t-bd:${c.bd};`;
}

export function typeColor(tag: string, catalog: TagItem[], darkMode = isDark()): ColorSpec {
  const k = tagKey(tag);
  if (!k) return colorSpecFromHex("#7a7872", darkMode);
  const entry = catalog.find(t => tagKey(t.name) === k);
  return colorSpecFromHex(entry ? entry.color : defaultHexForTag(tag), darkMode);
}

export function typeVars(tag: string, catalog: TagItem[], darkMode = isDark()): string {
  return varsForSpec(typeColor(tag, catalog, darkMode));
}
