(function () {
  // Shared links store a position in this list, so only add to the end.
  const OBITUARIES = [
    (name, money) => `${name} made us ${money} in ad revenue over a lifetime of scrolling, and never once asked for a cut. What a wonderful person.`,
    (name, money) => `${name} leaves behind friends, family and ${money} in ad revenue. The ad revenue is with us now, in a better place.`,
    (name, money) => `${name} could have done anything with one precious life, and chose to make us ${money} by watching ads. We are so proud.`,
    (name, money) => `${name} passed away peacefully, mid-scroll, after making us ${money} in ad revenue. The next video will begin shortly.`,
    (name, money) => `${name} made us ${money} by watching ads. In lieu of flowers, please keep scrolling.`,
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

  let trip = 0;

  // Run the year on the form forward to the given one, then call arrive.
  function travel(to, arrive) {
    const from = new Date().getFullYear();
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return arrive();
    const length = 1600;
    const start = performance.now();
    $("go").disabled = true;
    function step(time) {
      const t = Math.min(Math.max((time - start) / length, 0), 1);
      const eased = t < 0.5 ? 4 * t ** 3 : 1 - (2 - 2 * t) ** 3 / 2;
      $("year").textContent = Math.round(from + (to - from) * eased);
      if (t < 1) trip = requestAnimationFrame(step);
      else trip = setTimeout(arrive, 350);
    }
    trip = requestAnimationFrame(step);
  }

  function render(moveFocus) {
    const result = Obit.decodeResult(location.hash);
    cancelAnimationFrame(trip);
    clearTimeout(trip);
    $("go").disabled = false;
    $("year").textContent = new Date().getFullYear();
    document.documentElement.classList.toggle("machine", !result);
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
    const write = result.total === 0 ? NO_REVENUE : OBITUARIES[result.version % OBITUARIES.length];
    $("obituary-text").textContent = write(name, money);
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
    const total = Obit.lifetimeRevenue({
      age,
      screenHours: Number(form.screen.value),
      scrollHours: form.scroll.value === "" ? null : Number(form.scroll.value),
      country,
      now,
    });
    const date = Obit.deathDate({ age, country, now, random: Math.random() });
    const link = Obit.encodeResult({
      name: form.name.value.trim(),
      total: Obit.roundMoney(total),
      date,
      version: Math.floor(Math.random() * OBITUARIES.length),
    });
    travel(Number(date.slice(0, 4)), () => { location.hash = link; });
  });

  $("share").addEventListener("click", async () => {
    const touch = matchMedia("(pointer: coarse)").matches;
    if (touch && navigator.share) {
      try {
        await navigator.share({ title: document.title, url: location.href });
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
    history.pushState(null, "", location.pathname + location.search);
    render(true);
  });

  window.addEventListener("hashchange", () => render(true));
  window.addEventListener("popstate", () => render(false));
  render(false);
})();
