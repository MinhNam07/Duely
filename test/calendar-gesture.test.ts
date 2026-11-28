import { describe, expect, it } from "vitest";
import chromeTrace from "./fixtures/chrome-mac-trackpad-2026-11-28.json";
import { clampPointToRect, getEdgeDir, MONTH_WHEEL_SETTLE_MS, MonthWheelBurst, shouldCommitSwipe, wheelPixels } from "../src/ui/gesture";

const rect = { left: 100, right: 500, top: 40, bottom: 640, width: 400 };

describe("calendar gesture math", () => {
  it("detects edge only inside valid vertical band", () => {
    expect(getEdgeDir(90, 100, rect)).toBe("prev");
    expect(getEdgeDir(510, 640, rect)).toBe("next");
    expect(getEdgeDir(100, -20, rect)).toBeNull();
    expect(getEdgeDir(300, 200, rect)).toBeNull();
  });

  it("clamps hit-test point inside grid", () => {
    expect(clampPointToRect(0, 700, rect)).toEqual([101, 639]);
    expect(clampPointToRect(250, 300, rect)).toEqual([250, 300]);
  });

  it("commits deliberate or fast horizontal swipe only", () => {
    expect(shouldCommitSwipe(-56, 100, 500)).toBe(true);
    expect(shouldCommitSwipe(-30, 10, 50)).toBe(true);
    expect(shouldCommitSwipe(-30, 30, 50)).toBe(false);
    expect(shouldCommitSwipe(-20, 0, 20)).toBe(false);
  });
});

