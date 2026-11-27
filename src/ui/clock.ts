import { getNowHHMM, pad, TIME_RE } from "../../shared/logic";
import { $, $opt, el, isMobile, svgIcon } from "./dom";

export interface ParsedTime {
  ok: boolean;
  value: string;
}

export interface TimeBoxOptions {
  id?: string;
  value?: string;
  ariaLabel?: string;
  onChange?: (val: string) => void;
  onClearErr?: () => void;
}

export interface TimeBoxResult {
  box: HTMLDivElement;
  input: HTMLInputElement;
  button: HTMLButtonElement;
}

interface ClockState {
  h: number;
  m: number;
  mode: "hour" | "minute";
  onCommit?: (val: string) => void;
  onClearErr?: () => void;
}

let clockState: ClockState | null = null;
let clockReturnFocus: HTMLElement | null = null;
let dialDragging = false;
let dialPointerId: number | null = null;
let clockInited = false;

export function parseTypedTime(raw: string): ParsedTime {
  const t = String(raw || "").trim();
  if (!t) return { ok: true, value: "" };
  if (TIME_RE.test(t)) return { ok: true, value: t };
  let m = t.match(/^(\d):([0-5]\d)$/);
  if (m) return { ok: true, value: "0" + m[1] + ":" + m[2] };
  m = t.match(/^([01]\d|2[0-3])([0-5]\d)$/);
  if (m) return { ok: true, value: m[1] + ":" + m[2] };
  m = t.match(/^(\d)([0-5]\d)$/);
  if (m) return { ok: true, value: "0" + m[1] + ":" + m[2] };
  return { ok: false, value: t };
}

export function setTimeInvalid(input: HTMLInputElement | null, invalid: boolean): void {
  if (!input) return;
  const box = input.closest(".time-box");
  if (invalid) {
    input.setAttribute("aria-invalid", "true");
    if (box) box.setAttribute("data-invalid", "true");
  } else {
    input.removeAttribute("aria-invalid");
    if (box) box.removeAttribute("data-invalid");
  }
}

export function attachTimeInputBehavior(
  input: HTMLInputElement,
  onValueChange?: (val: string) => void,
  clearErr?: () => void,
): void {
  input.addEventListener("input", (e) => {
    const v = input.value;
    const ie = e as InputEvent;
    if ((!ie.inputType || !ie.inputType.startsWith("delete")) && /^\d{3,}$/.test(v)) {
      input.value = v.slice(0, 2) + ":" + v.slice(2, 4);
    }
    setTimeInvalid(input, false);
    clearErr?.();
    onValueChange?.(input.value);
  });
  input.addEventListener("blur", () => {
    const raw = input.value.trim();
    if (!raw) {
      if (input.value !== "") {
        input.value = "";
        onValueChange?.("");
      }
      setTimeInvalid(input, false);
      return;
    }
    const res = parseTypedTime(raw);
    if (res.ok) {
      setTimeInvalid(input, false);
      if (res.value !== input.value) {
        input.value = res.value;
        onValueChange?.(res.value);
      }
    } else {
      setTimeInvalid(input, true);
    }
  });
}

export function buildTimeBox(opts: TimeBoxOptions): TimeBoxResult {
  const inp = el("input", {
    type: "text",
    id: opts.id || null,
    inputmode: "numeric",
    maxlength: "5",
    size: "5",
    placeholder: "HH:MM",
    autocomplete: "off",
    value: opts.value || "",
    "aria-label": opts.ariaLabel || null,
  });
  const btn = el(
    "button",
    {
      type: "button",
      class: "time-pick-btn",
      "aria-label": "Chọn giờ trên đồng hồ",
      "aria-haspopup": "dialog",
    },
    svgIcon("clock", 15),
  );
  attachTimeInputBehavior(inp, opts.onChange, opts.onClearErr);
  btn.addEventListener("click", () => {
    openClockPicker(
      inp,
      btn,
      (val) => {
        inp.value = val;
        setTimeInvalid(inp, false);
        opts.onChange?.(val);
      },
      opts.onClearErr,
    );
  });
  return { box: el("div", { class: "time-box" }, inp, btn), input: inp, button: btn };
}

function svgNode(tag: string, attrs: Record<string, string | number | boolean | null> = {}, text?: string): SVGElement {
  const n = document.createElementNS("http://www.w3.org/2000/svg", tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v != null && v !== false) n.setAttribute(k, String(v));
  }
  if (text != null) n.textContent = text;
  return n;
}

