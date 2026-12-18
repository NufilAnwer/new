export type JsonPrimitive = string | number | boolean | null;
export type JsonValue = JsonPrimitive | JsonObject | JsonArray;
export interface JsonObject {
  [key: string]: JsonValue;
}
export type JsonArray = JsonValue[];

export type JsonValueType =
  | 'object'
  | 'array'
  | 'string'
  | 'number'
  | 'boolean'
  | 'null';

export interface JsonErrorDetail {
  message: string;
  line: number | null;
  column: number | null;
  offset: number | null;
}

export interface JsonDocumentStats {
  bytes: number;
  characters: number;
  lines: number;
  nodeCount: number;
  maxDepth: number;
  rootType: JsonValueType;
}

export type ValidationResult =
  | {
      status: 'empty';
      valid: false;
      bytes: number;
      characters: number;
      lines: number;
    }
  | {
      status: 'valid';
      valid: true;
      value: JsonValue;
      stats: JsonDocumentStats;
    }
  | {
      status: 'invalid';
      valid: false;
      error: JsonErrorDetail;
      bytes: number;
      characters: number;
      lines: number;
    };

export type IndentOption = 2 | 4 | '\t';

export type TransformResult =
  | { ok: true; output: string }
  | { ok: false; error: JsonErrorDetail };

export interface JsonTreeNode {
  id: string;
  key: string;
  index: number | null;
  path: string;
  dotPath: string;
  type: JsonValueType;
  value: JsonValue;
  depth: number;
  childCount: number;
  children: JsonTreeNode[];
  preview: string;
}

export type DiffKind = 'added' | 'removed' | 'modified' | 'type_changed';

export interface DiffEntry {
  id: string;
  path: string;
  kind: DiffKind;
  leftValue?: JsonValue;
  rightValue?: JsonValue;
  leftType?: JsonValueType;
  rightType?: JsonValueType;
  summary: string;
}

export interface DiffSummary {
  added: number;
  removed: number;
  modified: number;
  typeChanged: number;
  unchanged: number;
  totalChanges: number;
  identical: boolean;
}

export interface DiffResult {
  entries: DiffEntry[];
  summary: DiffSummary;
}
