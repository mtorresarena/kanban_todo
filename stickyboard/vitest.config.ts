import { defineConfig } from 'vitest/config'
import { resolve } from 'path'

export default defineConfig({
    test: {
        environment: 'node',
        include: ['electron/**/*.test.ts', 'src/**/*.test.ts', 'src/**/*.test.tsx'],
        globals: true,
        coverage: {
            reporter: ['text', 'html'],
            include: ['electron/**/*.ts', 'src/**/*.ts', 'src/**/*.tsx'],
            exclude: ['**/*.test.*', '**/index.*', '**/*.d.ts']
        }
    },
    resolve: {
        alias: {
            '@': resolve(__dirname, 'src'),
            '@electron': resolve(__dirname, 'electron')
        }
    }
})
