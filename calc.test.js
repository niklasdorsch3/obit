const test = require("node:test");
const assert = require("node:assert");
require("./calc.js");
const O = globalThis.Obit;
const now = 2027;

test("2025 rate is adult social ad revenue over adult scrolling hours", () => {
  assert.ok(Math.abs(O.ratePerScrollHour(2025) - 0.717) < 0.001);
});
test("rate grows by 2% inflation and 1% real growth after 2025", () => {
  assert.ok(Math.abs(O.ratePerScrollHour(2026) / O.ratePerScrollHour(2025) - 1.0302) < 1e-9);
  assert.ok(Math.abs(O.ratePerScrollHour(2035) / O.ratePerScrollHour(2025) - 1.0302 ** 10) < 1e-9);
});
test("total matches a hand calculation", () => {
  let expected = 0;
  for (let y = 2020; y < 2072; y++) expected += O.ratePerScrollHour(y);
  expected = (expected + 0.6 * O.ratePerScrollHour(2072)) * 2 * 365;
  const got = O.lifetimeRevenue({ age: 35, screenHours: 5, scrollHours: 2, now });
  assert.ok(Math.abs(got - expected) < 0.01);
});
test("scrolling starts at 13", () => {
  const got = O.lifetimeRevenue({ age: 13, screenHours: 1, scrollHours: 1, now });
  let rates = 0.6 * O.ratePerScrollHour(2093);
  for (let y = 2027; y < 2093; y++) rates += O.ratePerScrollHour(y);
  assert.ok(Math.abs(got - 365 * rates) < 0.01);
});
test("blank scrolling uses the typical share, and zero gives zero", () => {
  assert.ok(Math.abs(O.TYPICAL_SCROLL_SHARE - 0.328) < 0.001);
  const p = { age: 35, screenHours: 5, now };
  assert.ok(Math.abs(O.lifetimeRevenue({ ...p, scrollHours: 5 * O.TYPICAL_SCROLL_SHARE }) - O.lifetimeRevenue(p)) < 0.01);
  assert.equal(O.lifetimeRevenue({ ...p, scrollHours: 0 }), 0);
});
test("every allowed age works", () => {
  assert.equal(O.YEARS_LEFT.length, 101);
  for (let age = O.MIN_AGE; age <= O.MAX_AGE; age++)
    assert.ok(O.lifetimeRevenue({ age, screenHours: 24, now }) > 0);
});
test("link round trips and holds only output", () => {
  const result = { name: "Zoë & Bob #1", total: 23900, date: "2072-03-14", version: 2 };
  const link = O.encodeResult(result);
  assert.deepEqual(O.decodeResult("#" + link), result);
  assert.deepEqual([...new URLSearchParams(link).keys()], ["name", "total", "date", "v"]);
});
test("death date falls in the expected year", () => {
  assert.equal(O.deathDate({ age: 35, now, random: 0 }), "2072-01-01");
  assert.equal(O.deathDate({ age: 35, now, random: 0.9999 }), "2072-12-30");
});
test("missing or bad dates are ignored", () => {
  for (const d of ["", "&date=2072-02-31", "&date=2072-13-01", "&date=soon"])
    assert.equal(O.decodeResult("#total=5&v=0" + d).date, null);
});
test("bad links are rejected", () => {
  for (const bad of ["", "#", "#total=-5&v=0", "#total=abc&v=0", "#total=5", "#total=99999999&v=0"])
    assert.equal(O.decodeResult(bad), null);
});
