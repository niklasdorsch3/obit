// Lifetime ad revenue from scrolling. Sources for every number are in sources.html.
(function (root) {
  const START_YEAR = 2020;
  const MIN_AGE = 13;
  const MAX_AGE = 100;

  // US social media ad revenue, in dollars (IAB/PwC).
  const AD_REVENUE = {
    2020: 41.5e9, 2021: 57.7e9, 2022: 59.7e9, 2023: 64.9e9, 2024: 88.7e9, 2025: 117.7e9,
  };
  // US residents aged 18 and over on July 1 (Census Bureau).
  const ADULTS = {
    2020: 257918157, 2021: 259079175, 2022: 261211607, 2023: 264101921, 2024: 267454918, 2025: 269763509,
  };
  // Minutes a day the average US adult spends on social media (eMarketer).
  // 2022 to 2024 are a straight line between the 2021 and 2025 figures.
  const SOCIAL_MINUTES = { 2020: 65, 2021: 65, 2022: 70.5, 2023: 76, 2024: 81.5, 2025: 87 };
  const LAST = 2025;

  // Yearly growth in ad dollars per hour after LAST: inflation, plus real growth.
  const INFLATION = 0.02;
  const REAL_GROWTH = 0.01;

  // The time figures cover adults only, so take out revenue from under-18s.
  const ADULT_SHARE_OF_REVENUE = 0.87;

  // Share of phone time spent scrolling, used when the reader doesn't give theirs:
  // 87 social minutes, 35 of every 45 on a phone, out of 206 phone minutes.
  const TYPICAL_SCROLL_SHARE = (87 * (35 / 45)) / 206;

  // Ads cost more to show to older people. AGE_GAP is the log price gap between the
  // youngest group (18 to 24, midpoint 21) and the oldest (65 and over, taken as 70).
  const AGE_GAP = 0.57;
  const YOUNGEST = 21;
  const OLDEST = 70;
  // The average over US adults in 2025, so that an average adult comes out at 1.
  const AGE_AVERAGE = 1.384;

  // Meta's revenue per Facebook user in 2023, in dollars: the four quarters added up.
  const REVENUE_PER_USER = { us_canada: 226.93, europe: 75.57, asia_pacific: 20.04, rest: 15.83 };

  // Years of life left in the US at each age from 0 to 100 (CDC, 2024).
  const YEARS_LEFT = [
    79.0, 78.4, 77.4, 76.5, 75.5, 74.5, 73.5, 72.5, 71.5, 70.5,
    69.5, 68.5, 67.5, 66.6, 65.6, 64.6, 63.6, 62.6, 61.7, 60.7,
    59.7, 58.8, 57.8, 56.9, 55.9, 55.0, 54.0, 53.1, 52.1, 51.2,
    50.3, 49.3, 48.4, 47.5, 46.5, 45.6, 44.7, 43.8, 42.8, 41.9,
    41.0, 40.1, 39.2, 38.3, 37.4, 36.5, 35.6, 34.7, 33.8, 32.9,
    32.0, 31.1, 30.3, 29.4, 28.5, 27.7, 26.8, 26.0, 25.2, 24.4,
    23.6, 22.8, 22.0, 21.2, 20.4, 19.7, 18.9, 18.2, 17.4, 16.7,
    16.0, 15.3, 14.6, 13.9, 13.2, 12.5, 11.8, 11.2, 10.6, 10.0,
    9.4, 8.8, 8.2, 7.7, 7.2, 6.7, 6.2, 5.8, 5.4, 5.0,
    4.6, 4.3, 4.0, 3.7, 3.4, 3.2, 2.9, 2.7, 2.5, 2.4,
    2.2,
  ];

  const COUNTRIES = root.OBIT_COUNTRIES;

  // The US uses the CDC table. Other countries use the UN's, which has every fifth age.
  function yearsLeft(age, country = "US") {
    if (country === "US") return YEARS_LEFT[Math.floor(age)];
    const table = COUNTRIES[country][1];
    const place = (Math.floor(age) - 10) / 5;
    const low = Math.floor(place);
    const high = Math.min(low + 1, table.length - 1);
    return table[low] + (table[high] - table[low]) * (place - low);
  }

  // How much ad revenue a person brings in compared with someone in the US.
  function countryShare(country = "US") {
    return REVENUE_PER_USER[COUNTRIES[country][0]] / REVENUE_PER_USER.us_canada;
  }

  // How much an ad shown at this age is worth compared with the average adult.
  function ageFactor(age) {
    const place = (Math.min(Math.max(age, YOUNGEST), OLDEST) - YOUNGEST) / (OLDEST - YOUNGEST);
    return Math.exp(AGE_GAP * place) / AGE_AVERAGE;
  }

  // US ad dollars per hour of scrolling. Years after LAST grow from LAST's rate.
  function ratePerScrollHour(year) {
    const y = Math.min(year, LAST);
    const hours = ADULTS[y] * (SOCIAL_MINUTES[y] / 60) * 365;
    const growth = ((1 + INFLATION) * (1 + REAL_GROWTH)) ** (year - y);
    return ((AD_REVENUE[y] * ADULT_SHARE_OF_REVENUE) / hours) * growth;
  }

  // First and last moments of scrolling, as decimal years, and hours scrolled a day.
  function scrolling({ age, screenHours, scrollHours, country, now }) {
    return {
      start: Math.max(START_YEAR, now - (age - MIN_AGE)),
      end: now + yearsLeft(age, country),
      hours: scrollHours == null ? screenHours * TYPICAL_SCROLL_SHARE : scrollHours,
    };
  }

  // scrollHours and country are optional. now is a decimal year, such as 2026.5.
  function lifetimeRevenue(person) {
    const { age, country, now } = person;
    const { start, end, hours } = scrolling(person);

    let total = 0;
    for (let year = Math.floor(start); year < end; year++) {
      const from = Math.max(start, year);
      const to = Math.min(end, year + 1);
      const ageThen = age + (from + to) / 2 - now;
      total += (to - from) * hours * 365 * ratePerScrollHour(year) * ageFactor(ageThen);
    }
    return total * countryShare(country);
  }

  // Lifetime ad dollars divided by lifetime hours of scrolling.
  function averagePerHour(person) {
    const { start, end, hours } = scrolling(person);
    return hours > 0 ? lifetimeRevenue(person) / ((end - start) * hours * 365) : 0;
  }

  // A day in the year the reader is expected to die, as YYYY-MM-DD.
  // random is a number from 0 up to 1 that picks the day.
  function deathDate({ age, country, now, random }) {
    const year = Math.floor(now + yearsLeft(age, country));
    const day = new Date(Date.UTC(year, 0, 1 + Math.floor(random * 365)));
    return day.toISOString().slice(0, 10);
  }

  function isDate(text) {
    if (!/^2[01]\d\d-\d\d-\d\d$/.test(text || "")) return false;
    const day = new Date(text + "T00:00:00Z");
    return !isNaN(day) && day.toISOString().slice(0, 10) === text;
  }

  function roundMoney(amount) {
    const step = amount >= 1000 ? 100 : 10;
    return Math.round(amount / step) * step;
  }

  // The link holds only what the obituary shows: name, total,
  // average per hour, date of the paper, and which wording.
  function encodeResult({ name, total, hourly, date, version }) {
    const params = new URLSearchParams();
    if (name) params.set("name", name);
    params.set("total", total);
    params.set("hourly", hourly.toFixed(2));
    params.set("date", date);
    params.set("v", version);
    return params.toString();
  }

  function decodeResult(hash) {
    const params = new URLSearchParams(hash.replace(/^#/, ""));
    const total = params.get("total");
    const version = params.get("v");
    if (!/^\d{1,7}$/.test(total || "") || !/^\d{1,2}$/.test(version || "")) return null;
    const name = (params.get("name") || "").trim().slice(0, 60);
    // Older links don't have a date or an hourly figure.
    const hourly = /^\d{1,3}\.\d\d$/.test(params.get("hourly") || "") ? Number(params.get("hourly")) : null;
    const date = isDate(params.get("date")) ? params.get("date") : null;
    return { name, total: Number(total), hourly, date, version: Number(version) };
  }

  root.Obit = {
    MIN_AGE, MAX_AGE, AD_REVENUE, ADULTS, SOCIAL_MINUTES, ADULT_SHARE_OF_REVENUE, INFLATION, REAL_GROWTH,
    REVENUE_PER_USER, YEARS_LEFT, TYPICAL_SCROLL_SHARE, COUNTRIES, yearsLeft, countryShare,
    AGE_GAP, AGE_AVERAGE, ageFactor, ratePerScrollHour, lifetimeRevenue, averagePerHour, deathDate, roundMoney,
    encodeResult, decodeResult,
  };
})(globalThis);
