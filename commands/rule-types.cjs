'use strict';
// Writes the tags files, one tag per validator and pipe with the FQN and the options of its
// definition: workspaces/types/src/tags.ts under the `leyyo` namespace of @leyyo/rule-types, and
// one per country package (workspaces/tr/src/tags.ts under the `tr` namespace of
// @leyyo/rule-tr/types). The rules of leyyo/rule-mono are read from their sources; those of other
// repositories (the core, leyyo/text-mono) are listed in EXTERNAL below. `--check` fails when a
// file is out of date (part of `npm run check`).
//   node commands/rule-types.cjs [--check]
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.resolve(__dirname, '..');
const TYPES = path.join(ROOT, 'workspaces/types/src');
// What is written: the file, the workspaces whose rules it holds, a sample of a tag for its
// header, and for @leyyo/rule-types the rules of other repositories and the namespace marker. A
// country package holds its own tags, so a new country is one more entry.
const TARGETS = [
  {
    out: path.join(TYPES, 'tags.ts'),
    sources: ['base', 'validator', 'pipe', 'format', 'sanitize'],
    sample: 'string & leyyo.Trim & leyyo.MaxLength<200>',
    isOwn: true,
  },
  {
    out: path.join(ROOT, 'workspaces/tr/src/tags.ts'),
    sources: ['tr'],
    sample: 'string & tr.IsTckn',
    isOwn: false,
  },
];

// Rules of other repositories: name, kind, FQN, options type (or none), first line of JSDoc.
const EXTERNAL = [
  ['Email', 'validator', 'leyyo.core.Email', undefined, 'An email address (`@leyyo/core`).'],
  ['Host', 'validator', 'leyyo.core.Host', undefined, 'A host name or an IP address (`@leyyo/core`).'],
  ['Port', 'validator', 'leyyo.core.Port', undefined, 'A port number, 1 to 65535 (`@leyyo/core`).'],
  ['Url', 'validator', 'leyyo.core.Url', 'UrlOptions | undefined', 'A URL (`@leyyo/core`).'],
  [
    'Transitions',
    'validator',
    'leyyo.core.Transitions',
    'Readonly<Record<string, readonly string[]>>',
    'A state that moves only along the given transitions, each state with the states it may move to (`@leyyo/core`): `Transitions<{ draft: [\'sent\']; sent: [] }>`.',
  ],
  [
    'ToEmail',
    'pipe',
    'leyyo.core.ToEmail',
    undefined,
    'An email address trimmed, its domain in lower case (`@leyyo/core`).',
  ],
  [
    'Pii',
    'pipe',
    'leyyo.core.Pii',
    "{ readonly mask?: 'type' | 'full' | 'partial' | 'remove' } | undefined",
    'Masks personal data in logs and error params, by the mask of its type or validator (`@leyyo/core`); answers keep it.',
  ],
  [
    'Secret',
    'pipe',
    'leyyo.core.Secret',
    '{ readonly clearEnv?: boolean } | undefined',
    'A secret: masked in logs and error params, never sent in answers (`@leyyo/core`).',
  ],
  [
    'Strict',
    'class marker',
    'leyyo.core.Strict',
    undefined,
    'Refuses the input fields a type does not declare: `interface X extends leyyo.Strict`.',
  ],
  [
    'AllowExtraProperties',
    'class marker',
    'leyyo.core.AllowExtraProperties',
    undefined,
    'Keeps the input fields a type does not declare, as they came.',
  ],
  ['IsCase', 'validator', 'leyyo.text.IsCase', 'CaseName', 'A text in the given case (`@leyyo/text-case`).'],
  ['ToCase', 'pipe', 'leyyo.text.ToCase', 'CaseName', 'Turns a text into the given case (`@leyyo/text-case`).'],
  ['IsSlug', 'validator', 'leyyo.text.IsSlug', undefined, 'A slug (`@leyyo/text-slug`).'],
  ['ToSlug', 'pipe', 'leyyo.text.ToSlug', 'unknown', 'Turns a text into a slug (`@leyyo/text-slug`).'],
];

