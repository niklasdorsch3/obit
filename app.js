(function () {
  // Each obituary is two sentences: the total, then the hourly pay.
  // Shared links store a position in this list, so only add to the end.
  const OBITUARIES = [
    [
      (name, money) => `${name} made us ${money} in ad revenue over a lifetime of scrolling, and never once asked for a cut.`,
      (hourly) => `That's ${hourly} an hour, and every cent went to someone who deserved it: us.`,
    ],
    [
      (name, money) => `${name} leaves behind friends, family and ${money} in ad revenue, which is with us now, in a better place.`,
      (hourly) => `At ${hourly} an hour, this was the best employee we never had to pay.`,
    ],
    [
      (name, money) => `${name} could have done anything with one precious life, and chose to make us ${money} by watching ads.`,
      (hourly) => `The job made us ${hourly} an hour and paid $0, so it must have been love.`,
    ],
    [
      (name, money) => `${name} passed away peacefully, mid-scroll, after making us ${money} in ad revenue.`,
      (hourly) => `That's ${hourly} for every hour worked, and we're so touched we got to keep all of it.`,
    ],
    [
      (name, money) => `${name} made us ${money} by watching ads, so in lieu of flowers, please keep scrolling.`,
      (hourly) => `The position is now open: the work is worth ${hourly} an hour, and the pay is $0.`,
    ],
  ];
  const NO_REVENUE = (name) => `${name} made us $0 in ad revenue. We have no further comment at this time.`;

  const $ = (id) => document.getElementById(id);
  const form = $("form");

  function decimalYear(date) {
    const year = date.getFullYear();
    const start = new Date(year, 0, 1);
    return year + (date - start) / (new Date(year + 1, 0, 1) - start);
  }

  function showDate(date) {
    $("date").textContent = date.toLocaleDateString("en-US", {
      weekday: "long", year: "numeric", month: "long", day: "numeric",
    });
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

  let trip = 0;

  const shortDate = (date) => date.toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" });

  // Run today's date on the form forward to the given one, then call arrive.
  function travel(to, arrive) {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return arrive();
    const from = Date.now();
    const length = 1800;
    const start = performance.now();
    $("go").disabled = true;
    // The form fades, and the date moves to the middle and grows.
    const view = $("form-view").getBoundingClientRect();
    const today = $("today").getBoundingClientRect();
    $("today").style.setProperty("--middle", `${(view.top + view.bottom - today.top - today.bottom) / 2}px`);
    $("form-view").classList.add("travelling");
    function step(time) {
      const t = Math.min(Math.max((time - start) / length, 0), 1);
      const eased = t < 0.5 ? 4 * t ** 3 : 1 - (2 - 2 * t) ** 3 / 2;
      $("today").textContent = shortDate(new Date(from + (to - from) * eased));
      if (t < 1) trip = requestAnimationFrame(step);
      else trip = setTimeout(arrive, 450);
    }
    trip = requestAnimationFrame(step);
  }

  function render(moveFocus) {
    const result = Obit.decodeResult(location.hash);
    cancelAnimationFrame(trip);
    clearTimeout(trip);
    $("go").disabled = false;
    $("form-view").classList.remove("travelling");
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
    const [total, pay] = OBITUARIES[result.version % OBITUARIES.length];
    const sentences = result.total === 0 ? [NO_REVENUE(name)] : [total(name, money)];
    if (result.total > 0 && result.hourly) sentences.push(pay("$" + result.hourly.toFixed(2)));
    $("obituary-text").textContent = sentences.join(" ");
    document.title = `${name} | The Daily Feed`;
    if (moveFocus) $("obituary-text").focus();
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
