import { describe, expect, it } from 'vitest';
import {
  buildJsonTree,
  collectAllExpandableIds,
  compareJson,
  formatByteSize,
  formatJson,
  jsonToTypeScript,
  minifyJson,
  searchJsonTree,
  serializeNodeValue,
  sortJsonKeys,
  validateJson,
} from '../index.js';

describe('validateJson', () => {
  it('handles empty and whitespace-only input', () => {
    expect(validateJson('').status).toBe('empty');
    expect(validateJson('   \n\t  ').status).toBe('empty');
  });

  it('validates primitives: null, booleans, numbers, strings, unicode, escaped strings', () => {
    const cases = [
      'null',
      'true',
      'false',
      '42',
      '-3.14159e+2',
      '"hello \\"world\\"\\n\\t\\\\path"',
      '"Unicode: اردو 🚀 日本語 \\u0041"',
    ];
    for (const input of cases) {
      const res = validateJson(input);
      expect(res.status).toBe('valid');
    }
  });

  it('validates nested objects and nested arrays with accurate stats', () => {
    const input = JSON.stringify({
      user: { name: 'Nufil', roles: ['admin', 'dev'], active: true },
      matrix: [[1, 2], [3, null]],
    });
    const res = validateJson(input);
    expect(res.status).toBe('valid');
    if (res.status === 'valid') {
      expect(res.stats.rootType).toBe('object');
      expect(res.stats.maxDepth).toBe(3);
      expect(res.stats.nodeCount).toBeGreaterThan(8);
    }
  });

  it('reports line and column for invalid JSON without mutating input', () => {
    const bad = '{\n  "name": "JSONDesk",\n  "broken": [1, 2, ]\n}';
    const res = validateJson(bad);
    expect(res.status).toBe('invalid');
    if (res.status === 'invalid') {
      expect(res.error.message.length).toBeGreaterThan(0);
      expect(res.error.line).toBe(3);
      expect(res.error.column).toBeGreaterThan(10);
    }
  });

  it('handles large JSON payloads reliably', () => {
    const items = Array.from({ length: 2000 }, (_, i) => ({
      id: i,
      label: `item-${i}`,
      active: i % 2 === 0,
    }));
    const large = JSON.stringify({ count: items.length, items });
    const res = validateJson(large);
    expect(res.status).toBe('valid');
    if (res.status === 'valid') {
      expect(res.stats.bytes).toBeGreaterThan(50_000);
      expect(res.stats.nodeCount).toBe(8003);
    }
  });
});

describe('formatJson, minifyJson, and developer utilities', () => {
  it('formats with 2 spaces, 4 spaces, and tabs', () => {
    const raw = '{"b":1,"a":[true,null]}';
    const two = formatJson(raw, 2);
    expect(two.ok).toBe(true);
    if (two.ok) expect(two.output).toContain('\n  "b": 1');

    const four = formatJson(raw, 4);
    expect(four.ok).toBe(true);
    if (four.ok) expect(four.output).toContain('\n    "b": 1');

    const tabbed = formatJson(raw, '\t');
    expect(tabbed.ok).toBe(true);
    if (tabbed.ok) expect(tabbed.output).toContain('\n\t"b": 1');
  });

  it('minifies formatted JSON and rejects invalid JSON safely', () => {
    const pretty = '{\n  "a": 1,\n  "b": [2, 3]\n}';
    const min = minifyJson(pretty);
    expect(min).toEqual({ ok: true, output: '{"a":1,"b":[2,3]}' });

    const bad = minifyJson('{"a": }');
    expect(bad.ok).toBe(false);
  });

  it('sorts object keys recursively', () => {
    const res = sortJsonKeys('{"z":1,"a":{"d":4,"b":2}}', 2);
    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.output).toBe('{\n  "a": {\n    "b": 2,\n    "d": 4\n  },\n  "z": 1\n}');
    }
  });

  it('generates TypeScript interface from JSON', () => {
    const res = jsonToTypeScript('{"id":1,"name":"JSONDesk","tags":["a","b"]}', 'Product');
    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.output).toContain('export interface Product');
      expect(res.output).toContain('id: number;');
      expect(res.output).toContain('tags: string[];');
    }
  });

  it('formats byte sizes nicely', () => {
    expect(formatByteSize(512)).toBe('512 B');
    expect(formatByteSize(2048)).toBe('2.0 KB');
    expect(formatByteSize(2 * 1024 * 1024)).toBe('2.00 MB');
  });
});

