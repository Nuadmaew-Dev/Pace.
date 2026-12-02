import { spawnSync } from "node:child_process";
import { copyFileSync, mkdirSync, readFileSync } from "node:fs";
import { resolve } from "node:path";

const { productName, version } = JSON.parse(readFileSync("package.json", "utf8"));
const target = "x86_64-pc-windows-msvc";
const targetDir = resolve(process.env.CARGO_TARGET_DIR ?? "src-tauri/target");
const release = resolve("release", version);
const result = spawnSync("cargo", [
  "build", "--locked", "--release", "--manifest-path", "src-tauri/Cargo.toml",
  "--target", target, "--target-dir", targetDir,
], { stdio: "inherit" });

if (result.error) throw result.error;
if (result.status !== 0) process.exit(result.status ?? 1);
mkdirSync(release, { recursive: true });
const executable = resolve(release, `${productName}.exe`);
copyFileSync(resolve(targetDir, target, "release", "nuadmaew-pace.exe"), executable);
console.log(executable);
