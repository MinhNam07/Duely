export type GestureEdge = "prev" | "next" | null;

export function getEdgeDir(clientX: number, clientY: number, rect: Pick<DOMRect, "left" | "right" | "top" | "bottom" | "width">, edgePx = 24): GestureEdge {
  if (clientY < rect.top - 48 || clientY > rect.bottom + 48) return null;
  if (clientX <= rect.left + edgePx) return "prev";
  if (clientX >= rect.right - edgePx) return "next";
  return null;
}

export function clampPointToRect(x: number, y: number, rect: Pick<DOMRect, "left" | "right" | "top" | "bottom">): [number, number] {
  return [Math.max(rect.left + 1, Math.min(rect.right - 1, x)), Math.max(rect.top + 1, Math.min(rect.bottom - 1, y))];
}

export function shouldCommitSwipe(dx: number, dy: number, elapsedMs: number): boolean {
  return Math.abs(dx) >= 56 || (Math.abs(dx) >= 28 && Math.abs(dx) > 1.25 * Math.abs(dy) && Math.abs(dx) / Math.max(1, elapsedMs) >= .45);
}

// WheelEvent has no end or momentum phase. Consume distance once, then look
// for evidence of a distinct pull rather than treating acceleration as input.
export const MONTH_WHEEL_SETTLE_MS = 90;
const MONTH_WHEEL_QUIET_MS = 300;
const INTENT_PX = 8;
const IMPULSE_PX = 12;
const PACKET_GROUP_MS = 8; // WebKit may deliver two packets at the same instant.
const SEPARATED_MS = 75;

export function wheelPixels(delta: number, mode: number, pageSize: number): number {
  return delta * (mode === 1 ? 16 : mode === 2 ? pageSize : 1);
}

export class MonthWheelBurst {
  private phase: "idle" | "native" | "tracking" | "tail" = "idle";
  private last = -Infinity;
  private travel = 0; // Uncapped net travel; reversals must cancel exactly.
  private width = 0;
  private intentX = 0;
  private intentY = 0;
  private lastDx = 0;
  private direction = 0;
  private candidate = 0;
  private candidateAt = 0;
  private peak = 0;
  private lowSince = Infinity;
  private confirmationFloor = 0;
  private flatEpochs = 0;
  private tailSubstantial = 0;
  private sharpDip = false;

  get tracking(): boolean { return this.phase === "tracking"; }
  // Visual offset only: the preview never moves past one adjacent page.
  get distance(): number { return Math.max(-this.width, Math.min(this.width, this.travel)); }
  offsetFrom(origin: number): number {
    // A second commit can rebase a still-visible older page beyond one width.
    return Math.max(Math.min(-this.width, origin), Math.min(Math.max(this.width, origin), origin - this.travel));
  }

