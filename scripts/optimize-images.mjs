import sharp from "sharp";
import fs from "fs";
import path from "path";

const ROOTS = ["src", "public"];
const MIN_BYTES = 300 * 1024;
const MAX_WIDTH = 1600;
const QUALITY = 78;

function walk(dir, out = []) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) walk(p, out);
    else out.push(p);
  }
  return out;
}

const mb = (n) => (n / 1024 / 1024).toFixed(2) + " MB";
let before = 0;
let after = 0;
const converted = new Set();

for (const root of ROOTS) {
  if (!fs.existsSync(root)) continue;
  for (const file of walk(root)) {
    if (!/\.(png|jpe?g)$/i.test(file)) continue;
    const size = fs.statSync(file).size;
    if (size < MIN_BYTES) continue;
    const out = file.replace(/\.(png|jpe?g)$/i, ".webp");
    await sharp(file)
      .resize({ width: MAX_WIDTH, withoutEnlargement: true })
      .webp({ quality: QUALITY })
      .toFile(out);
    const newSize = fs.statSync(out).size;
    before += size;
    after += newSize;
    converted.add(path.basename(file));
    console.log(path.basename(file) + ": " + mb(size) + " -> " + mb(newSize));
  }
}
console.log("\nTotal: " + mb(before) + " -> " + mb(after) + "\n");

const codeFiles = walk("src").filter((f) => /\.(jsx?|tsx?|css)$/i.test(f));
if (fs.existsSync("index.html")) codeFiles.push("index.html");
let changedFiles = 0;
for (const f of codeFiles) {
  const original = fs.readFileSync(f, "utf8");
  let text = original;
  for (const name of converted) {
    const webp = name.replace(/\.(png|jpe?g)$/i, ".webp");
    text = text.split(name).join(webp);
  }
  if (text !== original) {
    fs.writeFileSync(f, text);
    changedFiles++;
    console.log("updated references in", f);
  }
}
console.log("\nDone. " + converted.size + " images converted, " + changedFiles + " code files updated.");
