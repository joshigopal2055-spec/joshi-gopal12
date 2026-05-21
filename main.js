const { app, BrowserWindow, ipcMain, dialog, Menu } = require('electron');
const path = require('node:path');
const fs = require('node:fs');

let currentFilePath = path.join(app.getPath('documents'), 'quicknote.txt');

// Helper function: read note
function readNote() {
  try {
    if (!fs.existsSync(currentFilePath)) {
      return '';
    }

    return fs.readFileSync(currentFilePath, 'utf-8');
  } catch (err) {
    console.error('Read Error:', err);
    return '';
  }
}

// Helper function: write note
function writeNote(text) {
  try {
    fs.writeFileSync(currentFilePath, text, 'utf-8');
    return true;
  } catch (err) {
    console.error('Write Error:', err);
    return false;
  }
}

function createWindow() {
  const win = new BrowserWindow({
    width: 900,
    height: 600,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false
    }
  });

  win.loadFile('index.html');

  // Build menu
  const template = [
    {
      label: 'File',
      submenu: [
        {
          label: 'New Note',
          click: () => {
            currentFilePath = path.join(app.getPath('documents'), 'quicknote.txt');
            win.webContents.send('menu-new-note');
          }
        },
        { label: 'Save', click: () => win.webContents.send('menu-save') },
        {
          label: 'Save As...',
          click: async () => {
            const { canceled, filePath } = await dialog.showSaveDialog(win, {
              title: 'Save Note As',
              defaultPath: currentFilePath,
              filters: [{ name: 'Text Files', extensions: ['txt'] }]
            });

            if (!canceled && filePath) {
              currentFilePath = filePath;
              win.webContents.send('menu-save-as', filePath);
            }
          }
        },
        {
          label: 'Load',
          click: async () => {
            const { canceled, filePaths } = await dialog.showOpenDialog(win, {
              title: 'Open Note',
              filters: [{ name: 'Text Files', extensions: ['txt'] }],
              properties: ['openFile']
            });

            if (!canceled && filePaths.length > 0) {
              currentFilePath = filePaths[0];
              win.webContents.send('menu-load', currentFilePath);
            }
          }
        },
        {
          label: 'Delete',
          click: async () => {
            if (fs.existsSync(currentFilePath)) {
              await fs.promises.unlink(currentFilePath);
              win.webContents.send('menu-delete');
            }
          }
        },
        { type: 'separator' },
        { role: 'quit' }
      ]
    },
    {
      label: 'Edit',
      submenu: [
        { role: 'undo' },
        { role: 'redo' },
        { type: 'separator' },
        { role: 'cut' },
        { role: 'copy' },
        { role: 'paste' },
        { role: 'selectAll' }
      ]
    },
    {
      label: 'View',
      submenu: [
        { role: 'reload' },
        { role: 'forceReload' },
        { role: 'toggleDevTools' },
        { type: 'separator' },
        { role: 'resetZoom' },
        { role: 'zoomIn' },
        { role: 'zoomOut' },
        { type: 'separator' },
        { role: 'togglefullscreen' }
      ]
    },
    {
      label: 'Window',
      submenu: [
        { role: 'minimize' },
        { role: 'close' }
      ]
    },
    {
      label: 'Help',
      submenu: [
        {
          label: 'About',
          click: () => {
            dialog.showMessageBox(win, {
              type: 'info',
              title: 'About QuickNote',
              message: 'QuickNote\nA simple Electron note app.'
            });
          }
        }
      ]
    }
  ];

  const menu = Menu.buildFromTemplate(template);
  Menu.setApplicationMenu(menu);
}

app.whenReady().then(() => {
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

// IPC handlers
ipcMain.handle('save-note', async (event, text) => {
  try {
    const success = writeNote(text);

    return { success };
  } catch (err) {
    dialog.showErrorBox('Save Error', `Could not save note: ${err.message}`);
    return { success: false, error: err.message };
  }
});

ipcMain.handle('load-note', async () => {
  try {
    return readNote();
  } catch (err) {
    dialog.showErrorBox('Load Error', `Could not load note: ${err.message}`);
    return '';
  }
});

ipcMain.handle('delete-note', async () => {
  try {
    if (fs.existsSync(currentFilePath)) {
      await fs.promises.unlink(currentFilePath);
    }

    return { success: true };
  } catch (err) {
    dialog.showErrorBox('Delete Error', `Could not delete note: ${err.message}`);
    return { success: false, error: err.message };
  }
});