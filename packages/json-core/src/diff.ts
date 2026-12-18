import type { DiffEntry, DiffResult, JsonValue } from './types.js';
import { formatChildPath } from './tree.js';
import { getJsonValueType } from './validator.js';

function shortRepr(value: JsonValue): string {
  if (value === null) return 'null';
  if (typeof value === 'string') {
    return value.length > 48 ? JSON.stringify(`${value.slice(0, 45)}...`) : JSON.stringify(value);
  }
  if (typeof value === 'number' || typeof value === 'boolean') {
    return String(value);
  }
  if (Array.isArray(value)) return `[Array(${value.length})]`;
  return `{Object(${Object.keys(value).length})}`;
}

export function compareJson(left: JsonValue, right: JsonValue): DiffResult {
  const entries: DiffEntry[] = [];
  let added = 0;
  let removed = 0;
  let modified = 0;
  let typeChanged = 0;
  let unchanged = 0;

  const pushEntry = (entry: Omit<DiffEntry, 'id'>) => {
    entries.push({
      ...entry,
      id: `${entry.kind}:${entry.path}:${entries.length}`,
    });
  };

  const diffNode = (a: JsonValue, b: JsonValue, path: string) => {
    const typeA = getJsonValueType(a);
    const typeB = getJsonValueType(b);

    if (typeA !== typeB) {
      typeChanged += 1;
      pushEntry({
        path,
        kind: 'type_changed',
        leftValue: a,
        rightValue: b,
        leftType: typeA,
        rightType: typeB,
        summary: `Type changed from ${typeA} (${shortRepr(a)}) to ${typeB} (${shortRepr(b)})`,
      });
      return;
    }

    if (typeA === 'array' && Array.isArray(a) && Array.isArray(b)) {
      const maxLen = Math.max(a.length, b.length);
      if (maxLen === 0) {
        unchanged += 1;
        return;
      }
      for (let i = 0; i < maxLen; i += 1) {
        const itemPath = formatChildPath(path, String(i), true);
        if (i >= a.length) {
          added += 1;
          pushEntry({
            path: itemPath,
            kind: 'added',
            rightValue: b[i],
            rightType: getJsonValueType(b[i]),
            summary: `Added array element ${shortRepr(b[i])}`,
          });
        } else if (i >= b.length) {
          removed += 1;
          pushEntry({
            path: itemPath,
            kind: 'removed',
            leftValue: a[i],
            leftType: getJsonValueType(a[i]),
            summary: `Removed array element ${shortRepr(a[i])}`,
          });
        } else {
          diffNode(a[i], b[i], itemPath);
        }
      }
      return;
    }

    if (
      typeA === 'object' &&
      a !== null &&
      b !== null &&
      typeof a === 'object' &&
      typeof b === 'object' &&
      !Array.isArray(a) &&
      !Array.isArray(b)
    ) {
      const keysA = Object.keys(a);
      const keysB = Object.keys(b);
      const allKeys = Array.from(new Set([...keysA, ...keysB]));

      if (allKeys.length === 0) {
        unchanged += 1;
        return;
      }

      for (const key of allKeys) {
        const childPath = formatChildPath(path, key, false);
        const hasA = Object.prototype.hasOwnProperty.call(a, key);
        const hasB = Object.prototype.hasOwnProperty.call(b, key);

        if (!hasA && hasB) {
          added += 1;
          pushEntry({
            path: childPath,
            kind: 'added',
            rightValue: b[key],
            rightType: getJsonValueType(b[key]),
            summary: `Added property with value ${shortRepr(b[key])}`,
          });
        } else if (hasA && !hasB) {
          removed += 1;
          pushEntry({
            path: childPath,
            kind: 'removed',
            leftValue: a[key],
            leftType: getJsonValueType(a[key]),
            summary: `Removed property (was ${shortRepr(a[key])})`,
          });
        } else {
          diffNode(a[key], b[key], childPath);
        }
      }
      return;
    }

    // Primitives of the same type
    if (Object.is(a, b)) {
      unchanged += 1;
    } else {
      modified += 1;
      pushEntry({
        path,
        kind: 'modified',
        leftValue: a,
        rightValue: b,
        leftType: typeA,
        rightType: typeB,
        summary: `Changed from ${shortRepr(a)} to ${shortRepr(b)}`,
      });
    }
  };

  diffNode(left, right, '$');

  const totalChanges = added + removed + modified + typeChanged;

  return {
    entries,
    summary: {
      added,
      removed,
      modified,
      typeChanged,
      unchanged,
      totalChanges,
      identical: totalChanges === 0,
    },
  };
}
