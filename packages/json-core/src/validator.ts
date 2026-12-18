import type {
  JsonDocumentStats,
  JsonErrorDetail,
  JsonValue,
  JsonValueType,
  ValidationResult,
} from './types.js';

export function getJsonValueType(value: JsonValue): JsonValueType {
  if (value === null) return 'null';
  if (Array.isArray(value)) return 'array';
  const t = typeof value;
  if (t === 'string' || t === 'number' || t === 'boolean') return t;
  return 'object';
}

export function getUtf8ByteLength(input: string): number {
  if (typeof TextEncoder !== 'undefined') {
    return new TextEncoder().encode(input).length;
  }
  return input.length;
}

export function countLines(input: string): number {
  if (input.length === 0) return 0;
  let lines = 1;
  for (let i = 0; i < input.length; i += 1) {
    if (input.charCodeAt(i) === 10) lines += 1;
  }
  return lines;
}

export function offsetToLineColumn(
  input: string,
  offset: number,
): { line: number; column: number } {
  const clamped = Math.max(0, Math.min(offset, input.length));
  let line = 1;
  let column = 1;
  for (let i = 0; i < clamped; i += 1) {
    if (input.charCodeAt(i) === 10) {
      line += 1;
      column = 1;
    } else {
      column += 1;
    }
  }
  return { line, column };
}

/**
 * Fallback scanner to locate the first syntax error offset in JSON text when
 * the JS engine (e.g. WebKit / JavaScriptCore on macOS) does not include line/col.
 */
function findApproxErrorOffset(input: string): number | null {
  let i = 0;
  const len = input.length;

  const skipWs = () => {
    while (i < len) {
      const c = input.charCodeAt(i);
      if (c === 32 || c === 9 || c === 10 || c === 13) i += 1;
      else break;
    }
  };

  const parseString = (): boolean => {
    if (input[i] !== '"') return false;
    i += 1;
    while (i < len) {
      const ch = input[i];
      const code = input.charCodeAt(i);
      if (code < 0x20) return false;
      if (ch === '\\') {
        i += 1;
        if (i >= len) return false;
        const esc = input[i];
        if (esc === 'u') {
          if (i + 4 >= len) return false;
          for (let k = 1; k <= 4; k += 1) {
            if (!/[0-9a-fA-F]/.test(input[i + k])) return false;
          }
          i += 5;
        } else if ('"\\/bfnrt'.includes(esc)) {
          i += 1;
        } else {
          return false;
        }
      } else if (ch === '"') {
        i += 1;
        return true;
      } else {
        i += 1;
      }
    }
    return false;
  };

  const parseNumber = (): boolean => {
    const start = i;
    if (input[i] === '-') i += 1;
    if (i >= len) return false;
    if (input[i] === '0') {
      i += 1;
    } else if (input[i] >= '1' && input[i] <= '9') {
      while (i < len && input[i] >= '0' && input[i] <= '9') i += 1;
    } else {
      return false;
    }
    if (i < len && input[i] === '.') {
      i += 1;
      if (i >= len || input[i] < '0' || input[i] > '9') return false;
      while (i < len && input[i] >= '0' && input[i] <= '9') i += 1;
    }
    if (i < len && (input[i] === 'e' || input[i] === 'E')) {
      i += 1;
      if (i < len && (input[i] === '+' || input[i] === '-')) i += 1;
      if (i >= len || input[i] < '0' || input[i] > '9') return false;
      while (i < len && input[i] >= '0' && input[i] <= '9') i += 1;
    }
    return i > start;
  };

  const parseValue = (depth: number): boolean => {
    if (depth > 512) return false;
    skipWs();
    if (i >= len) return false;
    const ch = input[i];
    if (ch === '{') {
      i += 1;
      skipWs();
      if (input[i] === '}') {
        i += 1;
        return true;
      }
      while (i < len) {
        skipWs();
        if (!parseString()) return false;
        skipWs();
        if (input[i] !== ':') return false;
        i += 1;
        if (!parseValue(depth + 1)) return false;
        skipWs();
        if (input[i] === ',') {
          i += 1;
          continue;
        }
        if (input[i] === '}') {
          i += 1;
          return true;
        }
        return false;
      }
      return false;
    }
    if (ch === '[') {
      i += 1;
      skipWs();
      if (input[i] === ']') {
        i += 1;
        return true;
      }
      while (i < len) {
        if (!parseValue(depth + 1)) return false;
        skipWs();
        if (input[i] === ',') {
          i += 1;
          continue;
        }
        if (input[i] === ']') {
          i += 1;
          return true;
        }
        return false;
      }
      return false;
    }
    if (ch === '"') return parseString();
    if (ch === '-' || (ch >= '0' && ch <= '9')) return parseNumber();
    if (input.startsWith('true', i)) {
      i += 4;
      return true;
    }
    if (input.startsWith('false', i)) {
      i += 5;
      return true;
    }
    if (input.startsWith('null', i)) {
      i += 4;
      return true;
    }
    return false;
  };

  if (!parseValue(0)) return i;
  skipWs();
  if (i < len) return i;
  return null;
}