describe('buildJsonTree and searchJsonTree', () => {
  const sample = {
    app: 'JSONDesk',
    'special-key': 123,
    features: [{ name: 'Tree Viewer', free: true }, { name: 'Compare', free: false }],
  };

  it('builds hierarchical nodes with accurate JSONPaths and array indexes', () => {
    const tree = buildJsonTree(sample);
    expect(tree.path).toBe('$');
    expect(tree.children.map((c) => c.key)).toEqual(['app', 'special-key', 'features']);

    const specialNode = tree.children[1];
    expect(specialNode.path).toBe('$["special-key"]');

    const featuresNode = tree.children[2];
    expect(featuresNode.type).toBe('array');
    expect(featuresNode.children[0].index).toBe(0);
    expect(featuresNode.children[0].path).toBe('$.features[0]');
    expect(featuresNode.children[0].children[0].path).toBe('$.features[0].name');
    expect(serializeNodeValue(featuresNode.children[0].children[0].value)).toBe('Tree Viewer');
  });

  it('collects expandable node ids for expand all / collapse all', () => {
    const tree = buildJsonTree(sample);
    const expandable = collectAllExpandableIds(tree);
    expect(expandable).toContain('$');
    expect(expandable).toContain('$.features');
    expect(expandable).toContain('$.features[0]');
    expect(expandable).not.toContain('$.app');
  });

  it('searches keys and values and returns ancestor ids for auto-expansion', () => {
    const tree = buildJsonTree(sample);
    const result = searchJsonTree(tree, 'compare');
    expect(result.matchCount).toBe(1);
    expect(result.matchedIds.has('$.features[1].name')).toBe(true);
    expect(result.expandedIds.has('$')).toBe(true);
    expect(result.expandedIds.has('$.features')).toBe(true);
    expect(result.expandedIds.has('$.features[1]')).toBe(true);
  });
});

describe('compareJson', () => {
  it('detects identical documents', () => {
    const doc = { a: 1, b: [true, null, 'ok'] };
    const diff = compareJson(doc, structuredClone(doc));
    expect(diff.summary.identical).toBe(true);
    expect(diff.summary.totalChanges).toBe(0);
    expect(diff.entries).toHaveLength(0);
  });

  it('detects added, removed, modified, nested, type-changed, and array differences', () => {
    const left = {
      name: 'JSONDesk',
      version: '1.0.0',
      removedKey: true,
      nested: { theme: 'dark', size: 14 },
      tags: ['json', 'macos'],
    };
    const right = {
      name: 'JSONDesk',
      version: '1.1.0',
      addedKey: 'pro',
      nested: { theme: 'light', size: '14px' },
      tags: ['json', 'desktop', 'fast'],
    };

    const diff = compareJson(left, right);
    expect(diff.summary.identical).toBe(false);
    expect(diff.summary.added).toBe(2); // addedKey + tags[2]
    expect(diff.summary.removed).toBe(1); // removedKey
    expect(diff.summary.modified).toBe(3); // version + nested.theme + tags[1]
    expect(diff.summary.typeChanged).toBe(1); // nested.size number -> string
    expect(diff.entries.some((e) => e.path === '$.addedKey' && e.kind === 'added')).toBe(true);
    expect(diff.entries.some((e) => e.path === '$.removedKey' && e.kind === 'removed')).toBe(true);
    expect(diff.entries.some((e) => e.path === '$.nested.theme' && e.kind === 'modified')).toBe(true);
    expect(diff.entries.some((e) => e.path === '$.nested.size' && e.kind === 'type_changed')).toBe(true);
    expect(diff.entries.some((e) => e.path === '$.tags[2]' && e.kind === 'added')).toBe(true);
  });
});