  // Returns whether this packet, not merely the burst, is owned by the grid.
  // Tracking is independent of whether the browser allows preventing native scrolling.
  sample(dx: number, dy: number, now: number, width: number, cancelable = true): boolean {
    const previousTime = this.last;
    const gap = now - previousTime;
    if (gap >= MONTH_WHEEL_QUIET_MS || (this.phase === "idle" && gap >= MONTH_WHEEL_SETTLE_MS)) {
      this.phase = "idle";
      this.travel = this.intentX = this.intentY = this.candidate = 0;
      this.peak = 0;
      this.lowSince = Infinity;
      this.tailSubstantial = 0;
      this.sharpDip = false;
    }
    this.last = now;
    const horizontal = Math.abs(dx) > 1.25 * Math.abs(dy);
    if (this.phase === "tail") {
      if (Math.abs(dy) >= INTENT_PX && Math.abs(dy) > 1.25 * Math.abs(dx)) {
        this.passThrough(now);
        return false;
      }
      const magnitude = Math.abs(dx);
      const first = this.candidate;
      const impulse = horizontal && magnitude >= IMPULSE_PX;
      const aligned = first * dx > 0 && horizontal;
      if (aligned && now - this.candidateAt < PACKET_GROUP_MS) {
        if (this.flatEpochs) {
          // Paired packets look like the physical tail: require growth, not a plateau.
          this.confirmationFloor *= 1.25;
          this.flatEpochs = 0;
        }
        this.candidate += dx; // Count the pair's distance, not two confirmations.
        return cancelable;
      }
      this.candidate = 0;
      const confirmed = aligned && gap <= 60 && magnitude >= this.confirmationFloor;
      if (confirmed && this.flatEpochs === 1 && magnitude < this.confirmationFloor * 1.25) {
        // A steady pull after a pause needs three non-decreasing epochs.
        // Buffer the first two so the threshold still counts the whole pull.
        this.candidate = first + dx;
        this.candidateAt = now;
        this.confirmationFloor = magnitude;
        this.flatEpochs = 2;
        return cancelable;
      }
      if (!confirmed) {
        const reversed = Math.sign(dx) !== this.direction;
        // A sharp post-commit dip may be one epoch; otherwise require two low epochs.
        const renewed = (previousTime - this.lowSince >= PACKET_GROUP_MS ||
          (this.sharpDip && now - this.lowSince >= PACKET_GROUP_MS)) && magnitude >= Math.abs(this.lastDx) * 1.8;
        const distinctImpulse = reversed ? magnitude >= INTENT_PX : impulse && renewed;
        if (horizontal && (distinctImpulse || gap >= SEPARATED_MS)) {
          this.candidate = dx;
          this.candidateAt = now;
          this.flatEpochs = !distinctImpulse && magnitude >= INTENT_PX && magnitude <= 10 ? 1 : 0;
          this.confirmationFloor = distinctImpulse ? Math.max(reversed ? INTENT_PX : IMPULSE_PX, magnitude * .65)
            : this.flatEpochs ? magnitude : magnitude * 1.25;
        }
        const low = magnitude <= Math.min(10, this.peak * .4);
        if (low && this.tailSubstantial >= 24 && magnitude <= this.tailSubstantial * .25 &&
            Math.sign(dx) === this.direction) this.sharpDip = true;
        if (!low) {
          this.sharpDip = false;
          this.tailSubstantial = Math.sign(dx) === this.direction && horizontal ? magnitude : 0;
        }
        this.peak = Math.max(this.peak, magnitude);
        this.lowSince = low ? Math.min(this.lowSince, now) : Infinity;
        this.lastDx = dx;
        return horizontal && cancelable;
      }
      this.peak = Math.abs(first);
      this.lowSince = Infinity;
      this.tailSubstantial = 0;
      this.sharpDip = false;
      this.travel = first;
    } else if (!this.tracking) {
      if (this.phase === "native") return false;
      this.intentX += Math.abs(dx);
      this.intentY += Math.abs(dy);
      if (Math.max(this.intentX, this.intentY) >= INTENT_PX && this.intentY >= this.intentX) {
        this.passThrough(now);
        return false;
      }
      if (this.intentX < INTENT_PX || this.intentX <= 1.25 * this.intentY) {
        this.travel += dx;
        return false;
      }
    }
    this.phase = "tracking";
    this.width = width;
    this.peak = Math.max(this.peak, Math.abs(dx));
    this.lastDx = dx;
    this.travel += dx;
    return true;
  }

  passThrough(now: number): void {
    // Pinch, a held pointer, or a disabled view owns this whole burst. Its
    // remaining packets must not start paging when the blocker goes away.
    this.phase = "native";
    this.last = now;
    this.travel = 0;
  }

  cancel(): void {
    if (this.phase !== "idle" || this.intentX || this.intentY) this.passThrough(this.last);
  }

  consumeStep(): -1 | 0 | 1 {
    const threshold = Math.min(120, Math.max(56, this.width * .16));
    if (!this.tracking || Math.abs(this.travel) < threshold) return 0;
    const step = this.travel > 0 ? 1 : -1;
    this.settle();
    return step;
  }

  settle(): void {
    if (this.tracking) {
      this.direction = Math.sign(this.travel || this.lastDx);
      this.phase = "tail";
      this.candidate = this.travel = 0;
      this.tailSubstantial = 0;
      this.sharpDip = false;
    }
  }
}
