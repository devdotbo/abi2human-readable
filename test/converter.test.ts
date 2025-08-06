import { test, expect, describe } from "bun:test";
import {
  formatAbiItem,
  convertAbiToHumanReadable,
  parseAbiContent,
  type AbiItem,
} from "../lib/converter";

describe("formatAbiItem", () => {
  test("should format constructor correctly", () => {
    const item: AbiItem = {
      type: "constructor",
      inputs: [
        { name: "owner", type: "address" },
        { name: "amount", type: "uint256" },
      ],
    };
    
    expect(formatAbiItem(item)).toBe("constructor(address owner, uint256 amount)");
  });

  test("should format constructor without names", () => {
    const item: AbiItem = {
      type: "constructor",
      inputs: [
        { type: "address" },
        { type: "uint256" },
      ],
    };
    
    expect(formatAbiItem(item)).toBe("constructor(address, uint256)");
  });

  test("should format event correctly", () => {
    const item: AbiItem = {
      type: "event",
      name: "Transfer",
      inputs: [
        { name: "from", type: "address", indexed: true },
        { name: "to", type: "address", indexed: true },
        { name: "value", type: "uint256", indexed: false },
      ],
    };
    
    expect(formatAbiItem(item)).toBe("event Transfer(address indexed from, address indexed to, uint256 value)");
  });

  test("should format function with view state mutability", () => {
    const item: AbiItem = {
      type: "function",
      name: "balanceOf",
      inputs: [{ name: "account", type: "address" }],
      outputs: [{ type: "uint256" }],
      stateMutability: "view",
    };
    
    expect(formatAbiItem(item)).toBe("function balanceOf(address account) view returns (uint256)");
  });

  test("should format function with payable state mutability", () => {
    const item: AbiItem = {
      type: "function",
      name: "deposit",
      inputs: [],
      outputs: [],
      stateMutability: "payable",
    };
    
    expect(formatAbiItem(item)).toBe("function deposit() payable");
  });

  test("should format function with multiple returns", () => {
    const item: AbiItem = {
      type: "function",
      name: "getInfo",
      inputs: [],
      outputs: [
        { name: "owner", type: "address" },
        { name: "balance", type: "uint256" },
      ],
      stateMutability: "view",
    };
    
    expect(formatAbiItem(item)).toBe("function getInfo() view returns (address owner, uint256 balance)");
  });

  test("should format fallback function", () => {
    const item: AbiItem = {
      type: "fallback",
      stateMutability: "payable",
    };
    
    expect(formatAbiItem(item)).toBe("fallback() external payable");
  });

  test("should format receive function", () => {
    const item: AbiItem = {
      type: "receive",
      stateMutability: "payable",
    };
    
    expect(formatAbiItem(item)).toBe("receive() external payable");
  });

  test("should format nonpayable function without showing nonpayable", () => {
    const item: AbiItem = {
      type: "function",
      name: "transfer",
      inputs: [
        { name: "to", type: "address" },
        { name: "amount", type: "uint256" },
      ],
      outputs: [{ type: "bool" }],
      stateMutability: "nonpayable",
    };
    
    expect(formatAbiItem(item)).toBe("function transfer(address to, uint256 amount) returns (bool)");
  });

  test("should return JSON string for unknown types", () => {
    const item = {
      type: "unknown",
      data: "test",
    } as any;
    
    expect(formatAbiItem(item)).toBe(JSON.stringify(item));
  });
});

describe("parseAbiContent", () => {
  test("should parse array ABI", () => {
    const content = JSON.stringify([
      { type: "constructor", inputs: [] },
      { type: "function", name: "test", inputs: [] },
    ]);
    
    const result = parseAbiContent(content);
    expect(result).toHaveLength(2);
    expect(result[0].type).toBe("constructor");
    expect(result[1].type).toBe("function");
  });

  test("should parse object with abi property", () => {
    const content = JSON.stringify({
      abi: [
        { type: "constructor", inputs: [] },
        { type: "function", name: "test", inputs: [] },
      ],
      contractName: "Test",
    });
    
    const result = parseAbiContent(content);
    expect(result).toHaveLength(2);
    expect(result[0].type).toBe("constructor");
  });

  test("should return empty array for invalid JSON", () => {
    const result = parseAbiContent("invalid json");
    expect(result).toEqual([]);
  });

  test("should return empty array for non-array/non-object", () => {
    const result = parseAbiContent('"string"');
    expect(result).toEqual([]);
  });
});

describe("convertAbiToHumanReadable", () => {
  test("should convert ABI array to human-readable format", () => {
    const abi = [
      {
        type: "constructor",
        inputs: [{ name: "owner", type: "address" }],
      },
      {
        type: "function",
        name: "balanceOf",
        inputs: [{ name: "account", type: "address" }],
        outputs: [{ type: "uint256" }],
        stateMutability: "view",
      },
    ];
    
    const result = convertAbiToHumanReadable(abi);
    expect(result).toEqual([
      "constructor(address owner)",
      "function balanceOf(address account) view returns (uint256)",
    ]);
  });

  test("should filter out invalid items", () => {
    const abi = [
      {
        type: "function",
        name: "test",
        inputs: [],
      },
      null,
      undefined,
      {},
    ] as any;
    
    const result = convertAbiToHumanReadable(abi);
    expect(result).toHaveLength(1);
    expect(result[0]).toBe("function test()");
  });
});