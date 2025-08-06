import { test, expect, describe, beforeEach, afterEach } from "bun:test";
import {
  convertFile,
  convertMultipleFiles,
  convertDirectory,
  type ConversionOptions,
  type ConversionResult,
} from "../lib/file-operations";
import { mkdir, rm, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { tmpdir } from "node:os";

describe("File Operations", () => {
  let testDir: string;
  
  beforeEach(async () => {
    testDir = join(tmpdir(), `abi2human-test-${Date.now()}`);
    await mkdir(testDir, { recursive: true });
  });
  
  afterEach(async () => {
    await rm(testDir, { recursive: true, force: true });
  });
  
  describe("convertFile", () => {
    test("should convert a single ABI file", async () => {
      const inputPath = join(testDir, "test.json");
      const outputPath = join(testDir, "test.readable.json");
      
      const abi = [
        {
          type: "function",
          name: "transfer",
          inputs: [
            { name: "to", type: "address" },
            { name: "amount", type: "uint256" },
          ],
          outputs: [{ type: "bool" }],
          stateMutability: "nonpayable",
        },
      ];
      
      await writeFile(inputPath, JSON.stringify(abi));
      
      const result = await convertFile(inputPath, outputPath);
      
      expect(result.success).toBe(true);
      expect(result.inputPath).toBe(inputPath);
      expect(result.outputPath).toBe(outputPath);
      expect(result.itemCount).toBe(1);
      
      const output = await Bun.file(outputPath).json();
      expect(output).toEqual([
        "function transfer(address to, uint256 amount) returns (bool)",
      ]);
    });
    
    test("should handle file with abi property", async () => {
      const inputPath = join(testDir, "contract.json");
      const outputPath = join(testDir, "contract.readable.json");
      
      const content = {
        contractName: "TestContract",
        abi: [
          {
            type: "constructor",
            inputs: [{ name: "owner", type: "address" }],
          },
        ],
      };
      
      await writeFile(inputPath, JSON.stringify(content));
      
      const result = await convertFile(inputPath, outputPath);
      
      expect(result.success).toBe(true);
      expect(result.itemCount).toBe(1);
      
      const output = await Bun.file(outputPath).json();
      expect(output).toEqual(["constructor(address owner)"]);
    });
    
    test("should handle invalid JSON gracefully", async () => {
      const inputPath = join(testDir, "invalid.json");
      const outputPath = join(testDir, "invalid.readable.json");
      
      await writeFile(inputPath, "{ invalid json }");
      
      const result = await convertFile(inputPath, outputPath);
      
      expect(result.success).toBe(false);
      expect(result.error).toContain("Failed to parse");
    });
    
    test("should handle non-existent file", async () => {
      const inputPath = join(testDir, "nonexistent.json");
      const outputPath = join(testDir, "nonexistent.readable.json");
      
      const result = await convertFile(inputPath, outputPath);
      
      expect(result.success).toBe(false);
      expect(result.error).toContain("ENOENT");
    });
    
    test("should auto-generate output path if not provided", async () => {
      const inputPath = join(testDir, "auto.json");
      
      const abi = [{ type: "receive", stateMutability: "payable" }];
      await writeFile(inputPath, JSON.stringify(abi));
      
      const result = await convertFile(inputPath);
      
      expect(result.success).toBe(true);
      expect(result.outputPath).toBe(join(testDir, "auto.readable.json"));
      
      const output = await Bun.file(result.outputPath!).json();
      expect(output).toEqual(["receive() external payable"]);
    });
  });
  
  describe("convertMultipleFiles", () => {
    test("should convert multiple files", async () => {
      const files = ["test1.json", "test2.json", "test3.json"];
      const inputPaths: string[] = [];
      
      for (const file of files) {
        const path = join(testDir, file);
        inputPaths.push(path);
        await writeFile(path, JSON.stringify([
          { type: "function", name: file.replace(".json", ""), inputs: [] },
        ]));
      }
      
      const results = await convertMultipleFiles(inputPaths);
      
      expect(results).toHaveLength(3);
      expect(results.every(r => r.success)).toBe(true);
      expect(results[0].outputPath).toBe(join(testDir, "test1.readable.json"));
      expect(results[1].outputPath).toBe(join(testDir, "test2.readable.json"));
      expect(results[2].outputPath).toBe(join(testDir, "test3.readable.json"));
    });
    
    test("should continue on errors", async () => {
      const validPath = join(testDir, "valid.json");
      const invalidPath = join(testDir, "invalid.json");
      
      await writeFile(validPath, JSON.stringify([
        { type: "function", name: "test", inputs: [] },
      ]));
      await writeFile(invalidPath, "{ invalid }");
      
      const results = await convertMultipleFiles([validPath, invalidPath]);
      
      expect(results).toHaveLength(2);
      expect(results[0].success).toBe(true);
      expect(results[1].success).toBe(false);
    });
  });
  
  describe("convertDirectory", () => {
    test("should convert all JSON files in directory", async () => {
      const inputDir = join(testDir, "input");
      const outputDir = join(testDir, "output");
      
      await mkdir(inputDir, { recursive: true });
      
      const files = ["contract1.json", "contract2.json", "notjson.txt"];
      for (const file of files) {
        if (file.endsWith(".json")) {
          await writeFile(join(inputDir, file), JSON.stringify([
            { type: "function", name: file.replace(".json", ""), inputs: [] },
          ]));
        } else {
          await writeFile(join(inputDir, file), "not json");
        }
      }
      
      const results = await convertDirectory(inputDir, outputDir);
      
      expect(results).toHaveLength(2);
      expect(results.every(r => r.success)).toBe(true);
      
      const outputFiles = await Array.fromAsync(
        Bun.file(outputDir).stream()
      ).catch(() => []);
      
      const file1 = await Bun.file(join(outputDir, "contract1.readable.json")).json();
      expect(file1).toEqual(["function contract1()"]);
    });
    
    test("should handle glob patterns", async () => {
      const inputDir = join(testDir, "glob");
      const outputDir = join(testDir, "output");
      
      await mkdir(join(inputDir, "contracts"), { recursive: true });
      await mkdir(join(inputDir, "other"), { recursive: true });
      
      await writeFile(
        join(inputDir, "contracts", "Token.json"),
        JSON.stringify([{ type: "function", name: "transfer", inputs: [] }])
      );
      await writeFile(
        join(inputDir, "other", "Other.json"),
        JSON.stringify([{ type: "function", name: "other", inputs: [] }])
      );
      
      const options: ConversionOptions = {
        pattern: "contracts/*.json",
      };
      
      const results = await convertDirectory(inputDir, outputDir, options);
      
      expect(results).toHaveLength(1);
      expect(results[0].inputPath).toContain("Token.json");
    });
    
    test("should create output directory if not exists", async () => {
      const inputDir = join(testDir, "input");
      const outputDir = join(testDir, "new-output");
      
      await mkdir(inputDir);
      await writeFile(
        join(inputDir, "test.json"),
        JSON.stringify([{ type: "constructor", inputs: [] }])
      );
      
      const results = await convertDirectory(inputDir, outputDir);
      
      expect(results).toHaveLength(1);
      expect(results[0].success).toBe(true);
      
      const stats = await Bun.file(join(outputDir, "test.readable.json")).exists();
      expect(stats).toBe(true);
    });
  });
});