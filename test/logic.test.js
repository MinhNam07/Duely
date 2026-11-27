// Test cho các hàm thuần trong logic.js. Chạy: node --test test/
const test = require("node:test");
const assert = require("node:assert/strict");
const DL = require("../logic.js");

const NOW = 1_700_000_000_000;
const item = (o = {}) => ({ id: "a", title: "Việc", date: "2026-11-27", time: null, priority: "normal", tag: "", done: false, doneAt: null, updatedAt: NOW, ...o });

test("ngày: validKey, diff, addDays, fmt", () => {
  assert.equal(DL.validKey("2026-02-28"), true);
  assert.equal(DL.validKey("2026-02-30"), false);
  assert.equal(DL.validKey("2026-1-01"), false);
  assert.equal(DL.diff("2026-03-28", "2026-03-30"), 2);
  assert.equal(DL.diff("2026-12-31", "2027-01-01"), 1);
  assert.equal(DL.addDays("2026-02-28", 1), "2026-03-01");
  assert.equal(DL.addDays("2028-02-28", 1), "2028-02-29");
  assert.equal(DL.fmt("2026-11-07"), "07/11/2026");
  assert.equal(DL.longFmt("2026-11-27"), "Thứ Sáu, 27/11/2026");
  assert.equal(DL.isoWeek("2026-01-01"), 1);
  assert.equal(DL.dayOfYear("2026-12-31"), 365);
});

test("cleanItem: làm sạch và từ chối dữ liệu sai", () => {
  assert.equal(DL.cleanItem(null), null);
  assert.equal(DL.cleanItem({ title: "  ", date: "2026-11-27" }), null);
  assert.equal(DL.cleanItem({ title: "x", date: "2026-02-30" }), null);
  const c = DL.cleanItem({ id: "x1", title: "  Nộp  ", date: "2026-11-27", time: "25:00", priority: "high", tag: "##Công   việc", done: true }, NOW);
  assert.equal(c.title, "Nộp");
  assert.equal(c.time, null);
  assert.equal(c.priority, "normal");
  assert.equal(c.tag, "Công việc");
  assert.equal(c.doneAt, NOW);
  assert.equal(DL.cleanItem({ title: "x".repeat(900), date: "2026-11-27" }).title.length, DL.TITLE_MAX);
});

test("cleanV2: id trùng được cấp lại, giới hạn MAX_ITEMS", () => {
  const r = DL.cleanV2({ version: 2, items: [item(), item(), { bad: 1 }] }, NOW);
  assert.equal(r.items.length, 2);
  assert.notEqual(r.items[0].id, r.items[1].id);
  assert.equal(r.invalid, 1);
  const many = Array.from({ length: DL.MAX_ITEMS + 5 }, (_, i) => item({ id: "i" + i }));
  const big = DL.cleanV2(many, NOW);
  assert.equal(big.items.length, DL.MAX_ITEMS);
  assert.equal(big.skipped, 5);
});

test("nhãn: normalizeTagName, tagKey, normalizeHex, cleanTags", () => {
  assert.equal(DL.tagKey("Công Việc"), "cong-viec");
  assert.equal(DL.tagKey("công-việc"), "cong-viec");
  assert.equal(DL.tagKey("Đọc sách"), "doc-sach");
  assert.equal(DL.tagKey("🔥"), "raw:🔥");
  assert.equal(DL.tagKey("   "), "");
  assert.equal(DL.normalizeHex("ABCDEF"), "#abcdef");
  assert.equal(DL.normalizeHex("#abc"), null);
  const tags = DL.cleanTags([{ name: "Họp", color: "#FF0000" }, { name: "họp", color: "#00ff00" }, { name: "X", color: "red" }, null]);
  assert.deepEqual(tags, [{ name: "Họp", color: "#ff0000" }, { name: "X", color: "#7a7872" }]);
});

