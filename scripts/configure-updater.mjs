import { readFileSync, writeFileSync } from "node:fs";

const config = JSON.parse(readFileSync("src-tauri/tauri.conf.json", "utf8"));
const { version } = JSON.parse(readFileSync("package.json", "utf8"));
const cargoVersion = readFileSync("src-tauri/Cargo.toml", "utf8").match(/^version = "([^"]+)"$/m)?.[1];
const repository = process.env.GITHUB_REPOSITORY;
const pubkey = process.env.PACE_UPDATER_PUBLIC_KEY?.trim();

if (version !== config.version || version !== cargoVersion) {
  throw new Error("Set the same release version in package.json, Cargo.toml, and tauri.conf.json.");
}
if (!repository || !/^[A-Za-z0-9-]+\/[A-Za-z0-9_.-]+$/.test(repository)) {
  throw new Error("Set GITHUB_REPOSITORY to the GitHub owner and repository name.");
}
if (!pubkey) throw new Error("Set PACE_UPDATER_PUBLIC_KEY to the contents of the updater public key.");

writeFileSync("src-tauri/tauri.release.json", JSON.stringify({
  bundle: { active: true, targets: ["nsis"], createUpdaterArtifacts: true },
  plugins: {
    updater: {
      pubkey,
      endpoints: [`https://github.com/${repository}/releases/latest/download/latest.json`],
      requireSignedVersion: true,
    },
  },
}, null, 2));
