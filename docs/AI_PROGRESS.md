# Nuadmaew Pace

The Windows app uses Tauri 2, Rust, and a statically exported Next.js frontend.

## Architecture decisions

- Tauri v2 uses the system WebView2 runtime. Existing Electron preferences migrate once into the Tauri profile.
- The standalone Windows executable is an offline build. The GitHub release build gets its update endpoint and public key from the release workflow.
- Updates require a valid signature bound to the version in the manifest. Installation is available after active timers are finished or reset.

## Remaining release work

- The local Git remote is `https://github.com/Nuadmaew-Dev/Pace..git`.
- Configure the release signing key and GitHub Actions settings using the README. Run the Windows release workflow, review the draft, and publish it so clients can read the public update manifest.
- Verify a live GitHub Releases upgrade between two published Windows versions.
