// FAJR för Windows.
//
// Appen visar samma sidor som webbplatsen (byggda med `npm run desktop:web` till mappen web/),
// men fönstret stängs aldrig på riktigt: det göms och FAJR ligger kvar vid klockan i systemfältet.
// Därför fortsätter sidans timrar att gå, och larm och adhan ringer även när fönstret är stängt.
const {
  app,
  BrowserWindow,
  Menu,
  Tray,
  ipcMain,
  nativeImage,
  net,
  powerMonitor,
  powerSaveBlocker,
  protocol,
  shell,
} = require('electron');
const fs = require('node:fs');
const path = require('node:path');
const { pathToFileURL } = require('node:url');

const APP_ID = 'com.homse00.fajr';
const WEB_DIR = path.join(__dirname, 'web');
const START_URL = 'app://fajr/';
const HIDDEN_ARG = '--hidden';

// Sidan laddas från app://fajr/ i stället för file://, så att adresser som /data/... fungerar.
protocol.registerSchemesAsPrivileged([
  { scheme: 'app', privileges: { standard: true, secure: true, supportFetchAPI: true, stream: true, corsEnabled: true } },
]);

// Larmet måste kunna spela ljud utan att någon har klickat i fönstret först.
app.commandLine.appendSwitch('autoplay-policy', 'no-user-gesture-required');
// Windows-notiser visas med appens namn och ikon.
if (process.platform === 'win32') app.setAppUserModelId(APP_ID);

