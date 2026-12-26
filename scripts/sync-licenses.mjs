#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";

const rootDir = process.cwd();
const pkgPath = path.join(rootDir, "package.json");
const lockPath = path.join(rootDir, "package-lock.json");
const docPath = path.join(rootDir, "docs", "AI_AND_LICENSES.md");

const START_MARKER = "<!-- AUTO-SYNC:DEPS-START -->";
const END_MARKER = "<!-- AUTO-SYNC:DEPS-END -->";

if (!fs.existsSync(docPath)) {
  console.error("docs/AI_AND_LICENSES.md not found; skipping license sync.");
  process.exit(0);
}

function readJsonSafe(filePath) {
  try {
    return JSON.parse(fs.readFileSync(filePath, "utf8"));
  } catch {
    return null;
  }
}

function resolvePackageInfo(name, declaredRange, lockData) {
  const installedPkgPath = path.join(rootDir, "node_modules", ...name.split("/"), "package.json");
  const installedPkg = readJsonSafe(installedPkgPath);

  let version = installedPkg?.version || declaredRange;
  let license = installedPkg?.license;

  if (!license && installedPkg?.licenses && Array.isArray(installedPkg.licenses)) {
    license = installedPkg.licenses.map((l) => l.type || l).join(" / ");
  }

  if ((!installedPkg || !license) && lockData?.packages) {
    const lockEntry = lockData.packages[`node_modules/${name}`];
    if (lockEntry) {
      version = version || lockEntry.version || declaredRange;
      license = license || lockEntry.license;
    }
  }

  const repoUrl =
    typeof installedPkg?.homepage === "string"
      ? installedPkg.homepage
      : typeof installedPkg?.repository === "string"
        ? installedPkg.repository
        : typeof installedPkg?.repository?.url === "string"
          ? installedPkg.repository.url.replace(/^git\+/, "").replace(/\.git$/, "")
          : `https://www.npmjs.com/package/${name}`;

  return {
    name,
    version: String(version || "-"),
    license: String(license || "Check package.json"),
    source: repoUrl,
  };
}

const rows = [
  "| `@fission-ai/openspec` | Global Dev CLI | `2.4.2` | `MIT` | https://github.com/Fission-AI/OpenSpec |",
];

const rootPkg = readJsonSafe(pkgPath);
const lockData = readJsonSafe(lockPath);

if (rootPkg) {
  const groups = [
    ["dependencies", "Runtime"],
    ["devDependencies", "Dev"],
  ];

  for (const [field, label] of groups) {
    const deps = rootPkg[field] || {};
    const names = Object.keys(deps).sort((a, b) => a.localeCompare(b));
    for (const name of names) {
      const info = resolvePackageInfo(name, deps[name], lockData);
      rows.push(
        `| \`${info.name}\` | ${label} | \`${info.version}\` | \`${info.license}\` | ${info.source} |`
      );
    }
  }
} else {
  rows.push(
    "| *(Menunggu inisialisasi `package.json` aplikasi)* | — | — | — | Akan terisi otomatis saat dependensi proyek dipasang |"
  );
}

const tableBlock = [
  START_MARKER,
  "| Package | Tipe | Versi | Lisensi | Sumber / Keterangan |",
  "| :--- | :--- | :--- | :--- | :--- |",
  ...rows,
  END_MARKER,
].join("\n");

const currentDoc = fs.readFileSync(docPath, "utf8");
const startIdx = currentDoc.indexOf(START_MARKER);
const endIdx = currentDoc.indexOf(END_MARKER);

if (startIdx === -1 || endIdx === -1 || endIdx < startIdx) {
  console.error("Markers not found in docs/AI_AND_LICENSES.md; skipping.");
  process.exit(0);
}

const updatedDoc =
  currentDoc.slice(0, startIdx) +
  tableBlock +
  currentDoc.slice(endIdx + END_MARKER.length);

if (updatedDoc !== currentDoc) {
  fs.writeFileSync(docPath, updatedDoc, "utf8");
  console.log("Updated docs/AI_AND_LICENSES.md dependency table.");
} else {
  console.log("docs/AI_AND_LICENSES.md is already up to date.");
}
