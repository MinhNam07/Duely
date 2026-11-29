# Mobile Deadline Strips Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Make dates with deadlines easy to spot in the phone month grid.

**Architecture:** Reuse the first rendered `.c-row` and its existing task colors. Render the overflow count inside that row and expose it only in the phone layout; preserve the current styles elsewhere.

**Tech Stack:** Vanilla TypeScript, CSS, Vite.

**Spec:** [2026-11-29-mobile-deadline-strips-design.md](../specs/2026-11-29-mobile-deadline-strips-design.md)

## Global Constraints

- Only the month grid below 600 px changes. Keep the seven columns, date and `!N` header, and day-detail interaction.
- Preserve task ordering, status and tag tokens; no new stored state, dependencies, commit, or deploy.

## Review Focus

- Long Vietnamese title with `+N`: only the title truncates.
- Overdue and done tasks in light/dark: existing semantics survive the compact rendering.
- Multi-day task: the span badge does not use space reserved for the title on phones.
- Empty day and adjacent-day navigation: no extra strip or hit target.
- 600 px and above and year view: no new visible count or layout change.

### Task 1: Reveal the first month row on phones

**Files:** Modify `src/ui/calendar.ts` (month rows), `styles.css` (shared row and phone rules).

- [ ] Verify the existing app at 390 px with sample data: the compact phone row is absent and dots are visible.
- [ ] Add a noninteractive `.c-row-more` with exact text `+${list.length - 1}` only on the first row when the day has at least two tasks. Keep the existing accessible description of the day and all desktop markup behavior.
- [ ] Hide `.c-row-more` by default. Below 600 px show `.c-rows`, hide `.c-dots`, and place the first row at the bottom of the cell. Suppress secondary row decorations including duration markers; keep state and tag styling. Use ellipsis on `.tx`, keep the count non-shrinking, and preserve the existing minimum row height of the day grid.
- [ ] Run `npm run typecheck`. In an isolated live browser preview, verify sample data at 320 and 390 px and at the 600 px boundary: long accented title, one and several tasks, overdue, done, multi-day, empty cells, day detail, and light/dark. Confirm month desktop and year stay unchanged. Use a visual capture at 390 px.
