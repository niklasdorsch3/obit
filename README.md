# obit

Read your obituary: a short newspaper obituary about how much ad money you made by scrolling. It's at [obit.day](https://obit.day/).

## Your info stays private

**Everything you type stays in your browser.** The page does the math on your device and never sends your answers anywhere.

- There's no server, database, account, cookie, analytics or tracking. The page loads nothing from other companies. The ads in the newspaper are jokes: they're fake, link nowhere and track nothing. The news headlines are plain links, so those sites only know about you if you tap one.
- Your age, screen time, scrolling time and country are never put in a link.
- Your name and age stay filled in if you refresh. Your browser holds them for that tab only and clears them when you close it. Screen time, scrolling time and country are never saved.
- Nobody sees your obituary unless you share the link. The link does stay in your own browser history, like any page you visit.

If you share the link, the people you send it to can see what the obituary shows: your name (if you typed one), the total, the hours scrolled, the average per hour and the date. The date is in the year you're expected to die, so someone could use it to work out roughly how old you are. Leave the name blank to keep it out of the link.

The site is hosted on GitHub Pages. Like any web host, GitHub can see that someone visited, including their IP address. It can't see what you typed or what's in your obituary.

You can check all of this: the code is in this repo, and `app.js`, `calc.js` and `countries.js` are everything the page runs.

## How the total is worked out

The [sources page](https://obit.day/sources.html) explains it in plain words, then lists every number with its source, calculation and weaknesses. [example.csv](example.csv) shows one example year by year.

## Run it

Static files, no build step, no dependencies. Open `index.html`, or run `python3 -m http.server`. Run the tests with `node --test`.

## Shared links

Everything the obituary needs is after the `#`: `name` (if given), `total`, `hourly` (average made per hour of scrolling), `date` (of the paper, a random day in the year they're expected to die), and `v` (which wording). Age, screen time, scrolling hours and country are never in the link. Browsers don't send the part after `#` to the server.

`v` is a position in the `OBITUARIES` list in `app.js`, so only add new wordings to the end.

## Changing the numbers

The numbers themselves are in `calc.js`, and `countries.js` holds life expectancy by country (rebuild it with `tools/countries.py`). Change the page and the code together: a test fails if they differ. `node tools/example.js > example.csv` rebuilds the year-by-year example. After changing a script or `style.css`, run `node tools/version.js` so browsers load the new file.

## Fonts

Newsreader and Libre Franklin for the news, and Bowlby One, Yellowtail and Barlow Condensed for the ads, all under open licenses. Licenses are in `fonts/`.