test("migrateV1 và parseImport", () => {
  const v1 = { version: 1, notes: { "2026-11-27": ["A", "B", 3], "bad": ["C"] } };
  const r = DL.migrateV1(v1, NOW);
  assert.deepEqual(r.items.map(i => i.title), ["A", "B"]);
  assert.equal(DL.parseImport({ "2026-11-27": ["Trần"] }, NOW).items.length, 1);
  const p = DL.parseImport({ version: 2, items: [item()], tags: [{ name: "Họp", color: "#123456" }] }, NOW);
  assert.equal(p.tags.length, 1);
  assert.equal(DL.parseImport({ version: 2, items: [item()] }, NOW).tags, null);
  assert.throws(() => DL.parseImport({ version: 2, items: [] }), /empty/);
  assert.throws(() => DL.parseImport(null), /format/);
});

test("quá hạn và badge", () => {
  const T = "2026-11-27";
  assert.equal(DL.isOverdue(item({ date: "2026-11-26" }), T, "08:00"), true);
  assert.equal(DL.isOverdue(item({ time: "08:00" }), T, "09:00"), true);
  assert.equal(DL.isOverdue(item({ time: "10:00" }), T, "09:00"), false);
  assert.equal(DL.isOverdue(item({ date: "2026-11-01", done: true }), T, "09:00"), false);
  assert.deepEqual(DL.badge(item({ date: "2026-11-24" }), T, "09:00"), { text: "QUÁ 3 NGÀY", kind: "over" });
  assert.deepEqual(DL.badge(item({ time: "08:00" }), T, "09:00"), { text: "QUÁ GIỜ", kind: "over" });
  assert.deepEqual(DL.badge(item(), T, "09:00"), { text: "HÔM NAY", kind: "today" });
  assert.deepEqual(DL.badge(item({ date: "2026-12-01" }), T, "09:00"), { text: "CÒN 4 NGÀY", kind: "left" });
  assert.equal(DL.badge(item({ done: true }), T, "09:00"), null);
  assert.deepEqual(DL.dayInfo([item(), item({ done: true }), item({ time: "01:00" })], T, "09:00"), { total: 3, open: 1, overdue: 1, done: 1 });
});

test("sắp xếp", () => {
  const list = [
    item({ id: "1", time: null }),
    item({ id: "2", time: "09:00" }),
    item({ id: "3", time: "09:00", priority: "urgent" }),
    item({ id: "4", done: true }),
  ];
  assert.deepEqual(DL.sortDay(list).map(i => i.id), ["3", "2", "1", "4"]);
  const day = [item({ id: "n8", time: "08:00" }), item({ id: "uT", time: null, priority: "urgent" }), item({ id: "u17", time: "17:00", priority: "urgent" })];
  assert.deepEqual(DL.sortDay(day).map(i => i.id), ["u17", "uT", "n8"], "trong ngày: Gấp trước, rồi giờ");
  const ag = [item({ id: "b", date: "2026-11-28" }), item({ id: "a", date: "2026-11-26" })];
  assert.deepEqual(DL.sortAgenda(ag).map(i => i.id), ["a", "b"]);
  const mix = [
    item({ id: "late", date: "2026-11-28", time: "08:00", priority: "urgent" }),
    item({ id: "n9", date: "2026-11-27", time: "09:00" }),
    item({ id: "nT", date: "2026-11-27", time: null }),
    item({ id: "u17", date: "2026-11-27", time: "17:00", priority: "urgent" }),
    item({ id: "n8", date: "2026-11-27", time: "08:00" }),
  ];
  assert.deepEqual(DL.sortAgenda(mix).map(i => i.id), ["u17", "n8", "n9", "nT", "late"], "ngày → Gấp → giờ, không giờ cuối");
  const dn = [item({ id: "x", done: true, doneAt: 1 }), item({ id: "y", done: true, doneAt: 5 })];
  assert.deepEqual(DL.sortDone(dn).map(i => i.id), ["y", "x"]);
});