// Names a tag's options may use: TypeScript's own and the exports of @leyyo/rule-types.
const BUILTIN = new Set([
  'number', 'string', 'boolean', 'bigint', 'unknown', 'undefined', 'readonly', 'null',
  'Date', 'RegExp', 'Readonly', 'Record', 'Partial',
]);

function exportsOf(file) {
  const text = fs.readFileSync(file, 'utf8');
  return [...text.matchAll(/^export (?:interface|type) (\w+)/gm)].map((m) => m[1]);
}

function known() {
  const names = new Map();
  for (const file of ['options.ts', 'formats.ts', 'trim-side.ts', 'hash-algorithm.ts', 'hash-encoding.ts', 'case-type.ts', 'case-alias.ts']) {
    const full = path.join(TYPES, file);
    if (fs.existsSync(full)) {
      for (const name of exportsOf(full)) {
        names.set(name, './' + file);
      }
    }
  }
  return names;
}

function firstDocLine(text, index) {
  const before = text.slice(0, index).trimEnd();
  if (!before.endsWith('*/')) {
    return undefined;
  }
  const start = before.lastIndexOf('/**');
  const body = before
    .slice(start + 3, -2)
    .split('\n')
    .map((l) => l.replace(/^\s*\* ?/, '').trim())
    .filter((l) => l !== '' && !l.startsWith('@'));
  const joined = body.join(' ');
  const end = joined.search(/\.(\s|$)/);
  return end === -1 ? joined : joined.slice(0, end + 1);
}

// The first type argument of `defineValidator<O, K>`: the options; the second names the targets.
function firstTypeArgument(text) {
  let depth = 0;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (c === '<' || c === '(' || c === '[' || c === '{') depth++;
    else if ((c === '>' && text[i - 1] !== '=') || c === ')' || c === ']' || c === '}') depth--;
    else if (c === ',' && depth === 0) return text.slice(0, i);
  }
  return text;
}

// The prefix a workspace gives its FQNs: `defineNamespace('leyyo.rule')` of its namespace file.
function namespaceOf(dir) {
  const text = fs.readFileSync(path.join(dir, 'leyyo/namespace.ts'), 'utf8');
  const prefix = /defineNamespace\('([^']+)'\)/.exec(text);
  if (prefix === null) {
    throw new Error(`no namespace in ${dir}/leyyo/namespace.ts`);
  }
  return prefix[1];
}

