import type { JsonTreeNode, JsonValue } from './types.js';
import { getJsonValueType } from './validator.js';

const IDENTIFIER_REGEX = /^[A-Za-z_$][A-Za-z0-9_$]*$/;

export function formatChildPath(
  parentPath: string,
  key: string,
  isArrayIndex: boolean,
): string {
  if (isArrayIndex) {
    return `${parentPath}[${key}]`;
  }
  if (IDENTIFIER_REGEX.test(key)) {
    return `${parentPath}.${key}`;
  }
  const escaped = key.replace(/\\/g, '\\\\').replace(/"/g, '\\"');
  return `${parentPath}["${escaped}"]`;
}

export function formatDotPath(
  parentDotPath: string,
  key: string,
  isArrayIndex: boolean,
): string {
  if (!parentDotPath) {
    return isArrayIndex ? `[${key}]` : key;
  }
  if (isArrayIndex) {
    return `${parentDotPath}[${key}]`;
  }
  if (IDENTIFIER_REGEX.test(key)) {
    return `${parentDotPath}.${key}`;
  }
  const escaped = key.replace(/\\/g, '\\\\').replace(/"/g, '\\"');
  return `${parentDotPath}["${escaped}"]`;
}

function buildPreview(value: JsonValue): string {
  if (value === null) return 'null';
  if (typeof value === 'boolean' || typeof value === 'number') {
    return String(value);
  }
  if (typeof value === 'string') {
    const truncated =
      value.length > 80 ? `${value.slice(0, 77)}...` : value;
    return JSON.stringify(truncated);
  }
  if (Array.isArray(value)) {
    return `Array(${value.length})`;
  }
  const count = Object.keys(value).length;
  return `{${count} ${count === 1 ? 'key' : 'keys'}}`;
}

export function buildJsonTree(
  value: JsonValue,
  rootLabel = '$',
): JsonTreeNode {
  const buildNode = (
    val: JsonValue,
    key: string,
    index: number | null,
    path: string,
    dotPath: string,
    depth: number,
  ): JsonTreeNode => {
    const type = getJsonValueType(val);
    const children: JsonTreeNode[] = [];

    if (type === 'array' && Array.isArray(val)) {
      for (let i = 0; i < val.length; i += 1) {
        const keyStr = String(i);
        children.push(
          buildNode(
            val[i],
            `[${i}]`,
            i,
            formatChildPath(path, keyStr, true),
            formatDotPath(dotPath, keyStr, true),
            depth + 1,
          ),
        );
      }
    } else if (type === 'object' && val !== null && typeof val === 'object' && !Array.isArray(val)) {
      const keys = Object.keys(val);
      for (const k of keys) {
        children.push(
          buildNode(
            val[k],
            k,
            null,
            formatChildPath(path, k, false),
            formatDotPath(dotPath, k, false),
            depth + 1,
          ),
        );
      }
    }

    return {
      id: path,
      key,
      index,
      path,
      dotPath,
      type,
      value: val,
      depth,
      childCount: children.length,
      children,
      preview: buildPreview(val),
    };
  };

  return buildNode(value, rootLabel, null, '$', '', 0);
}

export function collectAllExpandableIds(root: JsonTreeNode): string[] {
  const ids: string[] = [];
  const stack: JsonTreeNode[] = [root];
  while (stack.length > 0) {
    const node = stack.pop()!;
    if (node.children.length > 0) {
      ids.push(node.id);
      for (let i = node.children.length - 1; i >= 0; i -= 1) {
        stack.push(node.children[i]);
      }
    }
  }
  return ids;
}

export interface TreeSearchResult {
  matchedIds: Set<string>;
  visibleIds: Set<string>;
  expandedIds: Set<string>;
  matchCount: number;
}

export function searchJsonTree(
  root: JsonTreeNode,
  rawQuery: string,
): TreeSearchResult {
  const query = rawQuery.trim().toLowerCase();
  const matchedIds = new Set<string>();
  const visibleIds = new Set<string>();
  const expandedIds = new Set<string>();

  if (!query) {
    return { matchedIds, visibleIds, expandedIds, matchCount: 0 };
  }

  const visit = (node: JsonTreeNode): boolean => {
    const keyMatches = node.key.toLowerCase().includes(query);
    const pathMatches = node.path.toLowerCase().includes(query);
    const valueMatches =
      node.type !== 'object' &&
      node.type !== 'array' &&
      String(node.value).toLowerCase().includes(query);

    const selfMatches = keyMatches || pathMatches || valueMatches;
    if (selfMatches) {
      matchedIds.add(node.id);
    }

    let childMatched = false;
    for (const child of node.children) {
      if (visit(child)) {
        childMatched = true;
      }
    }

    if (selfMatches || childMatched) {
      visibleIds.add(node.id);
    }
    if (childMatched) {
      expandedIds.add(node.id);
    }

    return selfMatches || childMatched;
  };

  visit(root);

  return {
    matchedIds,
    visibleIds,
    expandedIds,
    matchCount: matchedIds.size,
  };
}

export function serializeNodeValue(value: JsonValue): string {
  if (typeof value === 'string') return value;
  if (value === null || typeof value === 'number' || typeof value === 'boolean') {
    return String(value);
  }
  return JSON.stringify(value, null, 2);
}