test("agendaList và summary", () => {
  const T = "2026-11-27";
  const items = [
    item({ id: "over", date: "2026-11-20" }),
    item({ id: "soon", date: "2026-12-04", tag: "Họp" }),
    item({ id: "far", date: "2026-12-05" }),
    item({ id: "done", done: true, doneAt: 1 }),
  ];
  const ids = f => DL.agendaList(items, f, T, "09:00").map(i => i.id);
  assert.deepEqual(ids("todo"), ["over", "soon"]);
  assert.deepEqual(ids("overdue"), ["over"]);
  assert.deepEqual(ids("open"), ["over", "soon", "far"]);
  assert.deepEqual(ids("done"), ["done"]);
  assert.deepEqual(ids("soon"), ["soon"], "soon = todo trừ quá hạn");
  assert.deepEqual(ids("upcoming"), ["soon", "far"], "upcoming = open trừ quá hạn");
  assert.equal(ids("soon").length, DL.summary(items, T, "09:00").soon, "pill 7 ngày tới khớp danh sách");
  const dueNow = [item({ id: "past-time", date: T, time: "08:00" }), item({ id: "later", date: T, time: "18:00" })];
  assert.deepEqual(DL.agendaList(dueNow, "soon", T, "09:00").map(i => i.id), ["later"], "hôm nay quá giờ thuộc Quá hạn");
  assert.deepEqual(DL.agendaList(items, "open", T, "09:00", "#HỌP").map(i => i.id), ["soon"], "bỏ # và không phân biệt hoa thường");
  assert.deepEqual(DL.agendaList(items, "open", T, "09:00", "Học").map(i => i.id), []);
  assert.deepEqual(DL.agendaList(items, "open", T, "09:00", "họp").map(i => i.id), ["soon"]);
  assert.deepEqual(DL.summary(items, T, "09:00"), { overdue: 1, soon: 1, todo: 2 });
  assert.deepEqual(DL.allTags(items), ["Họp"]);
});

test("mergeItems: theo id/updatedAt và loại trùng nội dung", () => {
  const local = [item({ id: "a", title: "Cũ", updatedAt: 10 })];
  const r = DL.mergeItems(local, [
    item({ id: "a", title: "Mới", updatedAt: 20 }),
    item({ id: "b", title: "Mới", updatedAt: 1 }),
    item({ id: "c", title: "Khác", updatedAt: 1 }),
  ]);
  assert.deepEqual([r.added, r.updated, r.same], [1, 1, 1]);
  assert.deepEqual(r.items.map(i => i.title), ["Mới", "Khác"]);
  const older = DL.mergeItems(local, [item({ id: "a", title: "Cũ hơn", updatedAt: 5 })]);
  assert.equal(older.items[0].title, "Cũ");
  assert.equal(local[0].title, "Cũ", "không sửa mảng gốc");
});

test("link chia sẻ #plan=: mã hóa/giải mã và tương thích v1", async () => {
  const src = [item({ title: "Nộp báo cáo", time: "17:00", priority: "urgent", tag: "Báo cáo" }), item({ id: "d", title: "Xong rồi", done: true })];
  const token = await DL.encodePlan(DL.toCompact(src));
  assert.match(token, /^[zr][A-Za-z0-9_-]+$/);
  const r = await DL.decodePlan(token, NOW);
  assert.deepEqual(r.items.map(i => [i.title, i.time, i.priority, i.tag, i.done]), [
    ["Nộp báo cáo", "17:00", "urgent", "Báo cáo", false],
    ["Xong rồi", null, "normal", "", true],
  ]);
  const raw = "r" + Buffer.from(JSON.stringify({ "2026-11-27": ["Ghi chú cũ"] })).toString("base64url");
  assert.equal((await DL.decodePlan(raw, NOW)).items[0].title, "Ghi chú cũ");
  await assert.rejects(DL.decodePlan("xabc"), /format/);
});

test("bia mộ: cleanTombs, trackDeletes", () => {
  const now = 1_800_000_000_000;
  const t = DL.cleanTombs({ a: now - 1000, old: now - DL.TOMB_TTL - 1, bad: "x", "": now, future: now + 2 * 864e5 }, now);
  assert.deepEqual(t, { a: now - 1000 });
  assert.deepEqual(DL.cleanTombs(null), {});
  const r = DL.trackDeletes(["a", "b"], [item({ id: "a" })], {}, now);
  assert.deepEqual(r.tombs, { b: now });
  // Hoàn tác: b xuất hiện lại → bỏ bia mộ, nâng updatedAt
  const u = DL.trackDeletes(["a"], [item({ id: "a" }), item({ id: "b", updatedAt: 5 })], r.tombs, now + 10);
  assert.deepEqual(u.tombs, {});
  assert.equal(u.items[1].updatedAt, now + 10);
  assert.equal(u.items[0].updatedAt, NOW, "mục không có bia mộ giữ nguyên");
});

