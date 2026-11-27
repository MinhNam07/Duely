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