export function extractJsonError(input: string, err: unknown): JsonErrorDetail {
  const rawMessage =
    err instanceof Error ? err.message : 'Invalid JSON syntax';

  // Node 20+ / V8 format: "... at position 12 (line 2 column 5)"
  const lineColMatch = rawMessage.match(/line\s+(\d+)\s+column\s+(\d+)/i);
  const posMatch = rawMessage.match(/position\s+(\d+)/i);

  let line: number | null = lineColMatch ? Number(lineColMatch[1]) : null;
  let column: number | null = lineColMatch ? Number(lineColMatch[2]) : null;
  let offset: number | null = posMatch ? Number(posMatch[1]) : null;

  if (offset !== null && (line === null || column === null)) {
    const loc = offsetToLineColumn(input, offset);
    line = loc.line;
    column = loc.column;
  }

  if (line === null || column === null) {
    const scannedOffset = findApproxErrorOffset(input);
    if (scannedOffset !== null) {
      offset = scannedOffset;
      const loc = offsetToLineColumn(input, scannedOffset);
      line = loc.line;
      column = loc.column;
    }
  }

  const friendlyMessage = rawMessage
    .replace(/^JSON\.parse:\s*/i, '')
    .replace(/\s*\(line \d+ column \d+\)\s*$/i, '')
    .trim();

  return {
    message: friendlyMessage || 'Invalid JSON syntax',
    line,
    column,
    offset,
  };
}

function measureStats(
  input: string,
  value: JsonValue,
): JsonDocumentStats {
  let nodeCount = 0;
  let maxDepth = 0;

  // Iterative stack avoids call stack overflow on deeply nested JSON
  const stack: Array<{ val: JsonValue; depth: number }> = [{ val: value, depth: 0 }];
  while (stack.length > 0) {
    const current = stack.pop()!;
    nodeCount += 1;
    if (current.depth > maxDepth) maxDepth = current.depth;

    const val = current.val;
    if (val !== null && typeof val === 'object') {
      if (Array.isArray(val)) {
        for (let i = val.length - 1; i >= 0; i -= 1) {
          stack.push({ val: val[i], depth: current.depth + 1 });
        }
      } else {
        const keys = Object.keys(val);
        for (let i = keys.length - 1; i >= 0; i -= 1) {
          stack.push({ val: val[keys[i]], depth: current.depth + 1 });
        }
      }
    }
  }

  return {
    bytes: getUtf8ByteLength(input),
    characters: input.length,
    lines: countLines(input),
    nodeCount,
    maxDepth,
    rootType: getJsonValueType(value),
  };
}

export function validateJson(input: string): ValidationResult {
  const bytes = getUtf8ByteLength(input);
  const characters = input.length;
  const lines = countLines(input);

  if (input.trim().length === 0) {
    return {
      status: 'empty',
      valid: false,
      bytes,
      characters,
      lines,
    };
  }

  try {
    const parsed = JSON.parse(input) as JsonValue;
    return {
      status: 'valid',
      valid: true,
      value: parsed,
      stats: measureStats(input, parsed),
    };
  } catch (err) {
    return {
      status: 'invalid',
      valid: false,
      error: extractJsonError(input, err),
      bytes,
      characters,
      lines,
    };
  }
}