function renderClock(): void {
  if (!clockState) return;
  const { h, m, mode } = clockState;
  const clockTitle = $<HTMLElement>("clockDlgTitle");
  const clockHourBtn = $<HTMLButtonElement>("clockHourBtn");
  const clockMinBtn = $<HTMLButtonElement>("clockMinBtn");
  const clockDial = $<HTMLElement>("clockDial");
  const clockSvg = document.getElementById("clockSvg") as unknown as SVGSVGElement;

  clockTitle.textContent = mode === "hour" ? "Chọn giờ" : "Chọn phút";
  clockHourBtn.textContent = pad(h);
  clockMinBtn.textContent = pad(m);
  clockHourBtn.setAttribute("aria-pressed", mode === "hour" ? "true" : "false");
  clockMinBtn.setAttribute("aria-pressed", mode === "minute" ? "true" : "false");

  clockDial.setAttribute("aria-label", mode === "hour" ? "Chọn giờ" : "Chọn phút");
  clockDial.setAttribute("aria-valuemin", "0");
  clockDial.setAttribute("aria-valuemax", mode === "hour" ? "23" : "59");
  clockDial.setAttribute("aria-valuenow", String(mode === "hour" ? h : m));
  clockDial.setAttribute("aria-valuetext", mode === "hour" ? pad(h) + " giờ" : pad(m) + " phút");

  const nodes: SVGElement[] = [svgNode("circle", { cx: 120, cy: 120, r: 114, class: "clock-face" })];

  if (mode === "hour") {
    const isInner = h === 0 || h >= 13;
    const sector = isInner ? (h === 0 ? 0 : h - 12) : h % 12;
    const rSel = isInner ? 60 : 92;
    const rad = ((sector * 30 - 90) * Math.PI) / 180;
    const hx = 120 + rSel * Math.cos(rad);
    const hy = 120 + rSel * Math.sin(rad);
    nodes.push(
      svgNode("line", { x1: 120, y1: 120, x2: hx.toFixed(2), y2: hy.toFixed(2), class: "clock-hand" }),
      svgNode("circle", { cx: 120, cy: 120, r: 3.5, class: "clock-center" }),
      svgNode("circle", { cx: hx.toFixed(2), cy: hy.toFixed(2), r: isInner ? 14 : 16, class: "clock-sel" }),
    );
    for (let k = 0; k < 12; k++) {
      const a = ((k * 30 - 90) * Math.PI) / 180;
      const outVal = k === 0 ? 12 : k;
      const ox = 120 + 92 * Math.cos(a);
      const oy = 120 + 92 * Math.sin(a);
      nodes.push(
        svgNode(
          "text",
          {
            x: ox.toFixed(2),
            y: oy.toFixed(2),
            "text-anchor": "middle",
            "dominant-baseline": "central",
            class: "clock-num" + (h === outVal ? " is-active" : ""),
          },
          String(outVal),
        ),
      );

      const inVal = k === 0 ? 0 : k + 12;
      const ix = 120 + 60 * Math.cos(a);
      const iy = 120 + 60 * Math.sin(a);
      nodes.push(
        svgNode(
          "text",
          {
            x: ix.toFixed(2),
            y: iy.toFixed(2),
            "text-anchor": "middle",
            "dominant-baseline": "central",
            class: "clock-num is-in" + (h === inVal ? " is-active" : ""),
          },
          inVal === 0 ? "00" : String(inVal),
        ),
      );
    }
  } else {
    for (let i = 0; i < 60; i++) {
      const a = ((i * 6 - 90) * Math.PI) / 180;
      const major = i % 5 === 0;
      const r1 = major ? 101 : 104;
      const r2 = 108;
      nodes.push(
        svgNode("line", {
          x1: (120 + r1 * Math.cos(a)).toFixed(2),
          y1: (120 + r1 * Math.sin(a)).toFixed(2),
          x2: (120 + r2 * Math.cos(a)).toFixed(2),
          y2: (120 + r2 * Math.sin(a)).toFixed(2),
          class: major ? "clock-tick major" : "clock-tick",
        }),
      );
    }
    const rad = ((m * 6 - 90) * Math.PI) / 180;
    const mx = 120 + 90 * Math.cos(rad);
    const my = 120 + 90 * Math.sin(rad);
    if (m % 5 === 0) {
      nodes.push(
        svgNode("line", { x1: 120, y1: 120, x2: mx.toFixed(2), y2: my.toFixed(2), class: "clock-hand" }),
        svgNode("circle", { cx: 120, cy: 120, r: 3.5, class: "clock-center" }),
        svgNode("circle", { cx: mx.toFixed(2), cy: my.toFixed(2), r: 16, class: "clock-sel" }),
      );
    } else {
      nodes.push(
        svgNode("circle", { cx: mx.toFixed(2), cy: my.toFixed(2), r: 11, class: "clock-sel-soft" }),
        svgNode("line", { x1: 120, y1: 120, x2: mx.toFixed(2), y2: my.toFixed(2), class: "clock-hand" }),
        svgNode("circle", { cx: 120, cy: 120, r: 3.5, class: "clock-center" }),
        svgNode("circle", { cx: mx.toFixed(2), cy: my.toFixed(2), r: 5, class: "clock-sel" }),
      );
    }
    for (let i = 0; i < 12; i++) {
      const val = i * 5;
      const a = ((i * 30 - 90) * Math.PI) / 180;
      const x = 120 + 90 * Math.cos(a);
      const y = 120 + 90 * Math.sin(a);
      nodes.push(
        svgNode(
          "text",
          {
            x: x.toFixed(2),
            y: y.toFixed(2),
            "text-anchor": "middle",
            "dominant-baseline": "central",
            class: "clock-num" + (m === val ? " is-active" : ""),
          },
          pad(val),
        ),
      );
    }
  }
  clockSvg.replaceChildren(...nodes);
}

