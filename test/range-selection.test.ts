import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { countWeekdays } from "../shared/logic";
import type { AppController } from "../src/ui/state";

describe("inclusive Monday–Friday count", () => {
  it.each([
    ["2026-11-28", "2026-11-28", 0],
    ["2026-11-30", "2026-12-06", 5],
    ["2026-11-29", "2026-12-24", 19],
    ["2026-11-28", "2026-12-24", 19],
    ["2026-11-27", "2026-12-24", 20],
    ["2026-01-01", "2026-12-31", 261],
  ] as const)("%s to %s counts %i weekdays", (a, b, n) => {
    expect(countWeekdays(a, b)).toBe(n);
  });
});

describe("calendar range selection", () => {
  const d = (n: number) => `2026-11-${String(n).padStart(2, "0")}`;
  let ctrl: AppController;
  beforeEach(async () => {
    vi.stubGlobal("window", { matchMedia: () => ({ matches: false }), addEventListener: vi.fn() });
    vi.stubGlobal("document", { activeElement: null, addEventListener: vi.fn() });
    vi.stubGlobal("navigator", { onLine: false });
    vi.stubGlobal("BroadcastChannel", undefined);
    vi.useFakeTimers();
    // In Node, dom.ts reads window.matchMedia at import time; install the browser globals first.
    const { createController } = await import("../src/ui/state");
    ctrl = createController({ render: vi.fn() });
  });
  afterEach(() => {
    vi.clearAllTimers();
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  function selectRange() {
    ctrl.select(d(10));
    ctrl.select(d(20), true);
  }

  it.each([
    ["start", 5, 5, 20],
    ["end", 25, 10, 25],
    ["start", 25, 20, 25],
  ] as const)("re-picks %s at %i, sorting the result", (edge, target, start, end) => {
    selectRange();
    ctrl.pickRangeEdge(edge);
    expect(ctrl.getState().edgePick).toEqual({ edge, temporary: true });
    ctrl.select(d(target));
    expect(ctrl.range()).toEqual([d(start), d(end)]);
    expect(ctrl.getState()).toMatchObject({ rangeMode: false, awaitEnd: false, detailAfterEdge: true, edgePick: null });
    ctrl.gotoDate(d(start));
    expect(ctrl.getState().detailAfterEdge).toBe(false);
    expect(ctrl.range()).toBeNull();
  });

  it("retains manually enabled mode after re-picking", () => {
    ctrl.toggleRangeMode();
    ctrl.select(d(10));
    ctrl.select(d(20));
    ctrl.pickRangeEdge("end");
    ctrl.select(d(25));
    expect(ctrl.range()).toEqual([d(10), d(25)]);
    expect(ctrl.getState()).toMatchObject({ rangeMode: true, detailAfterEdge: false });
  });

  it("distinguishes an ordinary day from two explicit equal endpoints", () => {
    ctrl.select(d(10));
    expect(ctrl.range()).toBeNull();
    ctrl.toggleRangeMode();
    ctrl.select(d(10));
    expect(ctrl.range()).toBeNull();
    ctrl.select(d(10));
    expect(ctrl.range()).toEqual([d(10), d(10)]);
  });

  it("restores the selected date when a provisional anchor is dismissed", () => {
    ctrl.select(d(5));
    ctrl.toggleRangeMode();
    ctrl.select(d(20));
    ctrl.clearRange();
    expect(ctrl.getState().sel).toBe(d(5));
    expect(ctrl.range()).toBeNull();
  });

  it("keeps a cancelled preview separate from the committed range", () => {
    selectRange();
    ctrl.setRangePreview(d(25), d(5));
    expect(ctrl.getState().preview).toEqual([d(5), d(25)]);
    expect(ctrl.range()).toEqual([d(10), d(20)]);
    ctrl.cancelRangePreview();
    expect(ctrl.getState().preview).toBeNull();
    expect(ctrl.range()).toEqual([d(10), d(20)]);
  });

  it.each(["shift", "gesture"])("completes the temporary mode via %s", method => {
    selectRange();
    ctrl.pickRangeEdge("start");
    ctrl.stepView(1);
    expect(ctrl.getState().sel).toBe(d(20));
    if (method === "shift") ctrl.select(d(20), true);
    else {
      ctrl.setRangePreview(d(20), d(20));
      expect(ctrl.range()).toBeNull();
      ctrl.commitRangeGesture(d(20), d(20));
    }
    expect(ctrl.range()).toEqual([d(20), d(20)]);
    expect(ctrl.getState()).toMatchObject({ preview: null, rangeMode: false, awaitEnd: false, detailAfterEdge: true });
  });
});