function readRules(sources) {
  const rules = [];
  for (const workspace of sources) {
    const dir = path.join(ROOT, 'workspaces', workspace, 'src');
    for (const file of fs.readdirSync(dir).filter((f) => f.endsWith('.ts')).sort()) {
      const text = fs.readFileSync(path.join(dir, file), 'utf8');
      const re = /export const (\w+)\s*=\s*define(Validator|Pipe)\b/g;
      for (const m of text.matchAll(re)) {
        let at = m.index + m[0].length;
        let options;
        if (text[at] === '<') {
          let depth = 0;
          const start = at + 1;
          for (; at < text.length; at++) {
            if (text[at] === '<') depth++;
            else if (text[at] === '>' && text[at - 1] !== '=' && --depth === 0) break;
          }
          options = firstTypeArgument(text.slice(start, at)).replace(/\s+/g, ' ').trim();
          at++;
        }
        // Written as a text, or as `FQN.of('ToIban')` of the workspace's namespace file.
        const fqn = /^\(\{\s*fqn:\s*(?:'([^']+)'|FQN\.of\('([^']+)'\))/.exec(text.slice(at));
        if (fqn === null) {
          throw new Error(`no fqn after ${m[1]} in ${file}`);
        }
        const full = fqn[1] ?? `${namespaceOf(dir)}.${fqn[2]}`;
        rules.push([m[1], m[2].toLowerCase(), full, options, firstDocLine(text, m.index)]);
      }
    }
  }
  return rules;
}

// A JSDoc comment of the text, wrapped at 100 columns; code spans are never split.
function jsdoc(text) {
  if (text.length + 7 <= 100) {
    return [`/** ${text} */`];
  }
  const words = text.match(/`[^`]*`\S*|\S+/g);
  const lines = ['/**'];
  let line = ' *';
  for (const word of words) {
    if (line.length + 1 + word.length > 100 && line !== ' *') {
      lines.push(line);
      line = ' *';
    }
    line += ' ' + word;
  }
  lines.push(line, ' */');
  return lines;
}

function optionsOf(type, names) {
  if (type === undefined || type === 'undefined') {
    return undefined;
  }
  const words = type.match(/[A-Za-z_]\w*/g) ?? [];
  const unknownWord = words.find((w) => !BUILTIN.has(w) && !names.has(w) && !/^[a-z]/.test(w));
  return unknownWord === undefined ? type : 'unknown';
}

function render(target) {
  const names = known();
  const rules = [...readRules(target.sources), ...(target.isOwn ? EXTERNAL : [])].sort((a, b) =>
    a[0].localeCompare(b[0]),
  );
  const seen = new Set();
  const used = new Map();
  const blocks = [];
  for (const [name, kind, fqn, rawOptions, doc] of rules) {
    if (seen.has(name)) {
      throw new Error(`two rules named ${name}`);
    }
    seen.add(name);
    const options = optionsOf(rawOptions, names);
    for (const word of options?.match(/[A-Za-z_]\w*/g) ?? []) {
      if (names.has(word)) {
        used.set(word, names.get(word));
      }
    }
    const tail = `The ${kind} \`${fqn}\`.`;
    const lines = jsdoc(doc === undefined ? tail : `${doc} ${tail}`);
    if (options === undefined) {
      lines.push(`export interface ${name} {`);
      lines.push(`  readonly [ruleTag]?: { readonly fqn: '${fqn}' };`);
    } else {
      const optional = /\bundefined\b/.test(options) ? ' = undefined' : '';
      const param = options === 'unknown' ? 'O' : `O extends ${options}${optional}`;
      lines.push(`export interface ${name}<${param}> {`);
      lines.push(`  readonly [ruleTag]?: { readonly fqn: '${fqn}'; readonly options: O };`);
    }
    lines.push('}');
    blocks.push(lines.join('\n'));
  }
  const byFile = new Map();
  for (const [word, file] of used) {
    byFile.set(file, [...(byFile.get(file) ?? []), word].sort());
  }
  // Outside @leyyo/rule-types the options and the key of the tags come from that package.
  const imports = target.isOwn
    ? [
        ...[...byFile.keys()]
          .sort()
          .map((file) => `import type { ${byFile.get(file).join(', ')} } from '${file}';`),
        "import type { ruleTag } from './symbols.ts';",
      ]
    : [`import type { ${[...used.keys(), 'ruleTag'].sort().join(', ')} } from '@leyyo/rule-types';`];
  return [
    '// Generated by commands/rule-types.cjs from the definitions of the rules; change the',
    '// definitions and run `npm run x:tags`, never this file. One tag per validator and pipe:',
    `// \`${target.sample}\`. The member is optional, so a tag constrains a`,
    '// type without branding it.',
    ...imports,
    '',
    blocks.join('\n\n'),
    '',
    ...(target.isOwn ? ["export type { Namespace } from './namespace.ts';", ''] : []),
  ].join('\n');
}

async function main() {
  const prettier = require('prettier');
  for (const target of TARGETS) {
    const config = (await prettier.resolveConfig(target.out)) ?? {};
    const text = await prettier.format(render(target), { ...config, filepath: target.out });
    if (process.argv.includes('--check')) {
      const current = fs.existsSync(target.out) ? fs.readFileSync(target.out, 'utf8') : '';
      if (current !== text) {
        const file = path.relative(ROOT, target.out);
        console.error(`${file} is out of date; run \`npm run x:tags\`.`);
        process.exitCode = 1;
      }
      continue;
    }
    fs.writeFileSync(target.out, text);
  }
}

main().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