function pickFromDial(e: PointerEvent): void {
  if (!clockState) return;
  const clockDial = $<HTMLElement>("clockDial");
  const rect = clockDial.getBoundingClientRect();
  const cx = rect.left + rect.width / 2;
  const cy = rect.top + rect.height / 2;
  const dx = e.clientX - cx;
  const dy = e.clientY - cy;
  const scale = 240 / (rect.width || 240);
  const dist = Math.hypot(dx, dy) * scale;
  let deg = Math.atan2(dy, dx) * (180 / Math.PI) + 90;
  if (deg < 0) deg += 360;
  if (clockState.mode === "hour") {
    const sector = Math.round(deg / 30) % 12;
    clockState.h = dist < 76 ? (sector === 0 ? 0 : sector + 12) : sector === 0 ? 12 : sector;
  } else {
    clockState.m = Math.round(deg / 6) % 60;
  }
  renderClock();
}

function commitClock(val: string): void {
  if (!clockState) return;
  const clockDlg = $<HTMLDialogElement>("clockDialog");
  const { onCommit, onClearErr } = clockState;
  onClearErr?.();
  onCommit?.(val);
  clockDlg.close();
}

export function openClockPicker(
  input: HTMLInputElement | null,
  anchorBtn: HTMLElement | null,
  onCommit?: (val: string) => void,
  onClearErr?: () => void,
): void {
  initClockDialog();
  const clockDlg = $<HTMLDialogElement>("clockDialog");
  const clockHourBtn = $<HTMLButtonElement>("clockHourBtn");
  if (clockDlg.open) clockDlg.close();
  if (isMobile() && input && document.activeElement === input) input.blur();
  const active = document.activeElement;
  clockReturnFocus = anchorBtn || (active instanceof HTMLElement ? active : null);

  const pt = parseTypedTime(input ? input.value : "");
  let h: number;
  let m: number;
  if (pt.ok && pt.value !== "") {
    [h, m] = pt.value.split(":").map(Number);
  } else {
    const nowH = Number(getNowHHMM().split(":")[0]);
    h = nowH >= 23 ? 9 : nowH + 1;
    m = 0;
  }
  clockState = { h, m, mode: "hour", onCommit, onClearErr };
  renderClock();

  if (!isMobile() && anchorBtn) {
    clockDlg.classList.add("is-popover");
    clockDlg.showModal();
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const edgePad = 8;
    const a = anchorBtn.getBoundingClientRect();
    const b = clockDlg.getBoundingClientRect();
    let x = a.left;
    if (x + b.width > vw - edgePad) x = a.right - b.width;
    x = Math.max(edgePad, Math.min(x, vw - b.width - edgePad));
    let y = a.bottom + 6;
    if (y + b.height > vh - edgePad) {
      const above = a.top - b.height - 6;
      y = above >= edgePad ? above : Math.max(edgePad, vh - b.height - edgePad);
    }
    clockDlg.style.setProperty("--clk-x", Math.round(x) + "px");
    clockDlg.style.setProperty("--clk-y", Math.round(y) + "px");
  } else {
    clockDlg.classList.remove("is-popover");
    clockDlg.style.removeProperty("--clk-x");
    clockDlg.style.removeProperty("--clk-y");
    clockDlg.showModal();
  }
  clockHourBtn.focus();
}

