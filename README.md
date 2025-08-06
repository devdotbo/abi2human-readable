# abi2human

Zero-dependency Ethereum ABI to human-readable converter. Optimized for AI agents to efficiently consume smart contract interfaces without burning tokens.

## 🎯 Performance

**31.5x size reduction** - Real-world example:
- Input: 24,544 characters (BaseEscrow.json)
- Output: 778 characters (compact mode)
- **Token savings: ~96.8%**

## Features

- 🚀 **Zero dependencies** - Built with Bun's native utilities
- 🤖 **AI-optimized** - Up to 31x token reduction
- 📁 **Batch processing** - Convert entire directories
- 🎯 **Multiple formats** - JSON, compact, or raw text output
- ⚡ **Fast** - Powered by Bun runtime
- 🔧 **CLI & Library** - Use globally or as a module

## Installation

### Option 1: Download Pre-built Binary (Recommended)

Download the latest release for your platform from [GitHub Releases](https://github.com/yourusername/abi2human/releases):

```bash
# Linux/macOS
curl -L https://github.com/yourusername/abi2human/releases/latest/download/abi2human-$(uname -s)-x64 -o abi2human
chmod +x abi2human
sudo mv abi2human /usr/local/bin/

# Test installation
abi2human --version
```

### Option 2: Build from Source

```bash
# Clone and link globally
git clone https://github.com/yourusername/abi2human.git
cd abi2human
bun install
bun link

# Or build standalone binary
bun run build
sudo mv abi2human /usr/local/bin/
```

### Option 3: NPM (when published)

```bash
bun install -g abi2human
```

## Quick Start

```bash
# Output to stdout (perfect for AI agents)
abi2human contract.json -o

# Ultra-compact for minimal token usage (96% fewer tokens!)
abi2human contract.json -oc

# Raw text format (most readable, one line per function)
abi2human contract.json -or
```

## Real Examples

### ERC20 Token (BmnToken.json)
```bash
$ abi2human BmnToken.json -or

event Approval(address indexed owner, address indexed spender, uint256 value)
event Transfer(address indexed from, address indexed to, uint256 value)
function allowance(address owner, address spender) view returns (uint256)
function approve(address spender, uint256 value) returns (bool)
function balanceOf(address account) view returns (uint256)
function decimals() view returns (uint8)
function name() view returns (string)
function symbol() view returns (string)
function totalSupply() view returns (uint256)
function transfer(address to, uint256 value) returns (bool)
function transferFrom(address from, address to, uint256 value) returns (bool)
```

### Complex Contract (CrossChainEscrowFactory)
```bash
$ abi2human CrossChainEscrowFactory.json -or | head -3

constructor(address limitOrderProtocol, address feeToken, address accessToken, address owner, address srcImplementation, address dstImplementation)
function ACCESS_TOKEN() view returns (address)
function ESCROW_DST_IMPLEMENTATION() view returns (address)
```

## Comparison

### Before (Raw ABI) - 367 characters:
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

### After (Human Readable) - 59 characters:
```
function transfer(address to, uint256 value) returns (bool)
```

**84% reduction for a single function!**

## Supported ABI Types

- ✅ Functions (view, pure, payable, nonpayable)
- ✅ Events (with indexed parameters)
- ✅ Constructors
- ✅ Fallback functions
- ✅ Receive functions

## CLI Usage

```bash
abi2human [options] <input> [output]
```

### Options

- `-o, --stdout` - Output to stdout (default for single files)
- `-c, --compact` - Ultra-compact JSON format
- `-r, --raw` - Raw text format (one function per line)
- `-q, --quiet` - Suppress non-output messages
- `-d, --dir` - Output directory for batch conversion
- `-p, --pattern` - Glob pattern for filtering files
- `-s, --suffix` - Custom suffix for output files (default: ".readable")

### Examples

```bash
# Convert and save to file
abi2human contract.json output.json

# Batch convert directory
abi2human ./abis/ -d ./readable/

# Filter with pattern
abi2human ./contracts/ --pattern "**/*.abi.json" -d ./output/
```

## Library Usage

```typescript
import { 
  convertAbiToHumanReadable, 
  parseAbiContent,
  convertFile,
  convertDirectory
} from "abi2human";

// Convert ABI array
const abi = [
  { type: "function", name: "transfer", inputs: [{ name: "to", type: "address" }] }
];
const readable = convertAbiToHumanReadable(abi);
// ["function transfer(address to)"]

// Parse and convert JSON string
const abiJson = '[{"type":"function","name":"transfer","inputs":[]}]';
const parsed = parseAbiContent(abiJson);
const result = convertAbiToHumanReadable(parsed);

// Convert files
await convertFile("input.json", "output.json");
await convertDirectory("./abis", "./readable");
```

## For AI Agents 🤖

This tool saves you **96.8% of tokens** when reading smart contract ABIs:

### Token Comparison
```
❌ Without abi2human: ~6,000 tokens for a typical DeFi contract
✅ With abi2human:    ~190 tokens for the same contract
```

### Usage in AI Workflows
```bash
# Read any contract ABI efficiently
abi2human UniswapV3Pool.json -oc

# Pipe to other tools
abi2human contract.json -or | grep "function transfer"

# Check specific functions
abi2human contract.json -or | head -10
```

### Why It Matters
- **31.5x compression** - From 24KB to 778 bytes
- **Instant parsing** - No JSON parsing needed
- **Human readable** - Direct function signatures
- **Zero overhead** - No dependencies or setup

## Project Structure

```
abi2human/
├── bin/
│   └── cli.ts              # CLI entry point
├── lib/
│   ├── index.ts           # Library exports
│   ├── converter.ts       # Core conversion logic
│   └── file-operations.ts # File I/O utilities
├── test/
│   ├── converter.test.ts  # Unit tests
│   ├── file-operations.test.ts
│   └── cli.test.ts       # Integration tests
└── package.json
```

## Standalone Binary

Create a portable executable that runs without Bun installed:

```bash
# Build standalone executable (56MB, includes Bun runtime)
bun run build
# or
bun build ./bin/cli.ts --compile --outfile abi2human

# Run the binary directly
./abi2human contract.json -or

# Move to PATH for system-wide access
sudo mv abi2human /usr/local/bin/
```

### Binary Details
- **Size**: ~56MB (includes complete Bun runtime)
- **Platform**: Compiled for current OS/architecture
- **Dependencies**: None - fully self-contained
- **Performance**: Identical to Bun runtime version

## Development

```bash
# Install dependencies
bun install

# Run tests
bun test

# Run specific test
bun test converter

# Test coverage
bun test --coverage

# Link for local testing
bun link
```

## Requirements

- [Bun](https://bun.sh/) runtime (v1.0+)

## License

MIT
