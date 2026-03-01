import { app, BrowserWindow, ipcMain, globalShortcut, shell } from 'electron'
import { join } from 'path'
import { electronApp, optimizer, is } from '@electron-toolkit/utils'
import { initDatabase } from './db/database'
import { registerBoardHandlers } from './ipc/boards.ipc'
import { registerColumnHandlers } from './ipc/columns.ipc'
import { registerNoteHandlers } from './ipc/notes.ipc'
import { registerLabelHandlers } from './ipc/labels.ipc'

let mainWindow: BrowserWindow | null = null

function createWindow(): void {
    mainWindow = new BrowserWindow({
        width: 1280,
        height: 800,
        minWidth: 800,
        minHeight: 600,
        show: false,
        autoHideMenuBar: true,
        titleBarStyle: process.platform === 'darwin' ? 'hiddenInset' : 'default',
        webPreferences: {
            preload: join(__dirname, '../preload/index.js'),
            sandbox: false,
            contextIsolation: true,
            nodeIntegration: false
        }
    })

    mainWindow.on('ready-to-show', () => {
        mainWindow!.show()
    })

    mainWindow.webContents.setWindowOpenHandler((details) => {
        shell.openExternal(details.url)
        return { action: 'deny' }
    })

    if (is.dev && process.env['ELECTRON_RENDERER_URL']) {
        mainWindow.loadURL(process.env['ELECTRON_RENDERER_URL'])
    } else {
        mainWindow.loadFile(join(__dirname, '../renderer/index.html'))
    }
}

function createQuickCaptureWindow(): BrowserWindow {
    const qcWindow = new BrowserWindow({
        width: 480,
        height: 200,
        frame: false,
        alwaysOnTop: true,
        resizable: false,
        skipTaskbar: true,
        show: false,
        webPreferences: {
            preload: join(__dirname, '../preload/index.js'),
            sandbox: false,
            contextIsolation: true,
            nodeIntegration: false
        }
    })

    if (is.dev && process.env['ELECTRON_RENDERER_URL']) {
        qcWindow.loadURL(`${process.env['ELECTRON_RENDERER_URL']}#quick-capture`)
    } else {
        qcWindow.loadFile(join(__dirname, '../renderer/index.html'), {
            hash: 'quick-capture'
        })
    }

    qcWindow.on('blur', () => qcWindow.hide())
    return qcWindow
}

app.whenReady().then(() => {
    electronApp.setAppUserModelId('com.stickyboard')
    app.on('browser-window-created', (_, window) => {
        optimizer.watchWindowShortcuts(window)
    })

    // Init SQLite
    initDatabase()

    // Register IPC handlers
    registerBoardHandlers()
    registerColumnHandlers()
    registerNoteHandlers()
    registerLabelHandlers()

    createWindow()

    // Quick Capture global shortcut — created lazily on first trigger
    let qcWindow: BrowserWindow | null = null

    globalShortcut.register('CommandOrControl+Shift+N', () => {
        if (!qcWindow || qcWindow.isDestroyed()) {
            qcWindow = createQuickCaptureWindow()
        }
        if (qcWindow.isVisible()) {
            qcWindow.hide()
        } else {
            qcWindow.center()
            qcWindow.show()
            qcWindow.focus()
        }
    })

    app.on('activate', () => {
        if (BrowserWindow.getAllWindows().length === 0) createWindow()
    })
})

app.on('window-all-closed', () => {
    if (process.platform !== 'darwin') {
        globalShortcut.unregisterAll()
        app.quit()
    }
})

// IPC: close quick capture from renderer
ipcMain.on('quick-capture:close', () => {
    BrowserWindow.getAllWindows()
        .filter((w) => w !== mainWindow)
        .forEach((w) => w.hide())
})

export { mainWindow }
