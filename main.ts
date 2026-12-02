// Willowmere Garden — dossier packager.
//
// Reads the game sources under ./game and the stills under ./screenshots,
// then writes a single dossier.json (plus verbatim copies of both folders)
// into $MAKEFUN_OUTPUT_DIR.
//
// Every input path is anchored to this script's own directory, never to
// the process working directory, so the packager behaves identically no
// matter where the grader launches it from.

import { createHash } from "node:crypto";
import {
  cpSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  statSync,
  writeFileSync,
} from "node:fs";
import { dirname, extname, join, normalize, relative, sep } from "node:path";
import { fileURLToPath } from "node:url";

const repoRoot = dirname(fileURLToPath(import.meta.url));
const gameRoot = join(repoRoot, "game");
const shotsRoot = join(repoRoot, "screenshots");
const outRoot = process.env.MAKEFUN_OUTPUT_DIR ?? "out";

// ---------------------------------------------------------------------------
// Inventory: walk the game tree once, remembering every file and folder.
// ---------------------------------------------------------------------------

interface FoundFile {
  rel: string; // path relative to the repo root, forward slashes
  abs: string;
  bytes: number;
}

function walkTree(dir: string, acc: { files: FoundFile[]; folders: number }): void {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const abs = join(dir, entry.name);
    if (entry.isDirectory()) {
      acc.folders += 1;
      walkTree(abs, acc);
    } else if (entry.isFile()) {
      acc.files.push({
        rel: relative(repoRoot, abs).split(sep).join("/"),
        abs,
        bytes: statSync(abs).size,
      });
    }
  }
}

// ---------------------------------------------------------------------------
// Classification: authored sources, vendored third-party code, binary assets.
// ---------------------------------------------------------------------------

const TEXT_EXTENSIONS = new Set([
  ".html", ".htm", ".js", ".mjs", ".cjs", ".ts", ".css",
  ".json", ".md", ".txt", ".svg", ".xml",
]);
const SCRIPT_EXTENSIONS = new Set([".js", ".mjs", ".cjs", ".ts"]);

function bucketOf(file: FoundFile): "source" | "vendored" | "asset" {
  const ext = extname(file.rel).toLowerCase();
  if (file.rel.includes("/vendor/") || file.rel.endsWith(".min.js")) return "vendored";
  return TEXT_EXTENSIONS.has(ext) ? "source" : "asset";
}

// ---------------------------------------------------------------------------
// Reading order for the dossier text: markup first, then the script module
// graph in dependency-discovery order, then stylesheets, then leftovers.
// ---------------------------------------------------------------------------

function readText(file: FoundFile): string {
  return readFileSync(file.abs, "utf8");
}

function resolveSibling(fromRel: string, specifier: string): string {
  const joined = normalize(join(dirname(fromRel), specifier));
  return joined.split(sep).join("/");
}

function orderSources(sources: FoundFile[]): FoundFile[] {
  const byRel = new Map(sources.map((f) => [f.rel, f]));
  const extOf = (f: FoundFile) => extname(f.rel).toLowerCase();
  const pages = sources.filter((f) => extOf(f) === ".html" || extOf(f) === ".htm");
  const scripts = sources.filter((f) => SCRIPT_EXTENSIONS.has(extOf(f)));
  const styles = sources.filter((f) => extOf(f) === ".css");
  const rest = sources.filter(
    (f) => !pages.includes(f) && !scripts.includes(f) && !styles.includes(f),
  );

  const sorted = (list: FoundFile[]) =>
    [...list].sort((a, b) => (a.rel < b.rel ? -1 : a.rel > b.rel ? 1 : 0));

  // Entry scripts are whatever the pages load; walk their import graph
  // depth-first so a module always appears before the modules it pulls in
  // for the first time.
  const visited = new Set<string>();
  const graphOrder: FoundFile[] = [];
  const visit = (rel: string): void => {
    const file = byRel.get(rel);
    if (!file || visited.has(rel) || !SCRIPT_EXTENSIONS.has(extOf(file))) return;
    visited.add(rel);
    graphOrder.push(file);
    const importPattern = /(?:from\s+|import\s+)["'](\.[^"']+)["']/g;
    for (const match of readText(file).matchAll(importPattern)) {
      visit(resolveSibling(rel, match[1]));
    }
  };
  for (const page of sorted(pages)) {
    const scriptPattern = /<script[^>]+src="([^"]+)"/g;
    for (const match of readText(page).matchAll(scriptPattern)) {
      visit(resolveSibling(page.rel, match[1]));
    }
  }
  for (const script of sorted(scripts)) visit(script.rel);

  return [...sorted(pages), ...graphOrder, ...sorted(styles), ...sorted(rest)];
}