test("mergeItems với bia mộ: xóa lan truyền, không hồi sinh, giao hoán, lũy đẳng", () => {
  const A = item({ id: "a", title: "A", updatedAt: 100 });
  const B = item({ id: "b", title: "B", updatedAt: 100 });
  // Máy 1 xóa b lúc 200; máy 2 vẫn còn b cũ
  const m1 = DL.mergeItems([A, B], [A], {}, { b: 200 });
  assert.deepEqual(m1.items.map(i => i.id), ["a"]);
  assert.equal(m1.removed, 1);
  assert.deepEqual(m1.tombs, { b: 200 });
  // Nhập file cũ còn b → không hồi sinh
  const m2 = DL.mergeItems([A], [A, B], { b: 200 }, {});
  assert.deepEqual(m2.items.map(i => i.id), ["a"]);
  assert.equal(m2.added, 0);
  // Sửa sau thời điểm xóa → mục thắng bia mộ
  const B2 = item({ id: "b", title: "B sửa", updatedAt: 300 });
  const m3 = DL.mergeItems([A], [B2], { b: 200 }, {});
  assert.deepEqual(m3.items.map(i => i.title), ["A", "B sửa"]);
  assert.deepEqual(m3.tombs, {});
  // Giao hoán (theo tập id + nội dung) và lũy đẳng
  const C = item({ id: "c", title: "C", updatedAt: 150 });
  const x = DL.mergeItems([A, B], [A, C], { }, { b: 200 });
  const y = DL.mergeItems([A, C], [A, B], { b: 200 }, { });
  const norm = r => r.items.map(i => i.id + ":" + i.updatedAt).sort();
  assert.deepEqual(norm(x), norm(y));
  assert.deepEqual(x.tombs, y.tombs);
  const again = DL.mergeItems(x.items, x.items, x.tombs, x.tombs);
  assert.deepEqual(norm(again), norm(x));
  assert.deepEqual([again.added, again.updated, again.removed], [0, 0, 0]);
});

test("parseImport đọc tombs từ file", () => {
  const p = DL.parseImport({ version: 2, items: [item()], tombs: { z: NOW - 10 } }, NOW);
  assert.deepEqual(p.tombs, { z: NOW - 10 });
  assert.deepEqual(DL.parseImport({ version: 2, items: [item()] }, NOW).tombs, {});
});

test("toICS: VEVENT, VALARM, escape, gấp dòng, bỏ mục đã xong", () => {
  const list = [
    item({ id: "t1", title: "Nộp báo cáo, quý; IV", time: "17:00", priority: "urgent", tag: "Báo cáo" }),
    item({ id: "t2", title: "Sinh nhật", date: "2026-12-31" }),
    item({ id: "t3", title: "Đã xong", done: true }),
    item({ id: "t4", title: "Muộn", time: "23:50" }),
  ];
  const { text, count } = DL.toICS(list, Date.UTC(2026, 10, 27, 1, 2, 3));
  assert.equal(count, 3);
  assert.ok(text.startsWith("BEGIN:VCALENDAR\r\n") && text.endsWith("END:VCALENDAR\r\n"));
  assert.ok(!text.includes("Đã xong"));
  assert.match(text, /UID:t1@lich-deadline/);
  assert.match(text, /DTSTART;TZID=Asia\/Ho_Chi_Minh:20261127T170000\r\nDTEND;TZID=Asia\/Ho_Chi_Minh:20261127T173000/);
  assert.match(text, /SUMMARY:\[Gấp\] Nộp báo cáo\\, quý\\; IV/);
  assert.match(text, /TRIGGER;RELATED=START:-PT30M/);
  assert.match(text, /TRIGGER;RELATED=START:-P1D/);
  assert.match(text, /DTSTART;VALUE=DATE:20261231\r\nDTEND;VALUE=DATE:20270101/);
  assert.match(text, /TRIGGER;RELATED=START:PT9H/);
  assert.match(text, /DTEND;TZID=Asia\/Ho_Chi_Minh:20261127T235900/, "không tràn sang ngày sau");
  assert.match(text, /DTSTAMP:20261127T010203Z/);
  const enc = new TextEncoder();
  for (const line of text.split("\r\n")) assert.ok(enc.encode(line).length <= 75, "dòng quá 75 octet: " + line);
  const long = DL.toICS([item({ title: "Dài ".repeat(60) })]).text;
  assert.match(long, /\r\n /);
  const unfolded = long.replace(/\r\n /g, "");
  assert.ok(unfolded.includes("SUMMARY:" + "Dài ".repeat(60).trimEnd()) || unfolded.includes("SUMMARY:" + "Dài ".repeat(60)));
});

