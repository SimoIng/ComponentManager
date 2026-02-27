// electron/main.ts
// Entry point del main process di Electron

import { app, BrowserWindow } from 'electron';
import * as path from 'path';
import { initDatabase } from './database';
import { registerIpcHandlers } from './ipc-handlers';

let mainWindow: BrowserWindow | null = null;

function createWindow(): void {
  mainWindow = new BrowserWindow({
    width: 1280,
    height: 800,
    icon: path.join(__dirname, '../public/icon.png'), 
    minWidth: 900,
    minHeight: 600,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,    // Sicurezza: isola i contesti
      nodeIntegration: false,    // Sicurezza: no Node nel renderer
    },
    // Opzionale: nascondi la barra del titolo per un look più moderno
    // titleBarStyle: 'hiddenInset',
  });

  // In sviluppo carica il dev server di Angular
  // In produzione carica i file compilati
  const isDev = !app.isPackaged;

  if (isDev) {
    mainWindow.loadURL('http://localhost:4200');
    mainWindow.webContents.openDevTools();
  } else {
    mainWindow.loadFile(path.join(__dirname, '../dist/browser/index.html'));
  }

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

// === APP LIFECYCLE ===

app.whenReady().then(() => {
  // 1. Inizializza il database SQLite
  initDatabase();

  // 2. Registra gli handler IPC
  registerIpcHandlers();

  // 3. Crea la finestra
  createWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

