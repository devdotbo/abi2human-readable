#!/usr/bin/env -S deno run --allow-read --allow-write

interface AbiItem {
  type: string;
  name?: string;
  inputs?: Array<{ name: string; type: string; indexed?: boolean }>;
  outputs?: Array<{ name: string; type: string }>;
  stateMutability?: string;
  anonymous?: boolean;
}

function formatAbiItem(item: AbiItem): string {
  const visibility = item.stateMutability || "nonpayable";
  const typeStr = item.type || "function";
  
  if (typeStr === "constructor") {
    const params = (item.inputs || [])
      .map(p => `${p.type}${p.name ? ` ${p.name}` : ""}`)
      .join(", ");
    return `constructor(${params})`;
  }
  
  if (typeStr === "event") {
    const params = (item.inputs || [])
      .map(p => `${p.type}${p.indexed ? " indexed" : ""}${p.name ? ` ${p.name}` : ""}`)
      .join(", ");
    return `event ${item.name}(${params})`;
  }
  
  if (typeStr === "function") {
    const params = (item.inputs || [])
      .map(p => `${p.type}${p.name ? ` ${p.name}` : ""}`)
      .join(", ");
    const returns = item.outputs && item.outputs.length > 0
      ? ` returns (${item.outputs.map(o => `${o.type}${o.name ? ` ${o.name}` : ""}`).join(", ")})`
      : "";
    const vis = visibility !== "nonpayable" ? ` ${visibility}` : "";
    return `function ${item.name}(${params})${vis}${returns}`;
  }
  
  if (typeStr === "fallback") {
    return `fallback() external${visibility === "payable" ? " payable" : ""}`;
  }
  
  if (typeStr === "receive") {
    return "receive() external payable";
  }
  
  return JSON.stringify(item);
}

async function convertAbiToHumanReadable(inputPath: string, outputPath: string) {
  try {
    const jsonContent = await Deno.readTextFile(inputPath);
    const abi = JSON.parse(jsonContent);
    
    const abiArray = Array.isArray(abi) ? abi : abi.abi || [];
    
    if (!Array.isArray(abiArray) || abiArray.length === 0) {
      console.warn(`⚠️  No valid ABI found in ${inputPath}`);
      return;
    }
    
    const humanReadable = abiArray
      .map(item => formatAbiItem(item))
      .filter(Boolean);
    
    const output = humanReadable.join(",\n");
    
    await Deno.writeTextFile(outputPath, `[\n${humanReadable.map(line => `  "${line}"`).join(",\n")}\n]`);
    
    console.log(`✓ Converted ${inputPath} → ${outputPath}`);
    console.log(`  ${abiArray.length} items processed`);
  } catch (error) {
    console.error(`✗ Error processing ${inputPath}:`, error.message);
  }
}

async function main() {
  const inputDir = "./data/abis";
  const outputDir = "./data/human-readables";
  
  try {
    await Deno.mkdir(outputDir, { recursive: true });
  } catch {
  }
  
  const files = [];
  for await (const entry of Deno.readDir(inputDir)) {
    if (entry.isFile && entry.name.endsWith(".json")) {
      files.push(entry.name);
    }
  }
  
  console.log(`🔄 Converting ${files.length} ABI files...\n`);
  
  for (const file of files) {
    const inputPath = `${inputDir}/${file}`;
    const outputName = file.replace(".json", ".readable.json");
    const outputPath = `${outputDir}/${outputName}`;
    
    await convertAbiToHumanReadable(inputPath, outputPath);
  }
  
  console.log("\n✅ Conversion complete!");
}

if (import.meta.main) {
  main().catch(console.error);
}