test("lên lại kế hoạch: replanOptions, openLoad, replanTo", () => {
  // 2026-11-27 là Thứ Sáu → thứ Hai tới là 30/11
  assert.deepEqual(DL.replanOptions("2026-11-27").map(o => o.date), ["2026-11-27", "2026-11-28", "2026-11-30", "2026-12-04"]);
  // Hôm nay là thứ Hai → "Đầu tuần sau" là thứ Hai kế tiếp, không phải hôm nay
  assert.equal(DL.replanOptions("2026-11-30")[2].date, "2026-12-07");
  assert.equal(DL.replanOptions("2026-11-29")[2].date, "2026-11-30", "Chủ nhật → mai là thứ Hai");
  const list = [item({ id: "a" }), item({ id: "b" }), item({ id: "c", done: true }), item({ id: "d", date: "2026-11-28" })];
  assert.equal(DL.openLoad(list, "2026-11-27"), 2);
  assert.equal(DL.openLoad(list, "2026-11-27", new Set(["a"])), 1);
  const past = item({ date: "2026-11-20", time: "08:00", done: false });
  assert.equal(DL.replanTo(past, "2026-11-27", "2026-11-27", "09:00", 5).time, null, "giờ đã qua hôm nay → bỏ giờ");
  assert.equal(DL.replanTo(past, "2026-11-28", "2026-11-27", "09:00", 5).time, "08:00");
  const r = DL.replanTo(item({ time: "17:00" }), "2026-11-27", "2026-11-27", "09:00", 5);
  assert.deepEqual([r.time, r.updatedAt, r.done], ["17:00", 5, false]);
});

test("tìm kiếm không phân biệt dấu: fold, matchesQuery", () => {
  assert.equal(DL.fold("Họp Đội NHÓM"), "hop doi nhom");
  const hop = item({ title: "Họp nhóm sáng", tag: "họp" });
  const demo = item({ title: "Demo sản phẩm", tag: "họp" });
  const tax = item({ title: "Nộp thuế", tag: "" });
  assert.ok(DL.matchesQuery(hop, "hop"), "gõ không dấu vẫn khớp tên");
  assert.ok(DL.matchesQuery(demo, "hop"), "khớp qua nhãn");
  assert.ok(DL.matchesQuery(tax, "NOP THUE"), "không phân biệt hoa thường");
  assert.ok(DL.matchesQuery(demo, "#HỌP"), "# chỉ nhắm nhãn");
  assert.ok(!DL.matchesQuery(tax, "#thue"), "# không khớp tên việc");
  assert.ok(DL.matchesQuery(tax, "   "), "truy vấn rỗng khớp tất cả");
  assert.ok(!DL.matchesQuery(tax, "họp"));
});

