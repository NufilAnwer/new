import type { IndentOption, JsonValue, TransformResult } from './types.js';
import { validateJson } from './validator.js';

export function formatJson(
  input: string,
  indent: IndentOption = 2,
): TransformResult {
  const result = validateJson(input);
  if (result.status === 'empty') {
    return {
      ok: false,
      error: {
        message: 'Document is empty. Enter JSON to format.',
        line: 1,
        column: 1,
        offset: 0,
      },
    };
  }
  if (result.status === 'invalid') {
    return { ok: false, error: result.error };
  }
  return {
    ok: true,
    output: JSON.stringify(result.value, null, indent),
  };
}

export function minifyJson(input: string): TransformResult {
  const result = validateJson(input);
  if (result.status === 'empty') {
    return {
      ok: false,
      error: {
        message: 'Document is empty. Enter JSON to minify.',
        line: 1,
        column: 1,
        offset: 0,
      },
    };
  }
  if (result.status === 'invalid') {
    return { ok: false, error: result.error };
  }
  return {
    ok: true,
    output: JSON.stringify(result.value),
  };
}

function sortKeysDeep(value: JsonValue): JsonValue {
  if (Array.isArray(value)) {
    return value.map(sortKeysDeep);
  }
  if (value !== null && typeof value === 'object') {
    const sorted: Record<string, JsonValue> = {};
    const keys = Object.keys(value).sort((a, b) => a.localeCompare(b));
    for (const key of keys) {
      sorted[key] = sortKeysDeep(value[key]);
    }
    return sorted;
  }
  return value;
}

/**
 * Pro Developer Utility: recursively sort object keys alphabetically.
 */
export function sortJsonKeys(
  input: string,
  indent: IndentOption = 2,
): TransformResult {
  const result = validateJson(input);
  if (result.status === 'empty') {
    return {
      ok: false,
      error: {
        message: 'Document is empty. Enter JSON to sort keys.',
        line: 1,
        column: 1,
        offset: 0,
      },
    };
  }
  if (result.status === 'invalid') {
    return { ok: false, error: result.error };
  }
  return {
    ok: true,
    output: JSON.stringify(sortKeysDeep(result.value), null, indent),
  };
}

function inferTsType(value: JsonValue, indentLevel: number): string {
  if (value === null) return 'null';
  if (typeof value === 'string') return 'string';
  if (typeof value === 'number') return 'number';
  if (typeof value === 'boolean') return 'boolean';

  const pad = '  '.repeat(indentLevel);
  const nextPad = '  '.repeat(indentLevel + 1);

  if (Array.isArray(value)) {
    if (value.length === 0) return 'unknown[]';
    const elementTypes = Array.from(
      new Set(value.map((item) => inferTsType(item, indentLevel))),
    );
    if (elementTypes.length === 1) {
      const single = elementTypes[0];
      return single.includes('\n') || single.includes('|')
        ? `Array<${single}>`
        : `${single}[]`;
    }
    return `Array<${elementTypes.join(' | ')}>`;
  }

  const keys = Object.keys(value);
  if (keys.length === 0) return 'Record<string, unknown>';

  const lines = keys.map((key) => {
    const safeKey = /^[A-Za-z_$][A-Za-z0-9_$]*$/.test(key)
      ? key
      : JSON.stringify(key);
    return `${nextPad}${safeKey}: ${inferTsType(value[key], indentLevel + 1)};`;
  });

  return `{\n${lines.join('\n')}\n${pad}}`;
}

/**
 * Pro Developer Utility: generate TypeScript type definition from valid JSON.
 */
export function jsonToTypeScript(
  input: string,
  rootName = 'RootDocument',
): TransformResult {
  const result = validateJson(input);
  if (result.status === 'empty') {
    return {
      ok: false,
      error: {
        message: 'Document is empty. Enter JSON to generate TypeScript types.',
        line: 1,
        column: 1,
        offset: 0,
      },
    };
  }
  if (result.status === 'invalid') {
    return { ok: false, error: result.error };
  }

  const safeRoot = /^[A-Za-z_$][A-Za-z0-9_$]*$/.test(rootName)
    ? rootName
    : 'RootDocument';

  const body = inferTsType(result.value, 0);
  const output =
    result.value !== null &&
    typeof result.value === 'object' &&
    !Array.isArray(result.value)
      ? `export interface ${safeRoot} ${body}\n`
      : `export type ${safeRoot} = ${body};\n`;

  return { ok: true, output };
}

export function formatByteSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}
