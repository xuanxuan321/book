#!/usr/bin/env node

import fs from 'fs/promises'
import path from 'path'
import { TemplateParser } from './index'

interface CLIOptions {
  input?: string
  output?: string
  format: 'json' | 'yaml'
  help: boolean
  version: boolean
}

async function main() {
  const args = process.argv.slice(2)
  const options = parseArgs(args)

  if (options.help) {
    printHelp()
    return
  }

  if (options.version) {
    console.log('1.0.0')
    return
  }

  if (!options.input) {
    console.error('Error: --input is required')
    process.exit(1)
  }

  try {
    await processFile(options)
  } catch (error) {
    console.error('Error:', error instanceof Error ? error.message : String(error))
    process.exit(1)
  }
}

function parseArgs(args: string[]): CLIOptions {
  const options: CLIOptions = {
    format: 'json',
    help: false,
    version: false
  }

  for (let i = 0; i < args.length; i++) {
    const arg = args[i]
    
    switch (arg) {
      case '--input':
        options.input = args[++i]
        break
      case '--output':
        options.output = args[++i]
        break
      case '--format':
        const format = args[++i] as 'json' | 'yaml'
        if (!['json', 'yaml'].includes(format)) {
          throw new Error('Format must be json or yaml')
        }
        options.format = format
        break
      case '--help':
      case '-h':
        options.help = true
        break
      case '--version':
      case '-v':
        options.version = true
        break
      default:
        if (arg.startsWith('--')) {
          throw new Error(`Unknown option: ${arg}`)
        }
        // Assume it's the input file if no --input was specified
        if (!options.input) {
          options.input = arg
        }
    }
  }

  return options
}

async function processFile(options: CLIOptions) {
  const inputPath = path.resolve(options.input!)
  const fileContent = await fs.readFile(inputPath, 'utf-8')
  const fileExtension = path.extname(inputPath).toLowerCase()
  
  let fileType: string
  switch (fileExtension) {
    case '.md':
    case '.markdown':
      fileType = 'markdown'
      break
    case '.html':
    case '.htm':
      fileType = 'html'
      break
    default:
      throw new Error(`Unsupported file type: ${fileExtension}`)
  }

  const parser = new TemplateParser()
  const structure = await parser.parse(fileContent, fileType)

  let output: string
  if (options.format === 'json') {
    output = JSON.stringify(structure, null, 2)
  } else {
    // Simple YAML-like output
    output = formatAsYaml(structure)
  }

  if (options.output) {
    await fs.writeFile(options.output, output)
    console.log(`Structure analysis written to ${options.output}`)
  } else {
    console.log(output)
  }
}

function formatAsYaml(obj: any, indent = 0): string {
  const spaces = ' '.repeat(indent)
  let result = ''

  if (Array.isArray(obj)) {
    obj.forEach(item => {
      result += `${spaces}- ${formatAsYaml(item, indent + 2)}\n`
    })
  } else if (typeof obj === 'object' && obj !== null) {
    Object.entries(obj).forEach(([key, value]) => {
      if (typeof value === 'object' && value !== null) {
        result += `${spaces}${key}:\n${formatAsYaml(value, indent + 2)}`
      } else {
        result += `${spaces}${key}: ${value}\n`
      }
    })
  } else {
    return String(obj)
  }

  return result
}

function printHelp() {
  console.log(`
Template Parser CLI

Usage: template-parser [options] <input-file>

Options:
  --input <file>     Input template file (markdown or HTML)
  --output <file>    Output file for structure analysis (optional)
  --format <format>  Output format: json or yaml (default: json)
  --help, -h         Show this help message
  --version, -v      Show version number

Examples:
  template-parser template.md
  template-parser --input template.html --output structure.json
  template-parser --input template.md --format yaml --output structure.yaml

Supported formats:
  - Markdown (.md, .markdown)
  - HTML (.html, .htm)
`)
}

// Only run if this file is executed directly
if (require.main === module) {
  main().catch(console.error)
}

export { main as runCLI }