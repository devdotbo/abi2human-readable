import { test, expect, describe, beforeEach, afterEach } from "bun:test";
import { join } from "node:path";
import { mkdir, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { $ } from "bun";

describe("CLI", () => {
  let testDir: string;
  const cliPath = join(import.meta.dir, "..", "bin", "cli.ts");
  
  beforeEach(async () => {
    testDir = join(tmpdir(), `abi2human-cli-test-${Date.now()}`);
    await mkdir(testDir, { recursive: true });
  });
  
  afterEach(async () => {
    await rm(testDir, { recursive: true, force: true });
  });
  
  describe("help and version", () => {
    test("should show help with --help", async () => {
      const result = await $`bun ${cliPath} --help`.text();
      expect(result).toContain("abi2human");
      expect(result).toContain("USAGE:");
      expect(result).toContain("OPTIONS:");
      expect(result).toContain("FOR AI AGENTS:");
    });
    
    test("should show help with -h", async () => {
      const result = await $`bun ${cliPath} -h`.text();
      expect(result).toContain("abi2human");
    });
    
    test("should show version with --version", async () => {
      const result = await $`bun ${cliPath} --version`.text();
      expect(result).toContain("abi2human v");
    });
    
    test("should show version with -v", async () => {
      const result = await $`bun ${cliPath} -v`.text();
      expect(result).toContain("abi2human v");
    });
  });
  
  describe("stdout output", () => {
    test("should output to stdout with -o flag", async () => {
      const inputPath = join(testDir, "test.json");
      const abi = [
        {
          type: "function",
          name: "transfer",
          inputs: [
            { name: "to", type: "address" },
            { name: "amount", type: "uint256" },
          ],
          outputs: [{ type: "bool" }],
        },
      ];
      
      await writeFile(inputPath, JSON.stringify(abi));
      
      const result = await $`bun ${cliPath} ${inputPath} -o`.text();
      const parsed = JSON.parse(result);
      
      expect(parsed).toEqual([
        "function transfer(address to, uint256 amount) returns (bool)",
      ]);
    });
    
    test("should output compact format with -oc", async () => {
      const inputPath = join(testDir, "test.json");
      const abi = [
        { type: "constructor", inputs: [{ type: "address" }] },
        { type: "function", name: "test", inputs: [] },
      ];
      
      await writeFile(inputPath, JSON.stringify(abi));
      
      const result = await $`bun ${cliPath} ${inputPath} -oc`.text();
      const parsed = JSON.parse(result);
      
      expect(parsed).toHaveLength(2);
      expect(parsed[0]).toBe("constructor(address)");
      expect(parsed[1]).toBe("function test()");
    });
    
    test("should output raw text with -or", async () => {
      const inputPath = join(testDir, "test.json");
      const abi = [
        { type: "receive", stateMutability: "payable" },
        { type: "fallback", stateMutability: "payable" },
      ];
      
      await writeFile(inputPath, JSON.stringify(abi));
      
      const result = await $`bun ${cliPath} ${inputPath} -or`.text();
      
      expect(result).toBe("receive() external payable\nfallback() external payable\n");
    });
    
    test("should default to stdout when no output specified", async () => {
      const inputPath = join(testDir, "test.json");
      const abi = [{ type: "function", name: "hello", inputs: [] }];
      
      await writeFile(inputPath, JSON.stringify(abi));
      
      const result = await $`bun ${cliPath} ${inputPath} -q`.text();
      const parsed = JSON.parse(result);
      
      expect(parsed).toEqual(["function hello()"]);
    });
  });
  
  describe("file conversion", () => {
    test("should convert file to specified output", async () => {
      const inputPath = join(testDir, "input.json");
      const outputPath = join(testDir, "output.json");
      
      const abi = [
        {
          type: "event",
          name: "Transfer",
          inputs: [
            { name: "from", type: "address", indexed: true },
            { name: "to", type: "address", indexed: true },
            { name: "value", type: "uint256" },
          ],
        },
      ];
      
      await writeFile(inputPath, JSON.stringify(abi));
      
      await $`bun ${cliPath} ${inputPath} ${outputPath}`.quiet();
      
      const output = await Bun.file(outputPath).json();
      expect(output).toEqual([
        "event Transfer(address indexed from, address indexed to, uint256 value)",
      ]);
    });
    
    test("should auto-generate output filename when saving", async () => {
      const inputPath = join(testDir, "contract.json");
      
      const abi = [{ type: "constructor", inputs: [] }];
      await writeFile(inputPath, JSON.stringify(abi));
      
      // Specify a non-existent second argument to trigger file saving
      await $`bun ${cliPath} ${inputPath} ${testDir}/dummy`.quiet();
      
      const outputPath = join(testDir, "dummy");
      const output = await Bun.file(outputPath).json();
      expect(output).toEqual(["constructor()"]);
    });
  });
  
  describe("error handling", () => {
    test("should error on non-existent file", async () => {
      try {
        await $`bun ${cliPath} /nonexistent/file.json`.quiet();
        expect(true).toBe(false); // Should not reach here
      } catch (error: any) {
        expect(error.exitCode).not.toBe(0);
        expect(error.stderr.toString()).toContain("does not exist");
      }
    });
    
    test("should error on invalid JSON", async () => {
      const inputPath = join(testDir, "invalid.json");
      await writeFile(inputPath, "{ invalid json }");
      
      try {
        await $`bun ${cliPath} ${inputPath} -o`.quiet();
        expect(true).toBe(false); // Should not reach here
      } catch (error: any) {
        expect(error.exitCode).not.toBe(0);
        expect(error.stderr.toString()).toContain("Error");
      }
    });
    
    test("should error on empty ABI", async () => {
      const inputPath = join(testDir, "empty.json");
      await writeFile(inputPath, "[]");
      
      try {
        await $`bun ${cliPath} ${inputPath} -o`.quiet();
        expect(true).toBe(false); // Should not reach here
      } catch (error: any) {
        expect(error.exitCode).not.toBe(0);
        expect(error.stderr.toString()).toContain("No valid ABI found");
      }
    });
  });
  
  describe("directory conversion", () => {
    test("should convert all JSON files in directory", async () => {
      const inputDir = join(testDir, "abis");
      const outputDir = join(testDir, "readable");
      
      await mkdir(inputDir, { recursive: true });
      
      const abi1 = [{ type: "function", name: "func1", inputs: [] }];
      const abi2 = [{ type: "function", name: "func2", inputs: [] }];
      
      await writeFile(join(inputDir, "contract1.json"), JSON.stringify(abi1));
      await writeFile(join(inputDir, "contract2.json"), JSON.stringify(abi2));
      
      await $`bun ${cliPath} ${inputDir} -d ${outputDir}`.quiet();
      
      const output1 = await Bun.file(join(outputDir, "contract1.readable.json")).json();
      const output2 = await Bun.file(join(outputDir, "contract2.readable.json")).json();
      
      expect(output1).toEqual(["function func1()"]);
      expect(output2).toEqual(["function func2()"]);
    });
  });
});