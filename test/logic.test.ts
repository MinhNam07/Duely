import { describe, expect, it } from "vitest";
import * as DL from "../shared/logic";
import type { DeadlineItem } from "../shared/types";

const NOW = 1_700_000_000_000;

const item = (o: Partial<DeadlineItem> = {}): DeadlineItem => ({
  id: "a",
  title: "Việc",
  startDate: null,
  date: "2026-11-27",
  time: null,
  priority: "normal",
  tag: "",
  done: false,
  doneAt: null,
  updatedAt: NOW,
  ...o,
});

describe("shared/logic", () => {
  it("JSON v2 chỉ giữ locked: true cho việc chưa xong", () => {
    for (const locked of [true, false, "true", 1, undefined]) {
      for (const done of [true, false]) {
        const raw = { ...item(), done, locked };
        const cleaned = DL.cleanItem(raw);
        const imported = DL.parseImport(JSON.parse(JSON.stringify({ version: 2, items: [raw] }))).items[0];
        expect(imported).toEqual(cleaned);
        if (!done && locked === true) expect(imported.locked).toBe(true);
        else expect(imported).not.toHaveProperty("locked");
      }
    }
  });
  it("xác nhận chỉ trim hai đầu, không bỏ dấu, gộp khoảng trắng hay đổi hoa thường", () => {
    const phrase = "xác nhận đã làm xong";
    const matches = (p: string, t: string) => DL.matchesUnlockConfirmation("Hủy gói ChatGPT", p, t);
    expect(matches(` ${phrase} `, " Hủy gói ChatGPT ")).toBe(true);
    expect(matches(phrase, "Hủy gói Chatgpt")).toBe(false);
    expect(matches("xac nhan da lam xong", "Hủy gói ChatGPT")).toBe(false);
    expect(matches("xác nhận  đã làm xong", "Hủy gói ChatGPT")).toBe(false);
    expect(DL.matchesUnlockConfirmation("Dòng 1\r\nDòng 2", phrase, "Dòng 1\nDòng 2")).toBe(true);
    expect(DL.matchesUnlockConfirmation("Dòng 1\nDòng 2", phrase, "Dòng 1 Dòng 2")).toBe(false);
    expect(DL.matchesUnlockConfirmation("Dòng 1\nDòng 2", phrase, "Dòng 1\n Dòng 2")).toBe(false);
  });
  describe("recurrence", () => {
    it.each([
      ["2026-12-31", "daily", "2027-01-01"],
      ["2026-12-28", "weekly", "2027-01-04"],
      ["2026-01-31", "monthly", "2026-02-28"],
      ["2028-01-31", "monthly", "2028-02-29"],
      ["2026-12-31", "monthly", "2027-01-31"],
      ["2026-11-27", "weekdays", "2026-11-30"],
      ["2026-11-28", "weekdays", "2026-11-30"],
      ["2026-11-29", "weekdays", "2026-11-30"],
      ["2026-11-30", "weekdays", "2026-12-01"],
    ] as const)("%s %s → %s", (date, rule, expected) => expect(DL.computeNextOccurrence(date, rule)).toBe(expected));
    it("tạo bản mới độc lập, dịch cả khoảng ngày và đặt lại checklist", () => {
      const original = item({ date: "2026-01-31", startDate: "2026-01-29", recurrence: "monthly", done: true, doneAt: NOW, time: "09:00", priority: "urgent", tag: "Họp", subtasks: [{ id: "s", text: "Bước", done: true }] });
      const next = DL.createNextRecurrenceItem(original)!;
      expect(next).toMatchObject({ title: original.title, date: "2026-02-28", startDate: "2026-02-26", recurrence: "monthly", time: "09:00", priority: "urgent", tag: "Họp", done: false, doneAt: null, subtasks: [{ id: "s", text: "Bước", done: false }] });
      expect(next.id).not.toBe(original.id);
      expect(original.subtasks![0].done).toBe(true);
      expect(DL.createNextRecurrenceItem(item())).toBeNull();
    });
    it("chỉ giữ chu kỳ hợp lệ khi làm sạch", () => {
      for (const recurrence of ["daily", "weekly", "monthly", "weekdays"]) expect(DL.cleanItem({ ...item(), recurrence })?.recurrence).toBe(recurrence);
      expect(DL.cleanItem({ ...item(), recurrence: "yearly" })?.recurrence).toBeNull();
    });
    it("giữ chu kỳ khi chia sẻ", () => {
      expect(DL.fromCompact(DL.toCompact([item({ recurrence: "weekly" })])).items[0].recurrence).toBe("weekly");
    });
    it.each([
      ["lặp hàng ngày", "daily"], ["mỗi ngày", "daily"], ["lặp hàng tuần", "weekly"], ["mỗi tuần", "weekly"],
      ["lặp hàng tháng", "monthly"], ["mỗi tháng", "monthly"], ["lặp ngày làm việc", "weekdays"], ["ngày làm việc", "weekdays"],
    ])("nhận diện %s", (token, recurrence) => {
      expect(DL.parseQuickAdd(`Nộp ${token} ngày mai`, "2026-11-28", [])).toMatchObject({ cleanTitle: "Nộp", recurrence, date: "2026-11-29", matched: { recurrenceText: token, dateText: "ngày mai" } });
    });
  });
  describe("parseQuickAdd", () => {
    const tags = [{ name: "Học tập", color: "#123456" }];
    const parse = (text: string, base = "2026-11-28") => DL.parseQuickAdd(text, base, tags);
    it.each([
      ["hôm nay", "2026-11-28"], ["nay", "2026-11-28"], ["ngày mai", "2026-11-29"],
      ["mai", "2026-11-29"], ["ngày kia", "2026-11-30"], ["mốt", "2026-11-30"],
      ["thứ 2", "2026-11-30"], ["t3", "2026-12-01"], ["thứ 4", "2026-12-02"],
      ["t5", "2026-12-03"], ["thứ 6", "2026-12-04"], ["t7", "2026-11-28"],
      ["chủ nhật", "2026-11-29"], ["cn", "2026-11-29"], ["01/12", "2026-12-01"],
      ["01/01", "2027-01-01"], ["29/02/2028", "2028-02-29"],
    ])("ngày %s", (token, date) => expect(parse(`Nộp ${token}`).date).toBe(date));
    it.each([
      ["17h", "17:00"], ["17h30", "17:30"], ["17:30", "17:30"], ["9h sáng", "09:00"],
      ["9am", "09:00"], ["9pm", "21:00"], ["21:00", "21:00"], ["23h59", "23:59"],
      ["12am", "00:00"], ["12pm", "12:00"],
    ])("giờ %s", (token, time) => expect(parse(`Nộp ${token}`).time).toBe(time));
    it("tách các token và khớp nhãn không dấu", () => {
      expect(parse("Nộp bài ngày mai 17h30 #hoc-tap !gap")).toEqual({
        cleanTitle: "Nộp bài", date: "2026-11-29", time: "17:30", tag: "Học tập", urgent: true,
        matched: { dateText: "ngày mai", timeText: "17h30", tagText: "#hoc-tap", urgentText: "!gap" },
      });
      expect(parse("Nộp! #HỌC-TẬP")).toMatchObject({ cleanTitle: "Nộp", urgent: true, tag: "Học tập" });
      expect(parse("Nộp !urgent").urgent).toBe(true);
    });
    it("giữ nguyên token không hợp lệ hoặc không khớp", () => {
      expect(parse("Việc 31/02 25h #khac")).toEqual({ cleanTitle: "Việc 31/02 25h #khac", matched: {} });
      expect(parse("Ngày mai", "không hợp lệ").date).toBeUndefined();
    });
  });
  it("ngày: validKey, diff, addDays, fmt", () => {
    expect(DL.validKey("2026-02-28")).toBe(true);
    expect(DL.validKey("2026-02-30")).toBe(false);
    expect(DL.validKey("2026-1-01")).toBe(false);
    expect(DL.diff("2026-03-28", "2026-03-30")).toBe(2);
    expect(DL.diff("2026-12-31", "2027-01-01")).toBe(1);
    expect(DL.addDays("2026-02-28", 1)).toBe("2026-03-01");
    expect(DL.addDays("2028-02-28", 1)).toBe("2028-02-29");
    expect(DL.fmt("2026-11-07")).toBe("07/11/2026");
    expect(DL.longFmt("2026-11-27")).toBe("Thứ Sáu, 27/11/2026");
    expect(DL.isoWeek("2026-01-01")).toBe(1);
    expect(DL.dayOfYear("2026-12-31")).toBe(365);
  });

  it("cleanItem: làm sạch và từ chối dữ liệu sai", () => {
    expect(DL.cleanItem(null)).toBeNull();
    expect(DL.cleanItem({ title: "  ", date: "2026-11-27" })).toBeNull();
    expect(DL.cleanItem({ title: "x", date: "2026-02-30" })).toBeNull();
    const c = DL.cleanItem(
      {
        id: "x1",
        title: "  Nộp  ",
        date: "2026-11-27",
        time: "25:00",
        priority: "high",
        tag: "##Công   việc",
        done: true,
      },
      NOW,
    );
    expect(c).not.toBeNull();
    expect(c?.title).toBe("Nộp");
    expect(c?.time).toBeNull();
    expect(c?.priority).toBe("normal");
    expect(c?.tag).toBe("Công việc");
    expect(c?.doneAt).toBe(NOW);
    expect(DL.cleanItem({ title: "x".repeat(900), date: "2026-11-27" })?.title.length).toBe(DL.TITLE_MAX);
  });

  it("cleanItem và subtaskProgress làm sạch checklist, tương thích dữ liệu cũ", () => {
    expect(DL.subtaskProgress(item())).toBeNull();
    const cleaned = DL.cleanItem({ ...item(), subtasks: [
      { id: "one", text: "  Bước một  ", done: true },
      { id: "two", text: "x".repeat(150), done: "yes" },
      { id: "bad", text: "   ", done: true },
    ] })!;
    expect(cleaned.subtasks).toEqual([
      { id: "one", text: "Bước một", done: true },
      { id: "two", text: "x".repeat(120), done: false },
    ]);
    expect(DL.subtaskProgress(cleaned)).toEqual({ total: 2, done: 1, pct: 50 });
    const many = DL.cleanItem({ ...item(), subtasks: Array.from({ length: 25 }, (_, i) => ({ id: String(i), text: "x", done: false })) })!;
    expect(many.subtasks).toHaveLength(20);
    expect(DL.cleanItem(item())?.subtasks).toBeUndefined();
    const shared = DL.fromCompact(DL.toCompact([cleaned]), NOW).items[0];
    expect(shared.subtasks).toEqual(cleaned.subtasks);
  });

  it("cleanV2: id trùng được cấp lại, giới hạn MAX_ITEMS", () => {
    const r = DL.cleanV2({ version: 2, items: [item(), item(), { bad: 1 }] }, NOW);
    expect(r.items.length).toBe(2);
    expect(r.items[0].id).not.toBe(r.items[1].id);
    expect(r.invalid).toBe(1);
    const many = Array.from({ length: DL.MAX_ITEMS + 5 }, (_, i) => item({ id: "i" + i }));
    const big = DL.cleanV2(many, NOW);
    expect(big.items.length).toBe(DL.MAX_ITEMS);
    expect(big.skipped).toBe(5);
  });

  it("nhãn: normalizeTagName, tagKey, normalizeHex, cleanTags", () => {
    expect(DL.tagKey("Công Việc")).toBe("cong-viec");
    expect(DL.tagKey("công-việc")).toBe("cong-viec");
    expect(DL.tagKey("Đọc sách")).toBe("doc-sach");
    expect(DL.tagKey("🔥")).toBe("raw:🔥");
    expect(DL.tagKey("   ")).toBe("");
    expect(DL.normalizeHex("ABCDEF")).toBe("#abcdef");
    expect(DL.normalizeHex("#abc")).toBeNull();
    const tags = DL.cleanTags([
      { name: "Họp", color: "#FF0000" },
      { name: "họp", color: "#00ff00" },
      { name: "X", color: "red" },
      null,
    ]);
    expect(tags).toEqual([
      { name: "Họp", color: "#ff0000" },
      { name: "X", color: "#7a7872" },
    ]);
  });

  it("migrateV1 và parseImport", () => {
    const v1 = { version: 1, notes: { "2026-11-27": ["A", "B", 3], bad: ["C"] } };
    const r = DL.migrateV1(v1, NOW);
    expect(r.items.map((i) => i.title)).toEqual(["A", "B"]);
    expect(DL.parseImport({ "2026-11-27": ["Trần"] }, NOW).items.length).toBe(1);
    const p = DL.parseImport({ version: 2, items: [item()], tags: [{ name: "Họp", color: "#123456" }] }, NOW);
    expect(p.tags?.length).toBe(1);
    expect(DL.parseImport({ version: 2, items: [item()] }, NOW).tags).toBeNull();
    expect(() => DL.parseImport({ version: 2, items: [] })).toThrow(/empty/);
    expect(() => DL.parseImport(null)).toThrow(/format/);
  });

  it("quá hạn và badge", () => {
    const T = "2026-11-27";
    expect(DL.isOverdue(item({ date: "2026-11-26" }), T, "08:00")).toBe(true);
    expect(DL.isOverdue(item({ time: "08:00" }), T, "09:00")).toBe(true);
    expect(DL.isOverdue(item({ time: "10:00" }), T, "09:00")).toBe(false);
    expect(DL.isOverdue(item({ date: "2026-11-01", done: true }), T, "09:00")).toBe(false);
    expect(DL.badge(item({ date: "2026-11-24" }), T, "09:00")).toEqual({ text: "QUÁ 3 NGÀY", kind: "over" });
    expect(DL.badge(item({ time: "08:00" }), T, "09:00")).toEqual({ text: "QUÁ GIỜ", kind: "over" });
    expect(DL.badge(item(), T, "09:00")).toEqual({ text: "HÔM NAY", kind: "today" });
    expect(DL.badge(item({ date: "2026-12-01" }), T, "09:00")).toEqual({ text: "CÒN 4 NGÀY", kind: "left" });
    expect(DL.badge(item({ done: true }), T, "09:00")).toBeNull();
    expect(DL.dayInfo([item(), item({ done: true }), item({ time: "01:00" })], T, "09:00")).toEqual({
      total: 3,
      open: 1,
      overdue: 1,
      done: 1,
    });
  });

  it("sắp xếp", () => {
    const list = [
      item({ id: "1", time: null }),
      item({ id: "2", time: "09:00" }),
      item({ id: "3", time: "09:00", priority: "urgent" }),
      item({ id: "4", done: true }),
    ];
    expect(DL.sortDay(list).map((i) => i.id)).toEqual(["3", "2", "1", "4"]);
    const day = [
      item({ id: "n8", time: "08:00" }),
      item({ id: "uT", time: null, priority: "urgent" }),
      item({ id: "u17", time: "17:00", priority: "urgent" }),
    ];
    expect(DL.sortDay(day).map((i) => i.id)).toEqual(["u17", "uT", "n8"]);
    const ag = [item({ id: "b", date: "2026-11-28" }), item({ id: "a", date: "2026-11-26" })];
    expect(DL.sortAgenda(ag).map((i) => i.id)).toEqual(["a", "b"]);
    const mix = [
      item({ id: "late", date: "2026-11-28", time: "08:00", priority: "urgent" }),
      item({ id: "n9", date: "2026-11-27", time: "09:00" }),
      item({ id: "nT", date: "2026-11-27", time: null }),
      item({ id: "u17", date: "2026-11-27", time: "17:00", priority: "urgent" }),
      item({ id: "n8", date: "2026-11-27", time: "08:00" }),
    ];
    expect(DL.sortAgenda(mix).map((i) => i.id)).toEqual(["u17", "n8", "n9", "nT", "late"]);
    const dn = [item({ id: "x", done: true, doneAt: 1 }), item({ id: "y", done: true, doneAt: 5 })];
    expect(DL.sortDone(dn).map((i) => i.id)).toEqual(["y", "x"]);
  });

  it("agendaList và summary", () => {
    const T = "2026-11-27";
    const items = [
      item({ id: "over", date: "2026-11-20" }),
      item({ id: "soon", date: "2026-12-04", tag: "Họp" }),
      item({ id: "far", date: "2026-12-05" }),
      item({ id: "done", done: true, doneAt: 1 }),
    ];
    const ids = (f: Parameters<typeof DL.agendaList>[1]) => DL.agendaList(items, f, T, "09:00").map((i) => i.id);
    expect(ids("todo")).toEqual(["over", "soon"]);
    expect(ids("overdue")).toEqual(["over"]);
    expect(ids("open")).toEqual(["over", "soon", "far"]);
    expect(ids("done")).toEqual(["done"]);
    expect(ids("soon")).toEqual(["soon"]);
    expect(ids("upcoming")).toEqual(["soon", "far"]);
    expect(ids("soon").length).toBe(DL.summary(items, T, "09:00").soon);
    const dueNow = [item({ id: "past-time", date: T, time: "08:00" }), item({ id: "later", date: T, time: "18:00" })];
    expect(DL.agendaList(dueNow, "soon", T, "09:00").map((i) => i.id)).toEqual(["later"]);
    expect(DL.agendaList(items, "open", T, "09:00", "#HỌP").map((i) => i.id)).toEqual(["soon"]);
    expect(DL.agendaList(items, "open", T, "09:00", "Học").map((i) => i.id)).toEqual([]);
    expect(DL.agendaList(items, "open", T, "09:00", "họp").map((i) => i.id)).toEqual(["soon"]);
    expect(DL.summary(items, T, "09:00")).toEqual({ overdue: 1, soon: 1, todo: 2 });
    expect(DL.allTags(items)).toEqual(["Họp"]);
  });

  it("mergeItems: theo id/updatedAt và loại trùng nội dung", () => {
    const local = [item({ id: "a", title: "Cũ", updatedAt: 10 })];
    const r = DL.mergeItems(local, [
      item({ id: "a", title: "Mới", updatedAt: 20 }),
      item({ id: "b", title: "Mới", updatedAt: 1 }),
      item({ id: "c", title: "Khác", updatedAt: 1 }),
    ]);
    expect([r.added, r.updated, r.same]).toEqual([1, 1, 1]);
    expect(r.items.map((i) => i.title)).toEqual(["Mới", "Khác"]);
    const older = DL.mergeItems(local, [item({ id: "a", title: "Cũ hơn", updatedAt: 5 })]);
    expect(older.items[0].title).toBe("Cũ");
    expect(local[0].title).toBe("Cũ");
  });

  it("link chia sẻ #plan=: mã hóa/giải mã và tương thích v1", async () => {
    const src = [
      item({ title: "Nộp báo cáo", time: "17:00", priority: "urgent", tag: "Báo cáo" }),
      item({ id: "d", title: "Xong rồi", done: true }),
    ];
    const token = await DL.encodePlan(DL.toCompact(src));
    expect(token).toMatch(/^[zr][A-Za-z0-9_-]+$/);
    const r = await DL.decodePlan(token, NOW);
    expect(r.items.map((i) => [i.title, i.time, i.priority, i.tag, i.done])).toEqual([
      ["Nộp báo cáo", "17:00", "urgent", "Báo cáo", false],
      ["Xong rồi", null, "normal", "", true],
    ]);
    const raw = "r" + Buffer.from(JSON.stringify({ "2026-11-27": ["Ghi chú cũ"] })).toString("base64url");
    expect((await DL.decodePlan(raw, NOW)).items[0].title).toBe("Ghi chú cũ");
    await expect(DL.decodePlan("xabc")).rejects.toThrow(/format/);
  });

  it("bia mộ: cleanTombs, trackDeletes", () => {
    const now = 1_800_000_000_000;
    const t = DL.cleanTombs(
      { a: now - 1000, old: now - DL.TOMB_TTL - 1, bad: "x", "": now, future: now + 2 * 864e5 },
      now,
    );
    expect(t).toEqual({ a: now - 1000 });
    expect(DL.cleanTombs(null)).toEqual({});
    const before = [item({ id: "a" }), item({ id: "b", updatedAt: now })];
    const r = DL.trackDeletes(before, [before[0]], {}, now);
    expect(r.tombs).toEqual({ b: now });
    const u = DL.trackDeletes([before[0]], [before[0], item({ id: "b", updatedAt: 5 })], r.tombs, now + 10);
    expect(u.tombs).toEqual({});
    expect(u.items[1].updatedAt).toBe(now + 10);
    expect(u.items[0].updatedAt).toBe(NOW);
    const fastDelete = DL.trackDeletes([item({ id: "b", updatedAt: now + 2 })], [], {}, now);
    expect(fastDelete.tombs.b).toBe(now + 2);
    const fastUndo = DL.trackDeletes([], [item({ id: "b", updatedAt: now + 2 })], fastDelete.tombs, now);
    expect(fastUndo.items[0].updatedAt).toBeGreaterThan(fastDelete.tombs.b);
  });

  it("mergeItems với bia mộ: xóa lan truyền, không hồi sinh, giao hoán, lũy đẳng", () => {
    const A = item({ id: "a", title: "A", updatedAt: 100 });
    const B = item({ id: "b", title: "B", updatedAt: 100 });
    const m1 = DL.mergeItems([A, B], [A], {}, { b: 200 });
    expect(m1.items.map((i) => i.id)).toEqual(["a"]);
    expect(m1.removed).toBe(1);
    expect(m1.tombs).toEqual({ b: 200 });
    const m2 = DL.mergeItems([A], [A, B], { b: 200 }, {});
    expect(m2.items.map((i) => i.id)).toEqual(["a"]);
    expect(m2.added).toBe(0);
    const B2 = item({ id: "b", title: "B sửa", updatedAt: 300 });
    const m3 = DL.mergeItems([A], [B2], { b: 200 }, {});
    expect(m3.items.map((i) => i.title)).toEqual(["A", "B sửa"]);
    expect(m3.tombs).toEqual({});
    const C = item({ id: "c", title: "C", updatedAt: 150 });
    const x = DL.mergeItems([A, B], [A, C], {}, { b: 200 });
    const y = DL.mergeItems([A, C], [A, B], { b: 200 }, {});
    const norm = (r: ReturnType<typeof DL.mergeItems>) => r.items.map((i) => i.id + ":" + i.updatedAt).sort();
    expect(norm(x)).toEqual(norm(y));
    expect(x.tombs).toEqual(y.tombs);
    const again = DL.mergeItems(x.items, x.items, x.tombs, x.tombs);
    expect(norm(again)).toEqual(norm(x));
    expect([again.added, again.updated, again.removed]).toEqual([0, 0, 0]);
  });

  it("parseImport đọc tombs từ file", () => {
    const p = DL.parseImport({ version: 2, items: [item()], tombs: { z: NOW - 10 } }, NOW);
    expect(p.tombs).toEqual({ z: NOW - 10 });
    expect(DL.parseImport({ version: 2, items: [item()] }, NOW).tombs).toEqual({});
  });

  it("toICS: VEVENT, VALARM, escape, gấp dòng, bỏ mục đã xong", () => {
    const list = [
      item({ id: "t1", title: "Nộp báo cáo, quý; IV", time: "17:00", priority: "urgent", tag: "Báo cáo" }),
      item({ id: "t2", title: "Sinh nhật", date: "2026-12-31" }),
      item({ id: "t3", title: "Đã xong", done: true }),
      item({ id: "t4", title: "Muộn", time: "23:50" }),
    ];
    const { text, count } = DL.toICS(list, Date.UTC(2026, 10, 27, 1, 2, 3));
    expect(count).toBe(3);
    expect(text.startsWith("BEGIN:VCALENDAR\r\n") && text.endsWith("END:VCALENDAR\r\n")).toBe(true);
    expect(text.includes("Đã xong")).toBe(false);
    expect(text).toMatch(/UID:t1@lich-deadline/);
    expect(text).toMatch(/DTSTART;TZID=Asia\/Ho_Chi_Minh:20261127T170000\r\nDTEND;TZID=Asia\/Ho_Chi_Minh:20261127T173000/);
    expect(text).toMatch(/SUMMARY:\[Gấp\] Nộp báo cáo\\, quý\\; IV/);
    expect(text).toMatch(/TRIGGER;RELATED=START:-PT30M/);
    expect(text).toMatch(/TRIGGER;RELATED=START:-P1D/);
    expect(text).toMatch(/DTSTART;VALUE=DATE:20261231\r\nDTEND;VALUE=DATE:20270101/);
    expect(text).toMatch(/TRIGGER;RELATED=START:PT9H/);
    expect(text).toMatch(/DTEND;TZID=Asia\/Ho_Chi_Minh:20261127T235900/);
    expect(text).toMatch(/DTSTAMP:20261127T010203Z/);
    const enc = new TextEncoder();
    for (const line of text.split("\r\n")) expect(enc.encode(line).length).toBeLessThanOrEqual(75);
    const long = DL.toICS([item({ title: "Dài ".repeat(60) })]).text;
    expect(long).toMatch(/\r\n /);
    const unfolded = long.replace(/\r\n /g, "");
    expect(
      unfolded.includes("SUMMARY:" + "Dài ".repeat(60).trimEnd()) || unfolded.includes("SUMMARY:" + "Dài ".repeat(60)),
    ).toBe(true);
  });

  it("lên lại kế hoạch: replanOptions, openLoad, replanTo", () => {
    expect(DL.replanOptions("2026-11-27").map((o) => o.date)).toEqual([
      "2026-11-27",
      "2026-11-28",
      "2026-11-30",
      "2026-12-04",
    ]);
    expect(DL.replanOptions("2026-11-30")[2].date).toBe("2026-12-07");
    expect(DL.replanOptions("2026-11-29")[2].date).toBe("2026-11-30");
    const list = [
      item({ id: "a" }),
      item({ id: "b" }),
      item({ id: "c", done: true }),
      item({ id: "d", date: "2026-11-28" }),
    ];
    expect(DL.openLoad(list, "2026-11-27")).toBe(2);
    expect(DL.openLoad(list, "2026-11-27", new Set(["a"]))).toBe(1);
    const past = item({ date: "2026-11-20", time: "08:00", done: false });
    expect(DL.replanTo(past, "2026-11-27", "2026-11-27", "09:00", 5).time).toBeNull();
    expect(DL.replanTo(past, "2026-11-28", "2026-11-27", "09:00", 5).time).toBe("08:00");
    const r = DL.replanTo(item({ time: "17:00" }), "2026-11-27", "2026-11-27", "09:00", 5);
    expect([r.time, r.updatedAt, r.done]).toEqual(["17:00", 5, false]);
  });

  it("tìm kiếm không phân biệt dấu: fold, matchesQuery", () => {
    expect(DL.fold("Họp Đội NHÓM")).toBe("hop doi nhom");
    const hop = item({ title: "Họp nhóm sáng", tag: "họp" });
    const demo = item({ title: "Demo sản phẩm", tag: "họp" });
    const tax = item({ title: "Nộp thuế", tag: "" });
    expect(DL.matchesQuery(hop, "hop")).toBe(true);
    expect(DL.matchesQuery(demo, "hop")).toBe(true);
    expect(DL.matchesQuery(tax, "NOP THUE")).toBe(true);
    expect(DL.matchesQuery(demo, "#HỌP")).toBe(true);
    expect(DL.matchesQuery(tax, "#thue")).toBe(false);
    expect(DL.matchesQuery(tax, "   ")).toBe(true);
    expect(DL.matchesQuery(tax, "họp")).toBe(false);
  });

  it("khoảng ngày: cleanItem.startDate, spansDay, spanInfo, overlapsRange", () => {
    const single = DL.cleanItem({ title: "1 ngày", date: "2026-11-27", startDate: "2026-11-27" }, NOW);
    expect(single?.startDate).toBeNull();
    const inv = DL.cleanItem({ title: "Ngược", date: "2026-11-27", startDate: "2026-11-29" }, NOW);
    expect(inv?.startDate).toBeNull();
    const bad = DL.cleanItem({ title: "Sai", date: "2026-11-27", startDate: "2026-02-30" }, NOW);
    expect(bad?.startDate).toBeNull();

    const span = DL.cleanItem({ title: "Sprint", startDate: "2026-11-25", date: "2026-11-28" }, NOW)!;
    expect(span.startDate).toBe("2026-11-25");
    expect(DL.spansDay(span, "2026-11-24")).toBe(false);
    expect(DL.spansDay(span, "2026-11-25")).toBe(true);
    expect(DL.spansDay(span, "2026-11-26")).toBe(true);
    expect(DL.spansDay(span, "2026-11-28")).toBe(true);
    expect(DL.spansDay(span, "2026-11-29")).toBe(false);

    expect(DL.spanInfo(span, "2026-11-25")).toEqual({ isSpan: true, totalDays: 4, dayIndex: 1, role: "start" });
    expect(DL.spanInfo(span, "2026-11-27")).toEqual({ isSpan: true, totalDays: 4, dayIndex: 3, role: "mid" });
    expect(DL.spanInfo(span, "2026-11-28")).toEqual({ isSpan: true, totalDays: 4, dayIndex: 4, role: "end" });
    expect(DL.spanInfo(single!, "2026-11-27")).toEqual({ isSpan: false, totalDays: 1, dayIndex: 1, role: "single" });

    expect(DL.overlapsRange(span, "2026-11-20", "2026-11-24")).toBe(false);
    expect(DL.overlapsRange(span, "2026-11-20", "2026-11-25")).toBe(true);
    expect(DL.overlapsRange(span, "2026-11-26", "2026-11-27")).toBe(true);
    expect(DL.overlapsRange(span, "2026-11-28", "2026-12-01")).toBe(true);
    expect(DL.overlapsRange(span, "2026-11-29", "2026-12-01")).toBe(false);
  });

  it("khoảng ngày tương thích: replanTo, dupKey, toCompact/fromCompact, toICS", async () => {
    const span = DL.cleanItem({ id: "s1", title: "Kéo dài", startDate: "2026-11-20", date: "2026-11-23" }, NOW)!;
    const moved = DL.replanTo(span, "2026-11-30", "2026-11-27", "09:00", NOW + 10);
    expect(moved.date).toBe("2026-11-30");
    expect(moved.startDate).toBe("2026-11-27");

    const sameDueDiffStart = DL.cleanItem({ id: "s2", title: "Kéo dài", startDate: "2026-11-21", date: "2026-11-23" }, NOW)!;
    expect(DL.dupKey(span)).not.toBe(DL.dupKey(sameDueDiffStart));
    const merged = DL.mergeItems([span], [sameDueDiffStart]);
    expect(merged.added).toBe(1);

    const single = DL.cleanItem({ id: "d1", title: "Đơn", date: "2026-11-27" }, NOW)!;
    const compact = DL.toCompact([single, span]);
    expect(compact.d[0].length).toBe(6);
    expect(compact.d[1].length).toBe(7);
    const decoded = await DL.decodePlan(await DL.encodePlan(compact), NOW);
    expect(decoded.items[0].startDate).toBeNull();
    expect(decoded.items[1].startDate).toBe("2026-11-20");
    expect(decoded.items[1].date).toBe("2026-11-23");

    const timedSpan = DL.cleanItem(
      { id: "s3", title: "Có giờ", startDate: "2026-11-25", date: "2026-11-27", time: "15:00" },
      NOW,
    )!;
    const ics = DL.toICS([span, timedSpan], Date.UTC(2026, 10, 27, 1, 2, 3)).text;
    expect(ics).toMatch(/DTSTART;VALUE=DATE:20261120\r\nDTEND;VALUE=DATE:20261124/);
    expect(ics).toMatch(/DESCRIPTION:Khoảng thực hiện: 25\/11\/2026 - 27\/11\/2026/);
  });
});
