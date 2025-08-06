# ABI to Human Readable Converter

A lightweight Deno TypeScript script that converts Solidity JSON ABIs to human-readable format without any external dependencies.

## Features

- 🚀 **Zero dependencies** - Pure TypeScript implementation
- 🦕 **Deno native** - Built for Deno runtime
- 📁 **Batch processing** - Converts all JSON files in a directory
- 🎯 **Clean output** - Ethers.js-style human-readable format

## Usage

```bash
deno run --allow-read --allow-write convert-abi.ts
```

Or make it executable:

```bash
chmod +x convert-abi.ts
./convert-abi.ts
```

## How it Works

The script:
1. Reads all `.json` files from `data/abis/`
2. Parses and converts each ABI to human-readable format
3. Saves results to `data/human-readables/` with `.readable.json` extension

## Input/Output Example

**Input** (JSON ABI):
```json
{
  "type": "function",
  "name": "transfer",
  "inputs": [
    {"name": "to", "type": "address"},
    {"name": "value", "type": "uint256"}
  ],
  "outputs": [{"type": "bool"}],
  "stateMutability": "nonpayable"
}
```

**Output** (Human Readable):
```json
[
  "function transfer(address to, uint256 value) returns (bool)"
]
```

## Supported ABI Types

- ✅ Functions (view, pure, payable, nonpayable)
- ✅ Events (with indexed parameters)
- ✅ Constructors
- ✅ Fallback functions
- ✅ Receive functions

## Project Structure

```
abi2human-readable/
├── convert-abi.ts           # Main converter script
├── data/
│   ├── abis/               # Input JSON ABI files
│   └── human-readables/    # Output human-readable files
└── README.md
```

## Requirements

- [Deno](https://deno.land/) runtime

## License

MIT
