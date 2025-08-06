#!/usr/bin/env bun

import { parseArgs } from "util";
import { convertFile, convertDirectory, convertMultipleFiles } from "../lib/file-operations";
import { join, resolve, extname } from "node:path";
import { existsSync, statSync } from "node:fs";

const VERSION = "1.0.0";

function printHelp() {
  console.log(`
abi2human v${VERSION} - Convert Ethereum ABI to human-readable format
Optimized for AI agents to efficiently consume smart contract interfaces

USAGE:
  abi2human [options] <input> [output]

ARGUMENTS:
  input    Input ABI file (.json)
  output   Output file (optional, defaults to stdout with -o flag)

OPTIONS:
  -o, --stdout     Output to stdout (default for single files)
  -c, --compact    Ultra-compact format (one line per function)
  -r, --raw        Output raw text format instead of JSON
  -h, --help       Show this help message
  -v, --version    Show version
  -q, --quiet      Suppress non-output messages
  -d, --dir        Output directory for batch conversion
  -p, --pattern    Glob pattern for filtering files
  -s, --suffix     Custom suffix for output files (default: ".readable")
  --no-pretty      Disable pretty-printing

EXAMPLES:
  # Quick ABI inspection (perfect for AI agents)
  abi2human contract.json -o
  
  # Ultra-compact for minimal token usage
  abi2human contract.json -oc
  
  # Raw text format (most readable, least tokens)
  abi2human contract.json -or
  
  # Convert and save file
  abi2human contract.json output.json
  
  # Batch convert directory
  abi2human ./abis/ -d ./readable/

FOR AI AGENTS:
  This tool helps you read Ethereum ABIs efficiently without consuming excessive tokens.
  Use -oc for the most token-efficient output.
`);
}

async function main() {
  try {
    const { values, positionals } = parseArgs({
      args: Bun.argv.slice(2),
      options: {
        help: { type: "boolean", short: "h" },
        version: { type: "boolean", short: "v" },
        watch: { type: "boolean", short: "w" },
        pattern: { type: "string", short: "p" },
        suffix: { type: "string", short: "s" },
        pretty: { type: "boolean", default: true },
        quiet: { type: "boolean", short: "q" },
        dir: { type: "string", short: "d" },
        stdout: { type: "boolean", short: "o" },
        compact: { type: "boolean", short: "c" },
        raw: { type: "boolean", short: "r" },
      },
      strict: false,
      allowPositionals: true,
    });

    if (values.help) {
      printHelp();
      process.exit(0);
    }

    if (values.version) {
      console.log(`abi2human v${VERSION}`);
      process.exit(0);
    }

    if (positionals.length === 0) {
      console.error("Error: No input file or directory specified");
      printHelp();
      process.exit(1);
    }

    const input = resolve(positionals[0]);
    const output = values.dir || positionals[1];
    
    if (!existsSync(input)) {
      console.error(`Error: Input path "${input}" does not exist`);
      process.exit(1);
    }

    const options = {
      pattern: values.pattern,
      suffix: values.suffix || ".readable",
      pretty: values.pretty !== false,
    };

    const log = (message: string) => {
      if (!values.quiet) {
        console.log(message);
      }
    };

    const stats = statSync(input);
    
    if (stats.isDirectory()) {
      const outputDir = output ? resolve(output) : join(input, "readable");
      
      log(`🔄 Converting ABI files from ${input} to ${outputDir}`);
      
      const results = await convertDirectory(input, outputDir, options);
      
      const successful = results.filter(r => r.success);
      const failed = results.filter(r => !r.success);
      
      if (successful.length > 0) {
        log(`✅ Successfully converted ${successful.length} files`);
      }
      
      if (failed.length > 0) {
        console.error(`❌ Failed to convert ${failed.length} files:`);
        failed.forEach(r => {
          console.error(`  - ${r.inputPath}: ${r.error}`);
        });
        process.exit(1);
      }
    } else {
      if (values.stdout || (!output && !values.watch)) {
        const { parseAbiContent, convertAbiToHumanReadable, formatAsJsonArray } = await import("../lib/converter");
        const content = await Bun.file(input).text();
        const abiArray = parseAbiContent(content);
        
        if (abiArray.length === 0) {
          console.error("Error: No valid ABI found in file");
          process.exit(1);
        }
        
        const humanReadable = convertAbiToHumanReadable(abiArray);
        
        let output: string;
        if (values.raw) {
          output = humanReadable.join("\n");
        } else if (values.compact) {
          output = JSON.stringify(humanReadable);
        } else {
          output = options.pretty && !values.compact ? formatAsJsonArray(humanReadable) : JSON.stringify(humanReadable);
        }
        
        process.stdout.write(output);
        if (!values.compact || values.raw) {
          process.stdout.write("\n");
        }
      } else {
        const outputPath = output ? resolve(output) : undefined;
        
        if (values.watch) {
          log(`👀 Watching ${input} for changes...`);
          
          const convert = async () => {
            const result = await convertFile(input, outputPath, options);
            
            if (result.success) {
              log(`✅ Converted ${result.inputPath} → ${result.outputPath} (${result.itemCount} items)`);
            } else {
              console.error(`❌ Error: ${result.error}`);
            }
          };
          
          await convert();
          
          const watcher = Bun.file(input).writer();
          
          setInterval(async () => {
            const currentStats = statSync(input);
            if (currentStats.mtimeMs !== stats.mtimeMs) {
              stats.mtimeMs = currentStats.mtimeMs;
              await convert();
            }
          }, 1000);
          
        } else {
          const result = await convertFile(input, outputPath, options);
          
          if (result.success) {
            log(`✅ Converted ${result.inputPath} → ${result.outputPath} (${result.itemCount} items)`);
          } else {
            console.error(`❌ Error: ${result.error}`);
            process.exit(1);
          }
        }
      }
    }
  } catch (error) {
    console.error("Fatal error:", error);
    process.exit(1);
  }
}

if (import.meta.main) {
  main();
}