// ---------------------------------------------------------------------------
// Dossier text: a header with the inventory totals, then one fenced block
// per source file in reading order.
// ---------------------------------------------------------------------------

function countLines(text: string): number {
  if (text.length === 0) return 0;
  const breaks = text.split("\n").length - 1;
  return text.endsWith("\n") ? breaks : breaks + 1;
}

function fenceLanguage(file: FoundFile): string {
  return extname(file.rel).slice(1).toLowerCase();
}

function buildText(
  ordered: FoundFile[],
  tallies: { sources: FoundFile[]; vendored: FoundFile[]; assets: FoundFile[]; folders: number },
): string {
  const sum = (list: FoundFile[]) => list.reduce((n, f) => n + f.bytes, 0);
  const sourceBytes = sum(tallies.sources);
  const vendoredBytes = sum(tallies.vendored);
  const assetBytes = sum(tallies.assets);
  const entryCount = tallies.sources.length + tallies.vendored.length + tallies.assets.length + tallies.folders;
  const assetLine = tallies.assets.length === 0
    ? "Assets: none"
    : `Assets: ${tallies.assets.length} (${assetBytes} bytes)`;

  const header = [
    "## Game",
    "",
    `Source files: ${tallies.sources.length} (${sourceBytes} bytes)`,
    `Vendored files: ${tallies.vendored.length} (${vendoredBytes} bytes)`,
    assetLine,
    `Totals: ${entryCount} files and directories (${sourceBytes + vendoredBytes + assetBytes} bytes)`,
    "",
    "## Sources",
    "",
  ].join("\n") + "\n";

  const blocks = ordered.map((file) => {
    const body = readText(file);
    return (
      `### ${file.rel} (${countLines(body)} lines, ${file.bytes} bytes)\n\n` +
      "```" + fenceLanguage(file) + "\n" +
      body +
      "```\n"
    );
  });

  return header + blocks.join("\n");
}

// ---------------------------------------------------------------------------
// Stills: every screenshot becomes a base64 image record with its digest.
// ---------------------------------------------------------------------------

const MEDIA_TYPES: Record<string, string> = {
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
  ".gif": "image/gif",
  ".webp": "image/webp",
  ".svg": "image/svg+xml",
};

function collectImages(): { cover: number; images: object[] } {
  // A missing stills folder should degrade to an empty gallery, not abort
  // the whole package — the text dossier is still worth grading.
  let names: string[] = [];
  try {
    names = readdirSync(shotsRoot)
      .filter((name) => statSync(join(shotsRoot, name)).isFile())
      .sort();
  } catch {
    names = [];
  }
  const images = names.map((name) => {
    const raw = readFileSync(join(shotsRoot, name));
    return {
      base64: raw.toString("base64"),
      media_type: MEDIA_TYPES[extname(name).toLowerCase()] ?? "application/octet-stream",
      name,
      sha256: createHash("sha256").update(raw).digest("hex"),
    };
  });
  const coverAt = names.findIndex((name) => name.toLowerCase().includes("cover"));
  return { cover: coverAt >= 0 ? coverAt : 0, images };
}

// ---------------------------------------------------------------------------
// Package: emit dossier.json and mirror the two input folders verbatim.
// ---------------------------------------------------------------------------

function main(): void {
  const inventory = { files: [] as FoundFile[], folders: 0 };
  walkTree(gameRoot, inventory);

  const tallies = {
    sources: inventory.files.filter((f) => bucketOf(f) === "source"),
    vendored: inventory.files.filter((f) => bucketOf(f) === "vendored"),
    assets: inventory.files.filter((f) => bucketOf(f) === "asset"),
    folders: inventory.folders,
  };

  const { cover, images } = collectImages();
  const dossier = {
    cover,
    images,
    schema: "makefun/dossier/v1",
    text: buildText(orderSources(tallies.sources), tallies),
  };

  mkdirSync(outRoot, { recursive: true });
  writeFileSync(join(outRoot, "dossier.json"), JSON.stringify(dossier));
  cpSync(gameRoot, join(outRoot, "game"), { recursive: true });
  cpSync(shotsRoot, join(outRoot, "screenshots"), { recursive: true });

  const shotList = (images as { name: string }[]).map((i) => i.name).join(", ");
  console.log(
    `Willowmere Garden packaged: ${tallies.sources.length} source files, ` +
      `${images.length} screenshots (${shotList}) -> ${join(outRoot, "dossier.json")}`,
  );
}

main();
