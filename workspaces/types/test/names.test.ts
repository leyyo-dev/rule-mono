import { readdirSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { describe, test } from 'vitest';
import { strict as assert } from 'node:assert';
import ts from 'typescript';

const here = dirname(fileURLToPath(import.meta.url));
const libDir = dirname(createRequire(import.meta.url).resolve('typescript'));

/** The global names of TypeScript's ES and DOM libraries, in lower case. */
function globals(): ReadonlySet<string> {
  const names = new Set<string>();
  const declaration =
    /^(?:declare\s+)?(?:interface|type|var|let|const|function|class|namespace|enum)\s+([A-Za-z_$][\w$]*)/gm;
  for (const file of readdirSync(libDir).filter((f) => /^lib\.(es|dom).*\.d\.ts$/.test(f))) {
    for (const m of readFileSync(join(libDir, file), 'utf8').matchAll(declaration)) {
      names.add((m[1] ?? '').toLowerCase());
    }
  }
  return names;
}

/** The names the package exports, types and values alike. */
function exportsOf(): readonly string[] {
  const index = join(here, '../src/index.ts');
  const program = ts.createProgram([index], {
    allowImportingTsExtensions: true,
    noEmit: true,
    module: ts.ModuleKind.NodeNext,
    moduleResolution: ts.ModuleResolutionKind.NodeNext,
    types: [],
  });
  const checker = program.getTypeChecker();
  const source = program.getSourceFile(index);
  const module = source === undefined ? undefined : checker.getSymbolAtLocation(source);
  return module === undefined ? [] : checker.getExportsOfModule(module).map((s) => s.name);
}

describe('names', () => {
  test('[rule-t125] no export equals a global of JavaScript, TypeScript or the DOM, ignoring case', () => {
    const taken = globals();
    const names = exportsOf();
    assert.ok(names.length > 50, `only ${String(names.length)} exports found`);
    assert.ok(taken.has('url') && taken.has('mimetype'), 'the libraries were not read');
    assert.deepEqual(
      names.filter((n) => taken.has(n.toLowerCase())),
      [],
    );
  });

  test('[rule-t126] the rule tags live under the `leyyo` namespace only', () => {
    const names = exportsOf();
    assert.ok(names.includes('leyyo'));
    assert.ok(!names.includes('MaxLength') && !names.includes('Trim'));
  });
});
