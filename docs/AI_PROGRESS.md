# Nuadmaew Pace

The Windows app uses Tauri 2, Rust, and a statically exported Next.js frontend.

## Architecture decisions

- Tauri v2 uses the system WebView2 runtime. Existing Electron preferences migrate once into the Tauri profile.
- The standalone Windows executable is an offline build. The GitHub release build gets its update endpoint and public key from the release workflow.
- Updates require a valid signature bound to the version in the manifest. Installation is available after active timers are finished or reset.

## Remaining release work

- The offline Windows v2.2.0 build adds overall Interval time, saved workout duplication, native JSON export, and rectangular Layout Studio blocks with shared outlines.
- Verified the v2.2.0 executable, timer and layout behavior, legacy layout loading, browser JSON exports, and native file writing with UTF-8 and failure cleanup. Native Save As button and cancellation still need an interactive check. Keep the v2.1.0 build until that check passes.
- The local Git remote is `https://github.com/Nuadmaew-Dev/Pace..git`.
- Configure the release signing key and GitHub Actions settings using the README. Run the Windows release workflow, review the draft, and publish it so clients can read the public update manifest.
- Verify a live GitHub Releases upgrade between two published Windows versions.