if (!app.requestSingleInstanceLock()) {
  app.quit();
} else {
  /** @type {BrowserWindow | null} */
  let win = null;
  /** @type {Tray | null} */
  let tray = null;
  let quitting = false;
  let blockerId = null;

  // ---- Inställningar för datorappen (userData/desktop.json) -------------------------------

  const settingsFile = () => path.join(app.getPath('userData'), 'desktop.json');
  function readSettings() {
    try {
      return JSON.parse(fs.readFileSync(settingsFile(), 'utf8'));
    } catch {
      return {};
    }
  }
  function writeSettings(patch) {
    const next = { ...readSettings(), ...patch };
    fs.mkdirSync(path.dirname(settingsFile()), { recursive: true });
    fs.writeFileSync(settingsFile(), JSON.stringify(next, null, 2));
    return next;
  }

  // ---- Starta med Windows --------------------------------------------------------------------

  const loginArgs = [HIDDEN_ARG];
  const autostartOn = () => app.getLoginItemSettings({ args: loginArgs }).openAtLogin;
  function setAutostart(on) {
    app.setLoginItemSettings({ openAtLogin: on, args: loginArgs });
  }

  // ---- Håll datorn vaken ----------------------------------------------------------------------

  function setKeepAwake(on) {
    if (on && blockerId === null) blockerId = powerSaveBlocker.start('prevent-app-suspension');
    if (!on && blockerId !== null) {
      powerSaveBlocker.stop(blockerId);
      blockerId = null;
    }
    writeSettings({ keepAwake: on });
  }

  // ---- Fönstret --------------------------------------------------------------------------------

  function showWindow() {
    if (!win) return;
    if (win.isMinimized()) win.restore();
    win.show();
    // Windows låter inte appar ta fokus fritt; "alltid överst" en kort stund lyfter fram larmet.
    win.setAlwaysOnTop(true);
    win.focus();
    setTimeout(() => win && !win.isDestroyed() && win.setAlwaysOnTop(false), 1500);
    win.flashFrame(true);
  }

  function createWindow(startHidden) {
    win = new BrowserWindow({
      width: 460,
      height: 880,
      minWidth: 380,
      minHeight: 560,
      show: false,
      title: 'FAJR',
      backgroundColor: '#0B1028',
      icon: path.join(__dirname, 'icon.png'),
      autoHideMenuBar: true,
      webPreferences: {
        preload: path.join(__dirname, 'preload.js'),
        contextIsolation: true,
        sandbox: true,
        // Timrarna i ett gömt fönster får inte bromsas, annars kommer larmet för sent.
        backgroundThrottling: false,
      },
    });
    Menu.setApplicationMenu(null);
    win.loadURL(START_URL);
    win.once('ready-to-show', () => {
      if (!startHidden) win.show();
    });
    win.on('focus', () => win.flashFrame(false));

    // Stäng = göm. Avsluta görs från menyn vid klockan.
    win.on('close', (e) => {
      if (quitting) return;
      e.preventDefault();
      win.hide();
      if (!readSettings().trayHintShown && tray) {
        tray.displayBalloon?.({
          iconType: 'info',
          title: 'FAJR is still running',
          content: 'Alarms and adhan keep working. Find FAJR next to the clock.',
        });
        writeSettings({ trayHintShown: true });
      }
    });

    // Länkar till andra webbplatser (t.ex. källorna) öppnas i webbläsaren.
    win.webContents.setWindowOpenHandler(({ url }) => {
      if (/^https?:/.test(url)) void shell.openExternal(url);
      return { action: 'deny' };
    });
    win.webContents.on('will-navigate', (e, url) => {
      if (!url.startsWith('app://')) {
        e.preventDefault();
        if (/^https?:/.test(url)) void shell.openExternal(url);
      }
    });
  }

  // ---- Ikonen vid klockan --------------------------------------------------------------------

  function buildMenu() {
    return Menu.buildFromTemplate([
      { label: 'Open FAJR', click: showWindow },
      { label: 'Stop sound', click: () => win?.webContents.send('fajr:stop-sound') },
      { type: 'separator' },
      {
        label: 'Start with Windows',
        type: 'checkbox',
        checked: autostartOn(),
        click: (item) => setAutostart(item.checked),
      },
      {
        label: 'Keep the computer awake for alarms',
        type: 'checkbox',
        checked: blockerId !== null,
        click: (item) => setKeepAwake(item.checked),
      },
      { type: 'separator' },
      {
        label: 'Quit FAJR (no alarms until it is opened again)',
        click: () => {
          quitting = true;
          app.quit();
        },
      },
    ]);
  }

  function createTray() {
    tray = new Tray(nativeImage.createFromPath(path.join(__dirname, 'tray.png')));
    tray.setToolTip('FAJR');
    tray.setContextMenu(buildMenu());
    tray.on('click', showWindow);
    // Bocken för autostart kan ändras i Windows inställningar; läs om den när menyn öppnas.
    tray.on('right-click', () => tray.setContextMenu(buildMenu()));
  }

  // ---- Start ---------------------------------------------------------------------------------

  app.on('second-instance', showWindow);
  app.on('before-quit', () => {
    quitting = true;
  });

  app.whenReady().then(() => {
    protocol.handle('app', (request) => {
      const rel = decodeURIComponent(new URL(request.url).pathname);
      let file = path.normalize(path.join(WEB_DIR, rel));
      if (!file.startsWith(WEB_DIR)) return new Response('Not found', { status: 404 });
      if (!fs.existsSync(file) || fs.statSync(file).isDirectory()) {
        // En fil som saknas (t.ex. en månad som inte finns i appen) ger 404, så att sidan kan
        // hämta den från webbplatsen. Allt annat är en sida i appen och får index.html.
        if (path.extname(rel)) return new Response('Not found', { status: 404 });
        file = path.join(WEB_DIR, 'index.html');
      }
      return net.fetch(pathToFileURL(file).toString());
    });

    ipcMain.on('fajr:show', showWindow);

    // Första gången: starta med Windows (går att stänga av i menyn vid klockan).
    const s = readSettings();
    if (app.isPackaged && !s.autostartInitialized) {
      setAutostart(true);
      writeSettings({ autostartInitialized: true });
    }
    if (s.keepAwake) setKeepAwake(true);

    createWindow(process.argv.includes(HIDDEN_ARG));
    createTray();

    // Efter viloläge: ladda om sidan så att alla larm och påminnelser räknas om från klockan.
    powerMonitor.on('resume', () => {
      setTimeout(() => win && !win.isDestroyed() && win.webContents.reload(), 3000);
    });
  });

  // Fönstret göms i stället för att stängas, så appen avslutas bara från menyn.
  app.on('window-all-closed', () => {
    if (quitting) app.quit();
  });
}
