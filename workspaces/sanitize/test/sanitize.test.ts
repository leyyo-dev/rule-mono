import { describe, test } from 'vitest';
import { strict as assert } from 'node:assert';
import { testMatch, testTool } from '@leyyo/core/testing';
import {
  compileHandler,
  Container,
  DeveloperError,
  defineEndpoint,
  defineHost,
  Field,
  Fqn,
  Input,
  Output,
} from '@leyyo/core';
import { NoOperators, SanitizeHtml, UnsafeKeyError } from '@leyyo/rule-sanitize';
import { guardTests } from '../../../test/rules.ts';

const hostDef = defineHost({ fqn: 'sanitize-test.Host', context: 'http' });
const Host = hostDef.factory(() => hostDef.decorate());
const callDef = defineEndpoint<string>({ fqn: 'sanitize-test.Call', context: 'http' });
const Call = callDef.factory((path: string) => callDef.decorate(path));

class CommentDto {
  @SanitizeHtml()
  @Field('leyyo.core.PlainText')
  plain!: string;
  @SanitizeHtml({ allowedTags: ['b', 'a'], allowedAttributes: { a: ['href'] } })
  @Field('leyyo.core.PlainText')
  rich!: string;
}

class FilterDto {
  @Field('Record<leyyo.core.PlainText, unknown>')
  filter!: Record<string, unknown>;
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
  @Output('string')
  filter(input: FilterDto): string {
    return Object.keys(input.filter).join(',');
  }
}

const plan = (member: string) =>
  compileHandler(SanitizeHost, member, { container: new Container({ classes: [SanitizeHost] }) });

describe('SanitizeHtml', () => {
  test('[rule-t120] removes every tag by default, keeps the allowed ones with their attributes', async () => {
    const result = await plan('comment').invoke({
      plain: 'Hello <b>world</b><script>alert(1)</script>',
      rich: '<b onclick="x()">bold</b> <a href="https://leyyo.dev" target="_blank">link</a> <img src=x>',
    });
    testMatch.like(result, {
      ok: true,
      body: {
        plain: 'Hello world',
        // The space before the removed <img> stays: the field was trimmed before the pipe ran.
        rich: '<b>bold</b> <a href="https://leyyo.dev">link</a> ',
      },
    });
  });

  test('[rule-t224] options that would let code through are refused when the decorator is made', () => {
    const refused: [string, Parameters<typeof SanitizeHtml>[0]][] = [
      ['allowedTags', { allowedTags: ['b', 'script'] }],
      ['allowedTags', { allowedTags: ['IFRAME'] }],
      ['allowedAttributes', { allowedTags: ['b'], allowedAttributes: { b: ['onclick'] } }],
      ['allowedAttributes', { allowedAttributes: { a: ['srcdoc'] } }],
      ['allowedSchemes', { allowedSchemes: ['https', 'javascript'] }],
    ];
    for (const [option, options] of refused) {
      const error = testTool.errorOf(() => {
        class Dto {
          @SanitizeHtml(options)
          @Field('leyyo.core.PlainText')
          text!: string;
        }
        return Dto;
      });
      assert.ok(error instanceof DeveloperError, option);
      assert.equal(error.code, 'leyyo.rule.invalid-option', option);
      testMatch.like(error.params, { rule: 'leyyo.rule.SanitizeHtml', option });
    }
    class Safe {
      @SanitizeHtml({ allowedTags: ['a'], allowedAttributes: { a: ['href', 'style'] } })
      @Field('leyyo.core.PlainText')
      text!: string;
    }
    assert.equal(typeof Safe, 'function');
  });
});

describe('NoOperators', () => {
  test('[rule-t300] runs in the handlers of messages and jobs too: event, queue and delayed', async () => {
    for (const context of ['event', 'queue', 'delayed']) {
      const jobHost = defineHost({ fqn: `sanitize-test.JobHost.${context}`, context });
      const JobHost = jobHost.factory(() => jobHost.decorate());
      const run = defineEndpoint({ fqn: `sanitize-test.Run.${context}`, context });
      const Run = run.factory(() => run.decorate());
      @Fqn(`sanitize-test.Job.${context}`)
      @JobHost()
      class Job {
        @Run()
        @NoOperators()
        @Input(FilterDto)
        @Output('string')
        run(input: FilterDto): string {
          return Object.keys(input.filter).join(',');
        }
      }
      const job = compileHandler(Job, 'run', { container: new Container({ classes: [Job] }) });
      const refused = await job.invoke({ filter: { $ne: '' } });
      assert.ok(!refused.ok && refused.error instanceof UnsafeKeyError, context);
      testMatch.like(await job.invoke({ filter: { id: 1 } }), { ok: true, body: 'id' });
    }
  });

  test('[rule-t121] refuses a key that starts with $ or holds a dot, anywhere in the input', async () => {
    const operator = await plan('filter').invoke({ filter: { password: { $ne: '' } } });
    assert.equal(operator.ok, false);
    assert.ok(operator.error instanceof UnsafeKeyError);
    testMatch.like(operator.error.params, { key: 'filter.password.$ne' });
    const dotted = await plan('filter').invoke({ filter: { 'a.b': 1 } });
    assert.equal(!dotted.ok && dotted.status, 400);
  });

  test('[rule-t122] lets plain keys pass', async () => {
    testMatch.like(await plan('filter').invoke({ filter: { status: 'open', tags: ['a'] } }), {
      ok: true,
      body: 'status,tags',
    });
  });

  test('[rule-t123] refuses an input nested deeper than it looks', async () => {
    let deep: Record<string, unknown> = { $where: 'sleep(1000)' };
    for (let index = 0; index < 40; index++) {
      deep = { a: deep };
    }
    const result = await plan('filter').invoke({ filter: deep });
    assert.ok((!result.ok && result.error) instanceof UnsafeKeyError);
    let shallow: Record<string, unknown> = { b: 1 };
    for (let index = 0; index < 20; index++) {
      shallow = { a: shallow };
    }
    assert.equal((await plan('filter').invoke({ filter: shallow })).ok, true);
  });
});

describe('package', () => {
  guardTests('1.3', '@leyyo/rule-sanitize', () => import('@leyyo/rule-sanitize'));
});
