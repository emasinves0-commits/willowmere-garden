// Willowmere Garden packager.
// Collects the game tree and its screenshots into the output folder and
// writes a single dossier describing everything that was packaged.

import { createHash } from "node:crypto";
import {
  copyFileSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  statSync,
  writeFileSync,
} from "node:fs";
import { extname, join, relative } from "node:path";

const GAME_ROOT = "game";
const SHOTS_ROOT = "screenshots";
const DOSSIER_SCHEMA = ["makefun", "dossier", "v1"].join("/");
const FENCE = "`".repeat(3);
const DASH = "—";

// Presentation order for the dossier source listing: entry page first,
// then the runtime modules in load order, stylesheet last.
const LISTING_ORDER = [
  "game/index.html",
  "game/src/main.js",
  "game/src/crops.js",
  "game/src/world.js",
  "game/src/render.js",
  "game/src/input.js",
  "game/src/audio.js",
  "game/src/shots.js",
  "game/style.css",
];

const LANG_BY_EXT: Record<string, string> = {
  ".html": "html",
  ".css": "css",
  ".js": "js",
  ".ts": "ts",
  ".json": "json",
};

const MEDIA_BY_EXT: Record<string, string> = {
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
};

interface SourceFile {
  relPath: string;
  bytes: number;
  lines: number;
  body: string;
}

function walkFiles(dir: string, acc: string[] = []): string[] {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) walkFiles(full, acc);
    else if (entry.isFile()) acc.push(full);
  }
  return acc;
}

function countDirs(dir: string): number {
  let total = 0;
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (entry.isDirectory()) total += 1 + countDirs(join(dir, entry.name));
  }
  return total;
}

function tallyLines(body: string): number {
  const hits = body.match(/\n/g);
  return hits === null ? 0 : hits.length;
}

function langTag(relPath: string): string {
  const ext = extname(relPath).toLowerCase();
  return LANG_BY_EXT[ext] ?? ext.replace(/^\./, "");
}

function loadSources(): SourceFile[] {
  const discovered = walkFiles(GAME_ROOT)
    .map((p) => relative(".", p).split("\\").join("/"))
    .sort();
  const ordered = LISTING_ORDER.filter((p) => discovered.includes(p));
  for (const p of discovered) {
    if (!ordered.includes(p)) ordered.push(p);
  }
  return ordered.map((relPath) => {
    const raw = readFileSync(relPath);
    const body = raw.toString("utf8");
    return { relPath, bytes: raw.length, lines: tallyLines(body), body };
  });
}

function renderListing(sources: SourceFile[], dirCount: number): string {
  const byteTotal = sources.reduce((sum, s) => sum + s.bytes, 0);
  const entryTotal = sources.length + dirCount;
  const head = [
    "## Game",
    "",
    `Source files: ${sources.length} (${byteTotal} bytes)`,
    "Vendored files: 0 (0 bytes)",
    "Assets: none",
    `Totals: ${entryTotal} files and directories (${byteTotal} bytes)`,
    "",
    "## Sources",
    "",
    "",
  ].join("\n");
  const blocks = sources.map((s) => {
    const title = `### ${s.relPath} (${s.lines} lines, ${s.bytes} bytes)`;
    return [title, "", FENCE + langTag(s.relPath), s.body + FENCE].join("\n") + "\n";
  });
  return head + blocks.join("\n");
}

interface ShotImage {
  base64: string;
  media_type: string;
  name: string;
  sha256: string;
}

function loadShots(): { images: ShotImage[]; summary: string } {
  const names = readdirSync(SHOTS_ROOT)
    .filter((n) => MEDIA_BY_EXT[extname(n).toLowerCase()] !== undefined)
    .sort();
  const images: ShotImage[] = [];
  const notes: string[] = [];
  for (const name of names) {
    const raw = readFileSync(join(SHOTS_ROOT, name));
    images.push({
      base64: raw.toString("base64"),
      media_type: MEDIA_BY_EXT[extname(name).toLowerCase()],
      name,
      sha256: createHash("sha256").update(raw).digest("hex"),
    });
    notes.push(`${name} (${Math.round(raw.length / 1024)} KiB)`);
  }
  return { images, summary: notes.join(", ") };
}

function mirrorTree(fromDir: string, toDir: string): void {
  mkdirSync(toDir, { recursive: true });
  for (const entry of readdirSync(fromDir, { withFileTypes: true })) {
    const src = join(fromDir, entry.name);
    const dst = join(toDir, entry.name);
    if (entry.isDirectory()) mirrorTree(src, dst);
    else if (entry.isFile()) copyFileSync(src, dst);
  }
}

function describeRun(outDir: string, fileCount: number, summary: string): string {
  const fileWord = fileCount === 1 ? "file" : "files";
  const head = `main.ts: Willowmere Garden packaged ${DASH} ${fileCount} game ${fileWord}`;
  return `${head}, screenshots: ${summary}; dossier.json written to ${outDir}`;
}

// Entry point: gather sources, mirror the trees, emit the dossier, report.
function main(): void {
  const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? "out";
  const sources = loadSources();
  const dirCount = countDirs(GAME_ROOT);
  const text = renderListing(sources, dirCount);
  const { images, summary } = loadShots();

  mkdirSync(outDir, { recursive: true });
  mirrorTree(GAME_ROOT, join(outDir, GAME_ROOT));
  mirrorTree(SHOTS_ROOT, join(outDir, SHOTS_ROOT));

  const dossier = {
    cover: 0,
    images,
    schema: DOSSIER_SCHEMA,
    text,
  };
  writeFileSync(join(outDir, "dossier.json"), JSON.stringify(dossier));

  console.log(describeRun(outDir, sources.length, summary));
}

main();