describe("desktop month wheel", () => {
  it("normalizes pixels, lines and pages", () => {
    expect([0, 1, 2].map(mode => wheelPixels(-2, mode, 400))).toEqual([-2, -32, -800]);
  });

  it("uses net travel, including reversing through center", () => {
    const burst = new MonthWheelBurst();
    burst.sample(60, 4, 0, 400);
    expect(burst.consumeStep()).toBe(0);
    burst.sample(-52, 1, 10, 400);
    expect(burst.distance).toBe(8);
    burst.settle();
    expect(burst.consumeStep()).toBe(0);
    burst.sample(48, 0, 500, 400);
    burst.sample(-112, 0, 520, 400);
    expect(burst.consumeStep()).toBe(-1);
  });

  it("clamps a large packet visually but consumes it as exactly one step", () => {
    const burst = new MonthWheelBurst();
    burst.sample(600, 0, 0, 400);
    expect(burst.distance).toBe(400);
    expect(burst.offsetFrom(160)).toBe(-400);
    expect(burst.consumeStep()).toBe(1);
    expect(burst.consumeStep()).toBe(0);
  });

  it("rebases repeated pulls without snapping a still-visible older page", () => {
    const burst = new MonthWheelBurst();
    burst.sample(20, 0, 0, 400);
    expect(burst.offsetFrom(440)).toBe(420);
  });

  it("tracks Chrome's noncancelable horizontal packets and commits only at the threshold", () => {
    const burst = new MonthWheelBurst();
    expect(burst.sample(1, 0, 0, 950, true)).toBe(false);
    [8, 13, 18, 28, 33].forEach((dx, i) => {
      expect(burst.sample(dx, 0, (i + 1) * 17, 950, false)).toBe(true);
      expect(burst.consumeStep()).toBe(0);
    });
    expect(burst.sample(35, 0, 102, 950, false)).toBe(true);
    expect(burst.consumeStep()).toBe(1);
    [30, 24, 18, 12, 8, 4, 2].forEach((dx, i) => {
      burst.sample(dx, 0, 119 + i * 17, 950, false);
      expect(burst.consumeStep()).toBe(0);
    });
  });

  it("keeps Chrome's vertical-led noncancelable stream native even when it turns horizontal", () => {
    const burst = new MonthWheelBurst();
    expect(burst.sample(0, 1, 0, 950, true)).toBe(false);
    expect(burst.sample(0, 8, 17, 950, false)).toBe(false);
    expect(burst.sample(-1, 19, 34, 950, false)).toBe(false);
    expect(burst.sample(100, 0, 51, 950, false)).toBe(false);
    expect(burst.consumeStep()).toBe(0);
  });

  it.each([1, -1])("rearms a rapid renewed swipe on noncancelable packets (direction %i)", dir => {
    const burst = new MonthWheelBurst();
    const steps: number[][] = [];
    [48, 24, 8, 3, dir * 18, dir * 30, dir * 16].forEach((dx, i) => {
      burst.sample(dx, 0, i * 12, 400, i === 0);
      const step = burst.consumeStep();
      if (step) steps.push([i, step]);
    });
    expect(steps).toEqual([[1, 1], [6, dir]]);
  });

  it("yields the tail to a vertical scroll even when it later tilts diagonal", () => {
    const burst = new MonthWheelBurst();
    expect(burst.sample(900, 0, 0, 400)).toBe(true);
    expect(burst.distance).toBe(400);
    expect(burst.consumeStep()).toBe(1);
    expect(burst.sample(100, 2, 220, 400)).toBe(true);
    expect(burst.sample(1, 8, 410, 400)).toBe(false);
    expect(burst.sample(40, 16, 600, 400)).toBe(false);
    expect(burst.sample(45, 15, 615, 400)).toBe(false);
    expect(burst.consumeStep()).toBe(0);
    burst.sample(70, 0, 950, 400);
    expect(burst.consumeStep()).toBe(1);
  });

  it("leaves vertical-led bursts native even when their tail tilts horizontal", () => {
    const burst = new MonthWheelBurst();
    expect(burst.sample(10, 12, 0, 400)).toBe(false);
    expect(burst.sample(90, 5, 15, 400)).toBe(false);
    expect(burst.consumeStep()).toBe(0);
  });

  it("waits for intent, then keeps a horizontal pull through diagonal jitter", () => {
    const burst = new MonthWheelBurst();
    expect(burst.sample(2, 3, 0, 400)).toBe(false);
    burst.sample(39, 2, 10, 400);
    burst.sample(-4, 12, 20, 400);
    burst.sample(27, 1, 30, 400);
    expect(burst.distance).toBe(64);
    expect(burst.consumeStep()).toBe(1);
  });

  function replay(epochs: number[][], spacing = 33, width = 400): number[][] {
    const burst = new MonthWheelBurst();
    const steps: number[][] = [];
    let last = -Infinity;
    epochs.forEach((epoch, i) => epoch.forEach(dx => {
      if (burst.tracking && i * spacing - last >= MONTH_WHEEL_SETTLE_MS) burst.settle();
      last = i * spacing;
      burst.sample(dx, 0, i * spacing, width);
      const step = burst.consumeStep();
      if (step) steps.push([i, step]);
    }));
    return steps;
  }

  it("consumes a slow pull on the crossing packet without waiting for silence", () => {
    expect(replay(Array.from({ length: 32 }, () => [2]))).toEqual([[31, 1]]);
  });

  it("ignores paired WebKit packets through acceleration and a long decay", () => {
    const epochs = [[1,1], [7,11], [14,16], [21,24], [24,24], [23,23], [25,24], [22,20],
      [19,17], [15,13], [12,11], [10,9], [8,7], [6,6], [5,5], [4,4], [4,3], [3,3],
      [3,2], [2,2], [2,2], [2,1], [1,1], [1], [1], [1], [1], [1]];
    expect(replay(epochs, 33, 800)).toEqual([[4, 1]]);
  });

  it("does not mistake a late peak for a second same-direction swipe", () => {
    const epochs = [[16,15], [15,13], [18,20], [21,42], [20,45], [39,17], [16,27],
      [12,11], [10,9], [8,7], [6,5], [4,3], [2,1]];
    expect(replay(epochs)).toEqual([[2, 1]]);
  });

  it.each([1, -1])("accepts a renewed swipe during the settle (direction %i)", dir => {
    expect(replay([[48], [24], [8], [3], [dir * 18], [dir * 30], [dir * 16]], 12))
      .toEqual([[1, 1], [6, dir]]);
  });

  it("requires confirmation beyond a coalesced pair after decay", () => {
    expect(replay([[64], [8], [3], [36, 38], [4], [2]])).toEqual([[0, 1]]);
  });

  it("does not rearm on one low outlier during the original pull", () => {
    expect(replay([[64], [3], [36], [42], [28]])).toEqual([[0, 1]]);
  });

  it.each([1, -1])("rearms after a sharp single low epoch and a confirmed rise (direction %i)", dir => {
    const burst = new MonthWheelBurst();
    const epochs = [[54], [56, 57], [55, 52], [57, 55], [50], [3, 6], [21, 30],
      [58, 60, 96], [107, 107], [40], [15], [4]];
    const crossings: [number, number, number][] = [];
    epochs.forEach((epoch, i) => epoch.forEach((dx, j) => {
      burst.sample(dir * dx, 0, i * 33, 950);
      const step = burst.consumeStep();
      if (step) crossings.push([i, j, step]);
    }));
    expect(crossings).toEqual([[1, 1, dir], [7, 1, dir]]);
  });

  it("does not rearm after a sharp dip and an unconfirmed spike", () => {
    expect(replay([[64], [50], [3, 6], [80, 85], [4], [2]])).toEqual([[0, 1]]);
  });

  it("accepts a separated, rising impulse even without a sampled decay", () => {
    expect(replay([[64], [], [], [22], [30], [16]])).toEqual([[0, 1], [5, 1]]);
  });

  it.each([3, 4])("counts a slow repeat after a pause of %i epochs", pause => {
    const epochs = [[64], ...Array.from({ length: pause - 1 }, () => []),
      ...Array.from({ length: 7 }, () => [10])];
    expect(replay(epochs, 25)).toEqual([[0, 1], [pause + 6, 1]]);
  });

  it("does not rearm on two steady epochs followed by a long decreasing tail", () => {
    expect(replay([[64], [], [], [10, 10], [10, 10], [9, 9], [8, 8], [7, 7], [6, 6]], 25))
      .toEqual([[0, 1]]);
  });

  it.each([10, 12])("rejects a separated flat tail of paired %i px packets", dx => {
    expect(replay([[64], [], [], [dx, dx-1], [dx, dx-1], [dx, dx-1], [dx, dx-1]])).toEqual([[0, 1]]);
  });

  it("accepts a slow reversal on net distance", () => {
    expect(replay([[64], ...Array.from({ length: 7 }, () => [-10])])).toEqual([[0, 1], [7, -1]]);
  });

  it("keeps partial travel across a missed 33 ms epoch", () => {
    expect(replay([[24], [24], [], [24]])).toEqual([[3, 1]]);
  });

  it("accepts a reversal before the initial stream has decayed", () => {
    expect(replay([[64], [50], [-32, -16], [-24]], 12)).toEqual([[0, 1], [3, -1]]);
  });

  it("does not page twice when a strong decaying tail resumes after silence", () => {
    const burst = new MonthWheelBurst();
    burst.sample(80, 0, 0, 400);
    expect(burst.consumeStep()).toBe(1);
    burst.sample(77, 0, 110, 400);
    burst.sample(51, 0, 122, 400);
    expect(burst.consumeStep()).toBe(0);
  });

  it("ignores decaying momentum including one late spike and small rebounds", () => {
    // A spike is larger than the threshold but not independently confirmed.
    expect(replay([[70], [48], [23], [9], [7], [4], [79], [3], [-2], [2], [1]], 12))
      .toEqual([[0, 1]]);
  });

  it("does not adopt the end of a pinch or disabled-mode burst", () => {
    const burst = new MonthWheelBurst();
    burst.sample(90, 0, 0, 400);
    burst.passThrough(100);
    burst.passThrough(370);
    expect(burst.sample(100, 0, 415, 400)).toBe(false);
    expect(burst.consumeStep()).toBe(0);
    expect(burst.sample(-80, 0, 800, 400)).toBe(true);
    expect(burst.consumeStep()).toBe(-1);
  });

  it("cannot commit a canceled session or re-arm it with residual motion", () => {
    const burst = new MonthWheelBurst();
    burst.sample(-40, 0, 0, 400);
    burst.cancel(); // render, pointer press or another interaction before crossing
    burst.sample(-80, 0, 110, 400);
    expect(burst.tracking).toBe(false);
    expect(burst.consumeStep()).toBe(0);
  });

  describe("real Chrome trackpad trace (?wheeltrace, 2026-11-28)", () => {
    type Burst = { label: string; expectedSteps: number; packets: number[][] };
    const bursts = (chromeTrace as { bursts: Burst[] }).bursts;

    // Mirrors bindMonthWheel: settle after 90 ms of silence, consume only while tracking.
    function replayTrace(packets: number[][], width: number, keepCancelable = true): number {
      const burst = new MonthWheelBurst();
      let steps = 0;
      let last = -Infinity;
      for (const [t, dx, dy, c] of packets) {
        if (burst.tracking && t - last >= MONTH_WHEEL_SETTLE_MS) burst.settle();
        last = t;
        burst.sample(dx, dy, t, width, keepCancelable ? c === 1 : true);
        if (burst.tracking && burst.consumeStep()) steps++;
      }
      return steps;
    }

    it("has both recorded scenarios", () => {
      expect(bursts.filter(b => b.label === "strong-flick")).toHaveLength(3);
      expect(bursts.filter(b => b.label === "two-fast-swipes")).toHaveLength(6);
      // Swiped without pausing: 16 strokes, one restarting with a 1 px touch after 64 ms.
      expect(bursts.filter(b => b.label === "continuous-fast-swipes").map(b => b.expectedSteps)).toEqual([12, 4]);
    });

    it.each([700, 900, 1140])("pages once per finger stroke, never per momentum (grid %i px)", width => {
      for (const b of bursts) expect(replayTrace(b.packets, width)).toBe(b.expectedSteps);
    });

    it("finds the second stroke from its silence and restart even without Chrome's cancelable signal", () => {
      for (const b of bursts) expect(replayTrace(b.packets, 1140, false)).toBe(b.expectedSteps);
    });
  });

  it("does not page on a new Chrome sequence that never accelerates", () => {
    const burst = new MonthWheelBurst();
    const steps: number[] = [];
    [[7, 1], [29, 0], [89, 0], [116, 0], [95, 0], [80, 0], [60, 0]].forEach(([dx, c], i) => {
      burst.sample(dx, 0, i * 17, 1140, c === 1);
      if (burst.tracking && burst.consumeStep()) steps.push(i);
    });
    // Restart after a silence on a fresh cancelable sequence, then only decay.
    [[20, 1], [18, 1], [15, 1], [12, 1], [9, 1], [6, 1], [3, 1]].forEach(([dx, c], i) => {
      burst.sample(dx, 0, 170 + i * 17, 1140, c === 1);
      if (burst.tracking && burst.consumeStep()) steps.push(7 + i);
    });
    expect(steps).toEqual([2]);
  });
});
