const { app, BrowserWindow, net, protocol, session } = require("electron");
const { mkdirSync } = require("node:fs");
const path = require("node:path");
const { pathToFileURL } = require("node:url");
const { productName } = require("../package.json");

const origin = "pace://app";
const root = path.resolve(__dirname, "../out");

function isAppFrame(details) {
  return details.isMainFrame && details.requestingUrl?.split("#", 1)[0] === `${origin}/`;
}

if (!app.commandLine.hasSwitch("user-data-dir")) {
  // Keep workouts and preferences under the original Pace profile after rebranding.
  const userData = path.join(app.getPath("appData"), "Pace");
  mkdirSync(userData, { recursive: true });
  app.setPath("userData", userData);
}

protocol.registerSchemesAsPrivileged([
  { scheme: "pace", privileges: { standard: true, secure: true, supportFetchAPI: true } },
]);

function serveApp(request) {
  try {
    const url = new URL(request.url);
    if (url.host !== "app" || request.method !== "GET") return new Response(null, { status: 404 });
    const pathname = url.pathname === "/" ? "/index.html" : decodeURIComponent(url.pathname);
    const file = path.resolve(root, `.${pathname}`);
    if (!file.startsWith(root + path.sep)) return new Response(null, { status: 404 });
    return net.fetch(pathToFileURL(file).href);
  } catch {
    return new Response(null, { status: 400 });
  }
}

function createWindow() {
  const window = new BrowserWindow({
    title: productName,
    icon: path.join(root, "nuadmaew-pace.png"),
    width: 1280,
    height: 850,
    minWidth: 360,
    minHeight: 500,
    backgroundColor: "#100c17",
    autoHideMenuBar: true,
    webPreferences: {
      sandbox: true,
      contextIsolation: true,
      nodeIntegration: false,
      backgroundThrottling: false,
    },
  });

  window.removeMenu();
  window.webContents.setWindowOpenHandler(() => ({ action: "deny" }));
  window.webContents.on("will-navigate", (event) => event.preventDefault());
  void window.loadURL(`${origin}/`);
}

if (!app.requestSingleInstanceLock()) {
  app.quit();
} else {
  app.on("second-instance", () => {
    const [window] = BrowserWindow.getAllWindows();
    if (!window) return;
    if (window.isMinimized()) window.restore();
    window.focus();
  });

  app.whenReady().then(() => {
    protocol.handle("pace", serveApp);
    session.defaultSession.setPermissionRequestHandler((_contents, permission, reply, details) => {
      reply((permission === "fullscreen" || permission === "screen-wake-lock") && isAppFrame(details));
    });
    session.defaultSession.setPermissionCheckHandler((_contents, permission, _origin, details) => {
      return permission === "screen-wake-lock" && isAppFrame(details);
    });
    createWindow();
    app.on("activate", () => {
      if (BrowserWindow.getAllWindows().length === 0) createWindow();
    });
  });
  app.on("window-all-closed", () => {
    if (process.platform !== "darwin") app.quit();
  });
}
