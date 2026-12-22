import { beforeEach, describe as group, expect, it } from 'vitest';
import { aiMessage, cachedExplanation, describe, explainPrompt, parseExplanation, rememberExplanation } from '../src/lib/explain.ts';
import type { Quote } from '../src/types.ts';

const q = (over: Partial<Quote> = {}): Quote => ({ id: 'x', text: 'Say "hi".', author: 'A', category: 'Focus', tags: [], attribution: 'verified', provider: 'l', weight: 1, ...over });

group('explanations', () => {
  beforeEach(() => localStorage.clear());
  it('tells the model how far the attribution can be trusted', () => {
    expect(describe(q({ attribution: 'uncertain' }))).toContain('NOT been confirmed');
    expect(JSON.parse(describe(q()))).toMatchObject({ quotation: 'Say "hi".' });
    expect(explainPrompt(q({ attribution: 'ai', author: null }))).toContain('written by an AI');
  });
  it('rejects empty or malformed answers', () => {
    expect(parseExplanation('{"meaning":" m "}')).toEqual({ meaning: 'm', context: '', atWork: '' });
    expect(() => parseExplanation('{"meaning":""}')).toThrow();
    expect(() => parseExplanation('nope')).toThrow();
  });
  it('explains failures in plain words', () => {
    expect(aiMessage({ message: 'x', customErrorData: { status: 429 } })).toContain('limit');
    expect(aiMessage(new Error('[403] denied'))).toContain('set-up');
    expect(aiMessage(new Error('offline'))).toContain('connection');
  });
  it('caches by quote and wording, keeping the latest 60', () => {
    const e = { meaning: 'm', context: '', atWork: '' };
    rememberExplanation(q(), e);
    expect(cachedExplanation(q())).toEqual(e);
    expect(cachedExplanation(q({ text: 'Edited' }))).toBeUndefined();
    for (let i = 0; i < 60; i++) rememberExplanation(q({ id: `n${i}` }), e);
    expect(cachedExplanation(q())).toBeUndefined();
  });
});
