const test = require("node:test");
const assert = require("node:assert");
require("./countries.js");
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
  for (let y = 2020; y < 2072; y++) expected += O.ratePerScrollHour(y) * O.ageFactor(35 + y + 0.5 - now);
  expected = (expected + 0.6 * O.ratePerScrollHour(2072) * O.ageFactor(80.3)) * 2 * 365;
  const got = O.lifetimeRevenue({ age: 35, screenHours: 5, scrollHours: 2, now });
  assert.ok(Math.abs(got - expected) < 0.01);
});
test("scrolling starts at 13", () => {
  const got = O.lifetimeRevenue({ age: 13, screenHours: 1, scrollHours: 1, now });
  let rates = 0.6 * O.ratePerScrollHour(2093) * O.ageFactor(79.3);
  for (let y = 2027; y < 2093; y++) rates += O.ratePerScrollHour(y) * O.ageFactor(13.5 + y - now);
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
test("older people's scrolling is worth more", () => {
  assert.ok(Math.abs(O.ageFactor(70) / O.ageFactor(21) - Math.exp(0.57)) < 1e-9);
  assert.equal(O.ageFactor(13), O.ageFactor(21));
  assert.equal(O.ageFactor(100), O.ageFactor(70));
  assert.ok(O.ageFactor(46) < 1 && O.ageFactor(50) > 1);
});
test("country changes the total and the life expectancy", () => {
  const p = { age: 35, screenHours: 5, now };
  assert.equal(O.lifetimeRevenue({ ...p, country: "US" }), O.lifetimeRevenue(p));
  assert.equal(O.countryShare("CA"), 1);
  assert.ok(Math.abs(O.countryShare("DE") - 0.333) < 0.001);
  assert.equal(O.yearsLeft(35, "DE"), O.COUNTRIES.DE[1][5]);
  assert.ok(Math.abs(O.yearsLeft(37, "DE") - (O.COUNTRIES.DE[1][5] * 3 + O.COUNTRIES.DE[1][6] * 2) / 5) < 1e-9);
});
test("every country works at every age", () => {
  assert.ok(Object.keys(O.COUNTRIES).length > 200);
  for (const country of Object.keys(O.COUNTRIES))
    for (let age = O.MIN_AGE; age <= O.MAX_AGE; age++)
      assert.ok(O.lifetimeRevenue({ age, screenHours: 1, country, now }) > 0, country + age);
});
test("link round trips and holds only output", () => {
  const result = { name: "Zoë & Bob #1", total: 23900, hourly: 1.66, date: "2072-03-14", version: 2 };
  const link = O.encodeResult(result);
  assert.deepEqual(O.decodeResult("#" + link), result);
  assert.deepEqual([...new URLSearchParams(link).keys()], ["name", "total", "hourly", "date", "v"]);
});
test("death date falls in the expected year", () => {
  assert.equal(O.deathDate({ age: 35, now, random: 0 }), "2072-01-01");
  assert.equal(O.deathDate({ age: 35, now, random: 0.9999 }), "2072-12-30");
});
test("average per hour times hours scrolled gives the total", () => {
  const p = { age: 35, screenHours: 5, scrollHours: 2, now };
  assert.ok(Math.abs(O.averagePerHour(p) * 2 * 365 * (7 + 45.6) - O.lifetimeRevenue(p)) < 0.01);
  assert.ok(Math.abs(O.averagePerHour({ ...p, scrollHours: 8 }) - O.averagePerHour(p)) < 1e-9);
  assert.equal(O.averagePerHour({ ...p, scrollHours: 0 }), 0);
});
test("missing or bad hourly figures are ignored", () => {
  for (const h of ["", "&hourly=abc", "&hourly=-1.00", "&hourly=1"])
    assert.equal(O.decodeResult("#total=5&v=0" + h).hourly, null);
});
test("missing or bad dates are ignored", () => {
  for (const d of ["", "&date=2072-02-31", "&date=2072-13-01", "&date=soon"])
    assert.equal(O.decodeResult("#total=5&v=0" + d).date, null);
});
test("bad links are rejected", () => {
  for (const bad of ["", "#", "#total=-5&v=0", "#total=abc&v=0", "#total=5", "#total=99999999&v=0"])
    assert.equal(O.decodeResult(bad), null);
});
test("sources.html matches the code", () => {
  const page = require("node:fs").readFileSync(require("node:path").join(__dirname, "sources.html"), "utf8");
  const shown = Object.fromEntries([...page.matchAll(/data-check="([^"]+)" value="([^"]+)"/g)].map((m) => [m[1], Number(m[2])]));
  const example = (country) => O.lifetimeRevenue({ age: 35, screenHours: 5, country, now });
  const code = {
    adultShare: O.ADULT_SHARE_OF_REVENUE, scrollShare: O.TYPICAL_SCROLL_SHARE,
    ageGap: O.AGE_GAP, ageAverage: O.AGE_AVERAGE, "age.21": O.ageFactor(21), "age.45": O.ageFactor(45), "age.70": O.ageFactor(70),
    inflation: O.INFLATION, growth: O.REAL_GROWTH, "example.US": example("US"), "example.DE": example("DE"),
    "example.hourly": O.averagePerHour({ age: 35, screenHours: 5, now }),
  };
  for (const c of ["CA", "DE", "JP", "BR"]) code["share." + c] = O.countryShare(c);
  for (let y = 2020; y <= 2025; y++) {
    code["revenue." + y] = O.AD_REVENUE[y];
    code["adults." + y] = O.ADULTS[y];
    code["minutes." + y] = O.SOCIAL_MINUTES[y];
    code["rate." + y] = O.ratePerScrollHour(y);
  }
  assert.deepEqual(Object.keys(shown).sort(), Object.keys(code).sort());
  for (const key in code) assert.ok(Math.abs(shown[key] - code[key]) < 0.006, `${key}: page ${shown[key]}, code ${code[key]}`);
  for (const key in code) if (code[key] < 2) assert.ok(Math.abs(shown[key] - code[key]) < 0.0001, key);
});
test("example.csv is up to date and adds up to the worked example", () => {
  const { execFileSync } = require("node:child_process");
  const path = require("node:path");
  const made = execFileSync(process.execPath, [path.join(__dirname, "tools/example.js")], { encoding: "utf8" });
  assert.equal(require("node:fs").readFileSync(path.join(__dirname, "example.csv"), "utf8"), made);
  const last = Number(made.trim().split("\n").pop().split(",").pop());
  assert.ok(Math.abs(last - O.lifetimeRevenue({ age: 35, screenHours: 5, now })) < 0.01);
});

test("pages link to the current scripts and styles (run node tools/version.js)", () => {
  const stamp = require("./tools/version.js");
  for (const page of ["index.html", "sources.html"]) {
    const html = require("fs").readFileSync(__dirname + "/" + page, "utf8");
    assert.equal(html, stamp(html), page + " is out of date");
  }
});
