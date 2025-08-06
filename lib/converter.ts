export interface AbiInput {
  name?: string;
  type: string;
  indexed?: boolean;
  internalType?: string;
  components?: AbiInput[];
}

export interface AbiOutput {
  name?: string;
  type: string;
  internalType?: string;
  components?: AbiOutput[];
}

export interface AbiItem {
  type: string;
  name?: string;
  inputs?: AbiInput[];
  outputs?: AbiOutput[];
  stateMutability?: string;
  anonymous?: boolean;
  payable?: boolean;
  constant?: boolean;
}

export function formatAbiItem(item: AbiItem): string {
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

export function parseAbiContent(content: string): AbiItem[] {
  try {
    const parsed = JSON.parse(content);
    
    if (Array.isArray(parsed)) {
      return parsed;
    }
    
    if (parsed && typeof parsed === "object" && Array.isArray(parsed.abi)) {
      return parsed.abi;
    }
    
    return [];
  } catch (error) {
    return [];
  }
}

export function convertAbiToHumanReadable(abi: AbiItem[]): string[] {
  if (!Array.isArray(abi)) {
    return [];
  }
  
  return abi
    .filter(item => item && typeof item === "object" && item.type && item.type !== "unknown")
    .map(item => formatAbiItem(item))
    .filter(formatted => formatted && !formatted.startsWith("{}"));
}

export function formatAsJsonArray(humanReadable: string[]): string {
  return JSON.stringify(humanReadable, null, 2);
}