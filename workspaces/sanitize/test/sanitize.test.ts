import { describe, expect, it } from 'vitest';
import {
  compileHandler,
  Container,
  defineEndpoint,
  defineHost,
  Field,
  Input,
  Output,
} from '@leyyo/core';
import { NoOperators, SanitizeHtml, UnsafeKeyError } from '@leyyo/rule-sanitize';

const hostDef = defineHost({ fqn: 'sanitize-test.Host', context: 'http' });
const Host = hostDef.factory(() => hostDef.decorate());
const callDef = defineEndpoint<string>({ fqn: 'sanitize-test.Call', context: 'http' });
const Call = callDef.factory((path: string) => callDef.decorate(path));

class CommentDto {
  @SanitizeHtml() @Field('text') plain!: string;
  @SanitizeHtml({ allowedTags: ['b', 'a'], allowedAttributes: { a: ['href'] } })
  @Field('text')
  rich!: string;
}

class FilterDto {
  @Field('Record<text, unknown>') filter!: Record<string, unknown>;
}

@Host()
class SanitizeHost {
  @Call('/comment')
  @Input(CommentDto)
  @Output(CommentDto)
  comment(input: CommentDto): CommentDto {
    return input;
  }

  @Call('/filter')
  @NoOperators()
  @Input(FilterDto)
  filter(input: FilterDto): string {
    return Object.keys(input.filter).join(',');
  }
}

const plan = (member: string) =>
  compileHandler(SanitizeHost, member, { container: new Container({ classes: [SanitizeHost] }) });

describe('[1.1] SanitizeHtml', () => {
  it('[1.1.1] removes every tag by default, keeps the allowed ones with their attributes', async () => {
    const result = await plan('comment').invoke({
      plain: 'Hello <b>world</b><script>alert(1)</script>',
      rich: '<b onclick="x()">bold</b> <a href="https://leyyo.net" target="_blank">link</a> <img src=x>',
    });
    expect(result).toMatchObject({
      ok: true,
      body: {
        plain: 'Hello world',
        rich: '<b>bold</b> <a href="https://leyyo.net">link</a>',
      },
    });
  });
});

describe('[1.2] NoOperators', () => {
  it('[1.2.1] refuses a key that starts with $ or holds a dot, anywhere in the input', async () => {
    const operator = await plan('filter').invoke({ filter: { password: { $ne: '' } } });
    expect(operator.ok).toBe(false);
    expect(!operator.ok && operator.error).toBeInstanceOf(UnsafeKeyError);
    expect(!operator.ok && operator.error.params).toMatchObject({ key: 'filter.password.$ne' });
    const dotted = await plan('filter').invoke({ filter: { 'a.b': 1 } });
    expect(!dotted.ok && dotted.status).toBe(400);
  });

  it('[1.2.2] lets plain keys pass', async () => {
    expect(await plan('filter').invoke({ filter: { status: 'open', tags: ['a'] } })).toMatchObject({
      ok: true,
      body: 'status,tags',
    });
  });
});
