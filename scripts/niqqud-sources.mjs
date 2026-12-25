// Prints, as JSON, every text that the app can show with niqqud.
import { readFileSync } from 'node:fs'
import { runnerImport } from 'vite'

const { module } = await runnerImport('./src/niqqud/sources.ts', { configFile: false, logLevel: 'silent' })

process.stdout.write(JSON.stringify(module.niqqudSources(readFileSync('src/App.tsx', 'utf8'))))
