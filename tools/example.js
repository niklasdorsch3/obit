// Writes the worked example on the sources page, year by year.
// node tools/example.js > example.csv
require("../countries.js");
require("../calc.js");
const O = globalThis.Obit;

const now = 2027;
const age = 35;
const hoursPerDay = 5 * O.TYPICAL_SCROLL_SHARE;
const end = now + O.yearsLeft(age);
const lines = ["year,part_of_year,age_mid_year,scroll_hours,us_dollars_per_hour,age_factor,dollars,running_total"];
let total = 0;
for (let year = 2020; year < end; year++) {
  const part = Math.min(end, year + 1) - year;
  const ageThen = age + year + part / 2 - now;
  const hours = hoursPerDay * 365 * part;
  const rate = O.ratePerScrollHour(year);
  const factor = O.ageFactor(ageThen);
  const dollars = hours * rate * factor;
  total += dollars;
  lines.push([year, part.toFixed(1), ageThen.toFixed(1), hours.toFixed(4), rate.toFixed(6), factor.toFixed(6), dollars.toFixed(2), total.toFixed(2)].join(","));
}
console.log(lines.join("\n"));
