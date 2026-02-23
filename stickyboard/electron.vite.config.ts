import { defineConfig } from 'electron-vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { resolve } from 'path'

// Renaming the entry to 'index' so electron-vite outputs out/main/index.js
const mainEntry = { index: resolve(__dirname, 'electron/main.ts') }
const preloadEntry = { index: resolve(__dirname, 'electron/preload.ts') }

export default defineConfig({
    main: {
        build: {
            rollupOptions: {
                input: mainEntry,
                external: ['better-sqlite3', 'electron'],
                output: {
                    format: 'cjs',
                    entryFileNames: '[name].js'
                }
            },
            minify: false
        },
        resolve: {
            alias: {
                '@electron': resolve(__dirname, 'electron')
            }
        }
    },
    preload: {
        build: {
            rollupOptions: {
                input: preloadEntry,
                external: ['electron'],
                output: {
                    format: 'cjs',
                    entryFileNames: '[name].js'
                }
            }
        }
    },
    renderer: {
        root: 'src',
        build: {
            rollupOptions: {
                input: { index: resolve(__dirname, 'src/index.html') }
            }
        },
        plugins: [react(), tailwindcss()],
        resolve: {
            alias: { '@': resolve(__dirname, 'src') }
        }
    }
})
