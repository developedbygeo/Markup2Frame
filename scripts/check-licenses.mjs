import { execSync } from "node:child_process";

const ALLOWED_LICENSES = [
  "0BSD",
  "Apache-2.0",
  "BlueOak-1.0.0",
  "BSD-2-Clause",
  "BSD-3-Clause",
  "CC-BY-4.0",
  "CC0-1.0",
  "ISC",
  "MIT",
  "MIT License",
  "MPL-2.0",
  "Unlicense",
];
const LARGEST_LISTING = 64 * 1024 * 1024;

function isAllowed(licenseExpression) {
  const alternatives = licenseExpression.replace(/[()]/g, "").split(/\s+OR\s+/);
  return alternatives.some((alternative) =>
    alternative.split(/\s+AND\s+/).every((license) => ALLOWED_LICENSES.includes(license.trim())),
  );
}

function installedPackagesByLicense() {
  const listing = execSync("pnpm licenses list --json", {
    encoding: "utf8",
    maxBuffer: LARGEST_LISTING,
  });
  return Object.entries(JSON.parse(listing));
}

const packagesByLicense = installedPackagesByLicense();
const packageCount = packagesByLicense.reduce((count, [, packages]) => count + packages.length, 0);
const refused = packagesByLicense.filter(([license]) => !isAllowed(license));

if (refused.length === 0) {
  console.log(`licenses ok: ${packageCount} JavaScript packages`);
} else {
  for (const [license, packages] of refused) {
    const names = packages.map((dependency) => dependency.name).join(", ");
    console.error(`${license} is not an allowed license: ${names}`);
  }
  process.exitCode = 1;
}
