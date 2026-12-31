/**
 * Compares the pictures of two builds of the card, pixel for pixel: every
 * card in sets.js, on a dark and a light page. Any difference fails.
 *
 * Now and then the browser takes a picture before the last controls are
 * painted. So a picture counts only once the same one was drawn twice in a
 * row: the first build's always, and the new build's when it differs. A
 * picture that never repeats fails, as CONTROL.
 *
 * Usage: node tests/pictures/compare.mjs <baseline card.js> <card.js> [folder for the pictures]
 * Set CHROME to the browser's path if it is not found.
 */
import { execFile } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { inflateSync } from "node:zlib";
import "./sets.js";

const { pictureSets, pictureCell, pictureColumns } = globalThis;
const here = import.meta.dirname;
const [baseline, card, out = join(tmpdir(), "lampster-pictures")] = process.argv.slice(2);
const WORKERS = 4;
const browser = [
  process.env.CHROME, "/usr/bin/google-chrome", "/usr/bin/chromium",
  "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
  "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe",
].find((path) => path && existsSync(path));
if (!browser || !baseline || !card) {
  console.error(browser ? "Give two builds of the card" : "No Chrome, Chromium or Edge found; set CHROME to its path");
  process.exit(2);
}
mkdirSync(out, { recursive: true });

function draw(build, label, name, scheme) {
  const set = pictureSets[name];
  const last = pictureCell(set, set.cards.length - 1);
  const file = resolve(out, `${name}-${scheme}-${label}.png`);
  const profile = mkdtempSync(join(tmpdir(), "lampster-chrome-"));
  const url = `${pathToFileURL(join(here, "pictures.html"))}?set=${name}&scheme=${scheme}&bundle=${pathToFileURL(resolve(build))}`;
  return new Promise((done, fail) => {
    execFile(browser, [
      "--headless", "--disable-gpu", "--no-sandbox", "--no-first-run", "--hide-scrollbars", "--allow-file-access-from-files",
      "--force-device-scale-factor=1", "--force-prefers-reduced-motion", `--user-data-dir=${profile}`, "--virtual-time-budget=8000",
      `--window-size=${last.w * pictureColumns},${last.y + last.h}`, `--screenshot=${file}`, url,
    ], { timeout: 120000 }, (err) => {
      rmSync(profile, { recursive: true, force: true, maxRetries: 5 });
      if (err) fail(err);
      else done(pixels(file));
    });
  });
}

/** A PNG file's pixels (8 bits per channel, not interlaced, as Chrome writes it). */
function pixels(file) {
  const data = readFileSync(file);
  let w, h, k;
  const parts = [];
  for (let at = 8; at < data.length;) {
    const size = data.readUInt32BE(at), type = data.toString("latin1", at + 4, at + 8);
    const body = data.subarray(at + 8, at + 8 + size);
    if (type === "IHDR") [w, h, k] = [body.readUInt32BE(0), body.readUInt32BE(4), body[9] === 6 ? 4 : 3];
    if (type === "IDAT") parts.push(body);
    at += 12 + size;
  }
  const raw = inflateSync(Buffer.concat(parts)), row = w * k, px = Buffer.alloc(row * h);
  for (let y = 0; y < h; y++) {
    const filter = raw[y * (row + 1)];
    for (let x = 0; x < row; x++) {
      const a = x >= k ? px[y * row + x - k] : 0, b = y ? px[(y - 1) * row + x] : 0, c = x >= k && y ? px[(y - 1) * row + x - k] : 0;
      let guess = 0;
      if (filter === 1) guess = a;
      else if (filter === 2) guess = b;
      else if (filter === 3) guess = (a + b) >> 1;
      else if (filter === 4) {
        const p = a + b - c, pa = Math.abs(p - a), pb = Math.abs(p - b), pc = Math.abs(p - c);
        guess = pa <= pb && pa <= pc ? a : pb <= pc ? b : c;
      }
      px[y * row + x] = raw[y * (row + 1) + 1 + x] + guess;
    }
  }
  return { w, h, k, px };
}

/** The cards whose pictures differ, with how many pixels and by how much. */
function differences(name, a, b) {
  if (a.w !== b.w || a.h !== b.h || a.k !== b.k) return ["the pictures have different sizes"];
  const set = pictureSets[name], out = [];
  set.cards.forEach(([title], index) => {
    const cell = pictureCell(set, index);
    let count = 0, most = 0;
    for (let y = cell.y; y < cell.y + cell.h; y++) {
      for (let x = cell.x; x < cell.x + cell.w; x++) {
        const at = (y * a.w + x) * a.k;
        const d = Math.max(Math.abs(a.px[at] - b.px[at]), Math.abs(a.px[at + 1] - b.px[at + 1]), Math.abs(a.px[at + 2] - b.px[at + 2]));
        if (d) { count++; most = Math.max(most, d); }
      }
    }
    if (count) out.push(`${title}: ${count} pixels, by up to ${most}`);
  });
  return out;
}

const same = (a, b) => a.w === b.w && a.h === b.h && a.k === b.k && a.px.equals(b.px);

/** Draw a set until the same picture comes twice in a row. changing: what still differed at the last try. */
async function settled(build, label, name, scheme, first) {
  let last = first ?? await draw(build, label, name, scheme), next;
  for (let tries = 0; tries < 4; tries++) {
    next = await draw(build, `${label}-again`, name, scheme);
    if (same(last, next)) return { picture: next, changing: [], tries };
    if (tries < 3) last = next;
  }
  return { picture: next, changing: differences(name, last, next), tries: 4 };
}

/** Whether every card is drawn: a cell of one color has no card in it. */
const empty = (name, a) => pictureSets[name].cards.filter((_, index) => {
  const cell = pictureCell(pictureSets[name], index);
  const at = (x, y) => a.px.readUIntBE((y * a.w + x) * a.k, 3);
  const corner = at(cell.x, cell.y);
  for (let y = cell.y; y < cell.y + cell.h; y += 3) for (let x = cell.x; x < cell.x + cell.w; x += 3) if (at(x, y) !== corner) return false;
  return true;
}).map(([title]) => title);

const jobs = Object.keys(pictureSets).flatMap((name) => ["dark", "light"].map((scheme) => ({ name, scheme })));
let failed = false;
await Promise.all(Array.from({ length: WORKERS }, async () => {
  for (let job; (job = jobs.shift());) {
    const { name, scheme } = job;
    const { picture: before, changing, tries } = await settled(baseline, "baseline", name, scheme);
    const control = [...changing];
    let now = await draw(card, "new", name, scheme);
    if (!same(before, now)) {
      const again = await settled(card, "new", name, scheme, now);
      now = again.picture;
      control.push(...again.changing);
      if (again.tries) console.log(`   (${name}, ${scheme}: the new build was drawn again, its first picture did not repeat)`);
    }
    if (tries) console.log(`   (${name}, ${scheme}: the baseline was drawn again, its first picture did not repeat)`);
    const changed = differences(name, before, now), missing = empty(name, before);
    console.log(`== ${name}, ${scheme}: ${pictureSets[name].cards.length} cards, ${changed.length} differ from the baseline`);
    for (const line of missing) console.log(`   EMPTY   ${line}`);
    for (const line of control) console.log(`   CONTROL ${line}`);
    for (const line of changed) console.log(`   DIFFERS ${line}`);
    if (missing.length || control.length || changed.length) failed = true;
  }
}));
process.exit(failed ? 1 : 0);
