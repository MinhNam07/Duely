import { describe, expect, it } from "vitest";
import { clampPointToRect, getEdgeDir, shouldCommitSwipe } from "../src/ui/gesture";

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