export function closeClockIfOpen(): void {
  const clockDlg = $opt<HTMLDialogElement>("clockDialog");
  if (clockDlg && clockDlg.open) clockDlg.close();
}

export function initClockDialog(): void {
  if (clockInited) return;
  const clockDlg = $opt<HTMLDialogElement>("clockDialog");
  const clockDial = $opt<HTMLElement>("clockDial");
  const clockHourBtn = $opt<HTMLButtonElement>("clockHourBtn");
  const clockMinBtn = $opt<HTMLButtonElement>("clockMinBtn");
  if (!clockDlg || !clockDial || !clockHourBtn || !clockMinBtn) return;
  clockInited = true;

  clockHourBtn.addEventListener("click", () => {
    if (!clockState) return;
    clockState.mode = "hour";
    renderClock();
  });
  clockMinBtn.addEventListener("click", () => {
    if (!clockState) return;
    clockState.mode = "minute";
    renderClock();
  });

  clockDial.addEventListener("pointerdown", (e) => {
    if (!clockState || (e.pointerType === "mouse" && e.button !== 0)) return;
    e.preventDefault();
    dialDragging = true;
    dialPointerId = e.pointerId;
    try {
      clockDial.setPointerCapture(e.pointerId);
    } catch {
      // Bỏ qua nếu trình duyệt không hỗ trợ capture cho pointer này
    }
    pickFromDial(e);
  });
  clockDial.addEventListener("pointermove", (e) => {
    if (!dialDragging || e.pointerId !== dialPointerId) return;
    pickFromDial(e);
  });
  clockDial.addEventListener("pointerup", (e) => {
    if (!dialDragging || e.pointerId !== dialPointerId) return;
    dialDragging = false;
    dialPointerId = null;
    pickFromDial(e);
    if (clockState && clockState.mode === "hour") {
      clockState.mode = "minute";
      renderClock();
    }
  });
  clockDial.addEventListener("pointercancel", (e) => {
    if (e.pointerId === dialPointerId) {
      dialDragging = false;
      dialPointerId = null;
    }
  });

  clockDial.addEventListener("keydown", (e) => {
    if (!clockState) return;
    if (e.key === "Enter") {
      e.preventDefault();
      if (clockState.mode === "hour") {
        clockState.mode = "minute";
        renderClock();
      } else {
        commitClock(pad(clockState.h) + ":" + pad(clockState.m));
      }
      return;
    }
    const dir =
      e.key === "ArrowUp" || e.key === "ArrowRight"
        ? 1
        : e.key === "ArrowDown" || e.key === "ArrowLeft"
          ? -1
          : 0;
    if (!dir) return;
    e.preventDefault();
    if (clockState.mode === "hour") {
      clockState.h = (clockState.h + dir + 24) % 24;
    } else {
      const step = e.shiftKey ? 5 : 1;
      clockState.m = (clockState.m + dir * step + 60) % 60;
    }
    renderClock();
  });

  clockDlg.querySelectorAll<HTMLButtonElement>(".clock-preset").forEach((btn) => {
    btn.addEventListener("click", () => commitClock(btn.dataset.time || ""));
  });
  $<HTMLButtonElement>("clockClear").addEventListener("click", () => commitClock(""));
  $<HTMLButtonElement>("clockCancel").addEventListener("click", () => clockDlg.close());
  $<HTMLButtonElement>("clockOk").addEventListener("click", () => {
    if (!clockState) return;
    commitClock(pad(clockState.h) + ":" + pad(clockState.m));
  });
  clockDlg.addEventListener("click", (e) => {
    if (e.target !== clockDlg) return;
    const b = clockDlg.getBoundingClientRect();
    if (e.clientY < b.top || e.clientY > b.bottom || e.clientX < b.left || e.clientX > b.right) {
      clockDlg.close();
    }
  });
  clockDlg.addEventListener("close", () => {
    dialDragging = false;
    dialPointerId = null;
    clockDlg.classList.remove("is-popover");
    clockDlg.style.removeProperty("--clk-x");
    clockDlg.style.removeProperty("--clk-y");
    clockState = null;
    const target = clockReturnFocus;
    clockReturnFocus = null;
    if (target && target.isConnected && target.getClientRects().length > 0) target.focus();
  });
}