test("khoảng ngày: cleanItem.startDate, spansDay, spanInfo, overlapsRange", () => {
  const single = DL.cleanItem({ title: "1 ngày", date: "2026-11-27", startDate: "2026-11-27" }, NOW);
  assert.equal(single.startDate, null, "startDate == date chuẩn hóa thành null");
  const inv = DL.cleanItem({ title: "Ngược", date: "2026-11-27", startDate: "2026-11-29" }, NOW);
  assert.equal(inv.startDate, null, "startDate > date chuẩn hóa thành null");
  const bad = DL.cleanItem({ title: "Sai", date: "2026-11-27", startDate: "2026-02-30" }, NOW);
  assert.equal(bad.startDate, null);

  const span = DL.cleanItem({ title: "Sprint", startDate: "2026-11-25", date: "2026-11-28" }, NOW);
  assert.equal(span.startDate, "2026-11-25");
  assert.equal(DL.spansDay(span, "2026-11-24"), false);
  assert.equal(DL.spansDay(span, "2026-11-25"), true);
  assert.equal(DL.spansDay(span, "2026-11-26"), true);
  assert.equal(DL.spansDay(span, "2026-11-28"), true);
  assert.equal(DL.spansDay(span, "2026-11-29"), false);

  assert.deepEqual(DL.spanInfo(span, "2026-11-25"), { isSpan: true, totalDays: 4, dayIndex: 1, role: "start" });
  assert.deepEqual(DL.spanInfo(span, "2026-11-27"), { isSpan: true, totalDays: 4, dayIndex: 3, role: "mid" });
  assert.deepEqual(DL.spanInfo(span, "2026-11-28"), { isSpan: true, totalDays: 4, dayIndex: 4, role: "end" });
  assert.deepEqual(DL.spanInfo(single, "2026-11-27"), { isSpan: false, totalDays: 1, dayIndex: 1, role: "single" });

  assert.equal(DL.overlapsRange(span, "2026-11-20", "2026-11-24"), false);
  assert.equal(DL.overlapsRange(span, "2026-11-20", "2026-11-25"), true);
  assert.equal(DL.overlapsRange(span, "2026-11-26", "2026-11-27"), true);
  assert.equal(DL.overlapsRange(span, "2026-11-28", "2026-12-01"), true);
  assert.equal(DL.overlapsRange(span, "2026-11-29", "2026-12-01"), false);
});

test("khoảng ngày tương thích: replanTo, dupKey, toCompact/fromCompact, toICS", async () => {
  const span = DL.cleanItem({ id: "s1", title: "Kéo dài", startDate: "2026-11-20", date: "2026-11-23" }, NOW);
  const moved = DL.replanTo(span, "2026-11-30", "2026-11-27", "09:00", NOW + 10);
  assert.equal(moved.date, "2026-11-30");
  assert.equal(moved.startDate, "2026-11-27", "giữ nguyên độ dài khoảng 4 ngày");

  const sameDueDiffStart = DL.cleanItem({ id: "s2", title: "Kéo dài", startDate: "2026-11-21", date: "2026-11-23" }, NOW);
  assert.notEqual(DL.dupKey(span), DL.dupKey(sameDueDiffStart));
  const merged = DL.mergeItems([span], [sameDueDiffStart]);
  assert.equal(merged.added, 1);

  const single = DL.cleanItem({ id: "d1", title: "Đơn", date: "2026-11-27" }, NOW);
  const compact = DL.toCompact([single, span]);
  assert.equal(compact.d[0].length, 6, "mục 1 ngày giữ nguyên 6 phần tử");
  assert.equal(compact.d[1].length, 7, "mục có khoảng nối startDate");
  const decoded = await DL.decodePlan(await DL.encodePlan(compact), NOW);
  assert.equal(decoded.items[0].startDate, null);
  assert.equal(decoded.items[1].startDate, "2026-11-20");
  assert.equal(decoded.items[1].date, "2026-11-23");

  const timedSpan = DL.cleanItem({ id: "s3", title: "Có giờ", startDate: "2026-11-25", date: "2026-11-27", time: "15:00" }, NOW);
  const ics = DL.toICS([span, timedSpan], Date.UTC(2026, 10, 27, 1, 2, 3)).text;
  assert.match(ics, /DTSTART;VALUE=DATE:20261120\r\nDTEND;VALUE=DATE:20261124/);
  assert.match(ics, /DESCRIPTION:Khoảng thực hiện: 25\/11\/2026 - 27\/11\/2026/);
});
