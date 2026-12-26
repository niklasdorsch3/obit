// Stamps each script and stylesheet link with a hash of the file, so a browser
// never pairs an old page with a new file. Run after changing any of them:
//   node tools/version.js
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const root = path.join(__dirname, "..");

function stamp(html) {
  return html.replace(/((?:src|href)=")([\w-]+\.(?:js|css))(?:\?v=\w+)?"/g, (_, before, file) => {
    const hash = crypto.createHash("sha256").update(fs.readFileSync(path.join(root, file))).digest("hex").slice(0, 8);
    return `${before}${file}?v=${hash}"`;
  });
}

module.exports = stamp;
if (require.main === module) {
  for (const page of ["index.html", "sources.html"]) {
    const file = path.join(root, page);
    fs.writeFileSync(file, stamp(fs.readFileSync(file, "utf8")));
  }
}
