(function () {
  // Each obituary has a line under the name, how they died and who survives them.
  // Shared links store a position in this list, so only add to the end.
  // Older links have no hourly figure or date, so those parts can be left out.
  const OBITUARIES = [
    {
      line: (money) => `A lifetime of scrolling made us ${money}`,
      died: (name, on) => `${name} passed away peacefully${on}, phone in hand.`,
      survived: "Survived by our profits, and by a habit we designed.",
      pay: (hourly) => `It earned us ${hourly} an hour.`,
    },
    {
      line: (money) => `Gave us ${money} in ad revenue`,
      died: (name, on, hours) => `${name} passed away${on}, after ${hours} of devoted scrolling.`,
      survived: "Survived by our shareholders, who are doing very well.",
      pay: (hourly) => `Making it hard to stop earned us ${hourly} an hour.`,
    },
    {
      line: (money) => `An unpaid career, worth ${money} to us`,
      died: (name, on) => `${name} passed away peacefully${on}, mid-scroll.`,
      survived: "Survived by a feed we built to be impossible to put down.",
      pay: (hourly) => `It made us ${hourly} an hour.`,
    },
    {
      line: (money) => `Made us ${money}, and never asked for a cut`,
      died: (name, on) => `${name} left us${on}, with one more video to go.`,
      survived: "Survived by our record profits.",
      pay: (hourly) => `We made ${hourly} an hour from someone who couldn't stop, and we're so proud.`,
    },
    {
      line: (money) => `One precious life, ${money} in ad revenue`,
      died: (name, on) => `${name} passed away${on}, surrounded by notifications.`,
      survived: "Survived by an addiction we made ourselves.",
      pay: (hourly) => `It pays us ${hourly} an hour, so in lieu of flowers, please keep scrolling.`,
    },
  ];
  const NO_REVENUE = {
    line: (money) => `Made us ${money} in ad revenue`,
    died: (name, on) => `${name} passed away${on}.`,
    survived: "We have no further comment at this time.",
  };

  // Lifetime hours of scrolling, to two digits: "31,000 hours".
  function hoursScrolled({ total, hourly }) {
    if (!hourly) return "a lifetime";
    return Number((total / hourly).toPrecision(2)).toLocaleString("en-US") + " hours";
  }

  const $ = (id) => document.getElementById(id);
  const form = $("form");

  function decimalYear(date) {
    const year = date.getFullYear();
    const start = new Date(year, 0, 1);
    return year + (date - start) / (new Date(year + 1, 0, 1) - start);
  }

  const MONTHS = Array.from({ length: 12 }, (_, m) => new Date(2000, m, 1).toLocaleDateString("en-US", { month: "long" }));
  const shortDate = (date) => `${MONTHS[date.getMonth()]} ${date.getDate()}, ${date.getFullYear()}`;

  function showDate(date) {
    $("weekday").textContent = date.toLocaleDateString("en-US", { weekday: "long" }) + ", ";
    $("day").textContent = shortDate(date);
  }

  const names = new Intl.DisplayNames(["en"], { type: "region" });
  Object.keys(Obit.COUNTRIES)
    .map((code) => [names.of(code), code])
    .sort(([a], [b]) => a.localeCompare(b, "en"))
    .forEach(([name, code]) => form.country.add(new Option(name, code, code === "US", code === "US")));

  // A field can't show its error while it's folded away.
  $("more").addEventListener("invalid", () => { $("more").open = true; }, true);

  // Say where to find screen time on the phone they're using.
  const phone = /iPhone|Android/.exec(navigator.userAgent);
  if (phone) {
    $("where").textContent = { iPhone: "iPhone: Settings → Screen Time", Android: "Android: Settings → Digital Wellbeing" }[phone[0]];
    $("where").hidden = false;
  }

  // Have the newspaper's type ready, so its layout can be measured before it shows.
  document.fonts.load("800 1em Newsreader").catch(() => {});

  let trip = 0;

  // Where the date will be printed on the newspaper. Lays the newspaper out and
  // puts the form back before the browser draws anything.
  function printedAt(date) {
    const root = document.documentElement;
    const swap = (paper) => {
      root.classList.toggle("machine", !paper);
      $("form-view").hidden = paper;
      $("obituary-view").hidden = !paper;
    };
    showDate(date);
    swap(true);
    const box = $("day").getBoundingClientRect();
    const place = { left: box.left, middle: (box.top + box.bottom) / 2, size: parseFloat(getComputedStyle($("day")).fontSize) };
    swap(false);
    return place;
  }

  // Run today's date forward to the given one, move it to its place on the
  // newspaper, then call arrive. The year, month and day each turn like a dial.
  function travel(to, arrive) {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return arrive();
    const from = new Date();
    const years = to.getFullYear() - from.getFullYear();
    const months = (to.getMonth() - from.getMonth() + 12) % 12;
    const days = to.getDate() - from.getDate();
    const length = 4000;
    $("go").disabled = true;

    window.scrollTo(0, 0);
    const place = printedAt(to);
    const view = $("form-view").getBoundingClientRect();
    const box = $("today").getBoundingClientRect();
    const middle = (box.top + box.bottom) / 2;
    const size = parseFloat(getComputedStyle($("today")).fontSize);
    $("today").style.transform = `translateY(${(view.top + view.bottom) / 2 - middle}px) scale(${Math.min(1.9, view.width / 170)})`;
    document.documentElement.classList.add("travelling");

    const start = performance.now();
    function step(time) {
      const t = Math.min(Math.max((time - start) / length, 0), 1);
      const eased = (1 - Math.cos(Math.PI * t)) / 2;
      const year = from.getFullYear() + Math.round(years * eased);
      const month = (from.getMonth() + Math.round(months * eased)) % 12;
      const day = Math.min(from.getDate() + Math.round(days * eased), new Date(year, month + 1, 0).getDate());
      $("today").textContent = shortDate(new Date(year, month, day));
      trip = t < 1 ? requestAnimationFrame(step) : setTimeout(land, 500);
    }
    function land() {
      $("today").style.transform = `translate(${place.left - box.left}px, ${place.middle - middle}px) scale(${place.size / size})`;
      trip = setTimeout(arrive, 1150);
    }
    trip = requestAnimationFrame(step);
  }

  function render(moveFocus) {
    const result = Obit.decodeResult(location.hash);
    cancelAnimationFrame(trip);
    clearTimeout(trip);
    $("go").disabled = false;
    document.documentElement.classList.remove("travelling");
    $("today").style.transform = "";
    $("today").textContent = shortDate(new Date());
    document.documentElement.classList.toggle("machine", !result);
    document.documentElement.classList.toggle("arrive", Boolean(result));
    $("form-view").hidden = Boolean(result);
    $("obituary-view").hidden = !result;
    $("status").textContent = "";
    showDate(result && result.date ? new Date(result.date + "T00:00:00") : new Date());
    if (!result) {
      document.title = "Read your obituary";
      if (moveFocus) $("form-title").focus();
      return;
    }
    const name = result.name || "A valued user";
    const money = "$" + result.total.toLocaleString("en-US");
    const words = result.total === 0 ? NO_REVENUE : OBITUARIES[result.version % OBITUARIES.length];
    const on = result.date ? " on " + new Date(result.date + "T00:00:00").toLocaleDateString("en-US", { weekday: "long" }) : "";
    const pay = result.hourly && words.pay ? " " + words.pay("$" + result.hourly.toFixed(2)) : "";
    $("obituary-name").textContent = name;
    $("obituary-line").textContent = words.line(money);
    $("obituary-text").textContent = `${words.died(name, on, hoursScrolled(result))} ${words.survived}${pay}`;
    document.title = `${name} | The Daily Feed`;
    if (moveFocus) $("obituary-name").focus();
    window.scrollTo(0, 0);
  }

  function checkScroll() {
    const tooMuch = form.scroll.value !== "" && Number(form.scroll.value) > Number(form.screen.value);
    form.scroll.setCustomValidity(tooMuch ? "Scrolling can't be more than your screen time." : "");
  }
  form.scroll.addEventListener("input", checkScroll);
  form.screen.addEventListener("input", checkScroll);

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const age = Number(form.age.value);
    const country = form.country.value;
    const now = decimalYear(new Date());
    const person = {
      age,
      screenHours: Number(form.screen.value),
      scrollHours: form.scroll.value === "" ? null : Number(form.scroll.value),
      country,
      now,
    };
    const date = Obit.deathDate({ age, country, now, random: Math.random() });
    const link = Obit.encodeResult({
      name: form.name.value.trim(),
      total: Obit.roundMoney(Obit.lifetimeRevenue(person)),
      hourly: Obit.averagePerHour(person),
      date,
      version: Math.floor(Math.random() * OBITUARIES.length),
    });
    travel(new Date(date + "T00:00:00"), () => { location.hash = link; });
  });

  $("share").addEventListener("click", async () => {
    const touch = matchMedia("(pointer: coarse)").matches;
    if (touch && navigator.share) {
      try {
        await navigator.share({ title: "Read my obituary", url: location.href });
      } catch (error) {
        if (error.name !== "AbortError") $("status").textContent = "Sharing failed. Copy the link from the address bar.";
      }
      return;
    }
    try {
      await navigator.clipboard.writeText(location.href);
      $("status").textContent = "Link copied.";
    } catch {
      $("status").textContent = "Copy the link from the address bar.";
    }
  });

  $("again").addEventListener("click", (event) => {
    event.preventDefault();
    form.reset();
    checkScroll();
    $("more").open = false;
    history.pushState(null, "", location.pathname + location.search);
    render(true);
  });

  window.addEventListener("hashchange", () => render(true));
  window.addEventListener("popstate", () => render(false));
  render(false);
})();
