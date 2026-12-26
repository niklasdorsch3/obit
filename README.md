# obit

A single page that writes your obituary: how much ad money you made by scrolling. Lives at [niklasdorsch.com/obit](https://niklasdorsch.com/obit/).

Static files, no build step, no dependencies. Open `index.html`, or run `python3 -m http.server`. Run the tests with `node --test`.

## Shared links

Everything the obituary needs is after the `#`: `name` (if given), `total`, `date` (of the paper, a random day in the year they're expected to die), and `v` (which wording). Age, screen time and scrolling hours are never in the link. Browsers don't send the part after `#` to the server.

`v` is a position in the `OBITUARIES` list in `app.js`, so only add new wordings to the end.

## The estimate

The formula, every number, its source and the assumptions are on the sources page, `sources.html`. The numbers themselves are in `calc.js`, and `countries.js` holds life expectancy by country (rebuild it with `tools/countries.py`). Change the page and the code together: a test fails if they differ. `node tools/example.js > example.csv` rebuilds the year-by-year example.

## Fonts

Newsreader and Libre Franklin, under the SIL Open Font License. Licenses are in `fonts/`.
