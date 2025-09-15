#!/usr/bin/env node

import fs from 'fs/promises'
import { StyleCloner } from './index'

async function main() {
  const args = process.argv.slice(2)
  
  if (args.includes('--help')) {
    printHelp()
    return
  }
  
  if (args.includes('--version')) {
    console.log('1.0.0')
    return
  }
  
  const inputFile = args.find(arg => !arg.startsWith('--'))
  if (!inputFile) {
    console.error('Input file required')
    process.exit(1)
  }
  
  const content = await fs.readFile(inputFile, 'utf-8')
  const cloner = new StyleCloner()
  const profile = await cloner.analyzeStyle(content)
  
  console.log(JSON.stringify(profile, null, 2))
}

function printHelp() {
  console.log(`
Style Cloner CLI

Usage: style-cloner <input-file> [options]

Options:
  --help, -h         Show this help message
  --version, -v      Show version number
`)
}

if (require.main === module) {
  main().catch(console.error)
}

export { main as runCLI }