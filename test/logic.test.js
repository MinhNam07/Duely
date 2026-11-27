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
  const ag = [item({ id: "b", date: "2026-11-28" }), item({ id: "a", date: "2026-11-26" })];
  assert.deepEqual(DL.sortAgenda(ag).map(i => i.id), ["a", "b"]);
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
