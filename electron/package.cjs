const { packager } = require("@electron/packager");

packager({
  dir: ".",
  out: process.argv[2] ?? "release",
  platform: "win32",
  arch: "x64",
  asar: true,
  overwrite: true,
  prune: false,
  ignore: (file) => !/^\/(?:out(?:\/|$)|electron(?:\/main\.cjs)?$|package\.json$)/.test(file) && file !== "",
}).then(
  (paths) => console.log(paths.join("\n")),
  (error) => {
    console.error(error);
    process.exitCode = 1;
  },
);
