// Loaded only when someone opens "What it means".
import { GoogleAIBackend, Schema, getAI, getGenerativeModel } from 'firebase/ai';
import { ReCaptchaEnterpriseProvider, initializeAppCheck } from 'firebase/app-check';
import { GEMINI_MODEL, RECAPTCHA_SITE_KEY } from '../config/firebase.ts';
import type { Quote } from '../types.ts';
import { SYSTEM, describe, explainPrompt, parseExplanation, type Explanation, type Turn } from './explain.ts';
import { app } from './firebaseAuth.ts';

if (RECAPTCHA_SITE_KEY)
  initializeAppCheck(app, { provider: new ReCaptchaEnterpriseProvider(RECAPTCHA_SITE_KEY), isTokenAutoRefreshEnabled: true });

const ai = getAI(app, { backend: new GoogleAIBackend() });
const options = { timeout: 30_000 };

export async function explain(quote: Quote): Promise<Explanation> {
  const model = getGenerativeModel(ai, {
    model: GEMINI_MODEL,
    systemInstruction: SYSTEM,
    generationConfig: {
      responseMimeType: 'application/json',
      responseSchema: Schema.object({ properties: { meaning: Schema.string(), context: Schema.string(), atWork: Schema.string() } }),
    },
  }, options);
  return parseExplanation((await model.generateContent(explainPrompt(quote))).response.text());
}

export async function ask(quote: Quote, explanation: Explanation, turns: Turn[], question: string): Promise<string> {
  const model = getGenerativeModel(ai, { model: GEMINI_MODEL, systemInstruction: `${SYSTEM}\nAnswer in at most 4 sentences.` }, options);
  const chat = model.startChat({
    history: [
      { role: 'user', parts: [{ type: 'text' as const, text: `Here is the quotation: ${describe(quote)}\nWhat does it mean?` }] },
      { role: 'model', parts: [{ type: 'text' as const, text: `${explanation.meaning} ${explanation.context} ${explanation.atWork}` }] },
      ...turns.flatMap((t) => [
        { role: 'user' as const, parts: [{ type: 'text' as const, text: t.question }] },
        { role: 'model' as const, parts: [{ type: 'text' as const, text: t.answer }] },
      ]),
    ],
  });
  const answer = (await chat.sendMessage(question)).response.text().trim();
  if (!answer) throw new Error('empty answer');
  return answer;
}
