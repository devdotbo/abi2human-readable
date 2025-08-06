import { parseAbiContent, convertAbiToHumanReadable, formatAsJsonArray } from "./converter";
import { join, dirname, basename, extname } from "node:path";
import { mkdir, readdir, stat } from "node:fs/promises";
import { Glob } from "bun";

export interface ConversionOptions {
  pattern?: string;
  suffix?: string;
  pretty?: boolean;
}

export interface ConversionResult {
  success: boolean;
  inputPath: string;
  outputPath?: string;
  itemCount?: number;
  error?: string;
}

export async function convertFile(
  inputPath: string,
  outputPath?: string,
  options?: ConversionOptions
): Promise<ConversionResult> {
  try {
    if (!outputPath) {
      const dir = dirname(inputPath);
      const name = basename(inputPath, extname(inputPath));
      const suffix = options?.suffix || ".readable";
      outputPath = join(dir, `${name}${suffix}.json`);
    }
    
    const content = await Bun.file(inputPath).text();
    
    try {
      JSON.parse(content);
    } catch (e) {
      throw new Error("Failed to parse JSON");
    }
    
    const abiArray = parseAbiContent(content);
    
    if (abiArray.length === 0) {
      throw new Error("No valid ABI found in file");
    }
    
    const humanReadable = convertAbiToHumanReadable(abiArray);
    const output = options?.pretty !== false 
      ? formatAsJsonArray(humanReadable)
      : JSON.stringify(humanReadable);
    
    await Bun.write(outputPath, output);
    
    return {
      success: true,
      inputPath,
      outputPath,
      itemCount: abiArray.length,
    };
  } catch (error) {
    return {
      success: false,
      inputPath,
      error: error instanceof Error ? error.message : String(error),
    };
  }
}

export async function convertMultipleFiles(
  inputPaths: string[],
  options?: ConversionOptions
): Promise<ConversionResult[]> {
  const results: ConversionResult[] = [];
  
  for (const inputPath of inputPaths) {
    const result = await convertFile(inputPath, undefined, options);
    results.push(result);
  }
  
  return results;
}

export async function convertDirectory(
  inputDir: string,
  outputDir: string,
  options?: ConversionOptions
): Promise<ConversionResult[]> {
  try {
    await mkdir(outputDir, { recursive: true });
    
    let files: string[] = [];
    
    if (options?.pattern) {
      const pattern = join(inputDir, options.pattern);
      const globber = new Glob(options.pattern);
      
      for await (const file of globber.scan(inputDir)) {
        files.push(join(inputDir, file));
      }
    } else {
      const entries = await readdir(inputDir, { recursive: false });
      files = entries
        .filter(entry => entry.endsWith(".json"))
        .map(entry => join(inputDir, entry));
    }
    
    const results: ConversionResult[] = [];
    
    for (const inputPath of files) {
      const name = basename(inputPath, extname(inputPath));
      const suffix = options?.suffix || ".readable";
      const outputPath = join(outputDir, `${name}${suffix}.json`);
      
      const result = await convertFile(inputPath, outputPath, options);
      results.push(result);
    }
    
    return results;
  } catch (error) {
    return [{
      success: false,
      inputPath: inputDir,
      error: error instanceof Error ? error.message : String(error),
    }];
  }
}

export async function readAbiFile(path: string): Promise<any> {
  const content = await Bun.file(path).text();
  return parseAbiContent(content);
}