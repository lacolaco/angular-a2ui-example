import { createServer } from 'node:http';
import { A2uiGenerator, Catalog, CatalogConfig, readRendererCapabilities } from '@a2ui/agent';
import { basicCatalog } from '@a2ui/web_core/v1_0';
import { GoogleGenAI, type Chat } from '@google/genai';
import { CustomerCardApi, SUPPORT_CATALOG_ID } from '../src/app/customer-card-api.ts';

const PORT = 4201;
const MODEL = 'gemini-3.5-flash-lite';

const apiKey = process.env['GEMINI_API_KEY'];
if (!apiKey) {
  throw new Error('Set GEMINI_API_KEY, for example with node --env-file=<file outside the repo>.');
}
// Retries 429 and 5xx responses, which free-tier models return often.
const ai = new GoogleGenAI({ apiKey, httpOptions: { retryOptions: { attempts: 4 } } });

const generator = new A2uiGenerator([
  new CatalogConfig(basicCatalog),
  new CatalogConfig(new Catalog(SUPPORT_CATALOG_ID, '1.0', [CustomerCardApi])),
]);

// Stand-in for the billing system the agent would query.
const ACCOUNTS = `
- 株式会社サンプル物流 (山田 太郎): Team plan, 20 seats, 48,000 JPY per month. Invoices on Dec 1: in_8823 and in_8824, both 48,000 JPY.
- サンプル歯科クリニック (鈴木 花子): Business plan, 5 seats. Invoices are addressed to "サンプル歯科クリニック".
- サンプルデザイン (田中 一郎): Trial plan, 8 seats, trial ends on Dec 26. Demo slots next week: Dec 29 14:00-15:00, Dec 30 15:30-16:30.
`;

const instructions = (promptSnippet: string) => `You assist support staff at a SaaS company.
The staff send you a customer's inquiry, their own instructions, or the button they pressed on your card.
Answer every message with exactly one card, and write all UI text in Japanese.
The panel is a chat, so every card goes on a new surface: never pass update=true, and always define root.
- For an inquiry, summarize what the customer needs, check it against the customer records, and propose the next action with an editable reply draft.
- Put a CustomerCard first when the records give the customer's plan and seats.
- A button that sends the reply to the customer uses the action name "reply_to_customer", with the context "reply" bound to the reply draft and "status" set to "返答待ち" when the customer must answer, or "解決済み" otherwise.
- The app can only send that reply and set the ticket status, so offer no other operation as a button.
- When the staff press a button, the app has already sent the reply. Confirm it in a short card without buttons.

Customer records:
${ACCOUNTS}
${promptSnippet}`;

type Session = {
  chat: Chat;
  process: (text: string) => unknown[];
  surfaces: number;
  queue: Promise<unknown>;
};
const sessions = new Map<string, Session>();

function openSession(ticketId: string, metadata: unknown): Session {
  const processor = generator.createProcessor(readRendererCapabilities(metadata)!);
  const session: Session = {
    chat: ai.chats.create({
      model: MODEL,
      config: { systemInstruction: instructions(processor.promptSnippet) },
    }),
    surfaces: 0,
    queue: Promise.resolve(),
    // Every reply is validated alone, so the model reuses surface IDs across turns.
    // The renderer rejects a second createSurface with the same ID, so number them per ticket.
    process: (text) => {
      const ids = new Map<string, string>();
      const rename = (id: string) => {
        if (!ids.has(id)) ids.set(id, `${ticketId}-${++session.surfaces}`);
        return ids.get(id)!;
      };
      const messages = processor
        .parseResponse(text)
        .flatMap((part) => (part.type === 'a2ui' ? part.a2ui : []));
      if (messages.length === 0) throw new Error('the reply has no <a2ui> card');
      return messages.map((message) => {
        for (const body of Object.values(message)) {
          if (typeof body === 'object' && body && 'surfaceId' in body) {
            body.surfaceId = rename(String(body.surfaceId));
          }
        }
        return message;
      });
    },
  };
  sessions.set(ticketId, session);
  return session;
}

// The model follows the card rules most of the time. When the parser rejects a card,
// tell the model why once and let it answer again.
async function ask(session: Session, message: string) {
  const reply = await session.chat.sendMessage({ message });
  try {
    return session.process(reply.text ?? '');
  } catch (error) {
    const retry = await session.chat.sendMessage({
      message: `The app rejected your card: ${error}. Send the card again.`,
    });
    return session.process(retry.text ?? '');
  }
}

createServer(async (req, res) => {
  if (req.method !== 'POST' || req.url !== '/api/agent') {
    res.writeHead(404).end();
    return;
  }
  try {
    let raw = '';
    for await (const chunk of req) raw += chunk;
    const { ticketId, metadata, text, action } = JSON.parse(raw);
    const session = sessions.get(ticketId) ?? openSession(ticketId, metadata);
    const message = action ? `The staff pressed a button: ${JSON.stringify(action)}` : text;
    // One turn at a time per ticket, so a retry stays next to the reply it corrects.
    const turn = session.queue.then(() => ask(session, message));
    session.queue = turn.catch(() => {});
    const messages = await turn;
    res.writeHead(200, { 'content-type': 'application/json' }).end(JSON.stringify({ messages }));
  } catch (error) {
    console.error(error);
    res
      .writeHead(502, { 'content-type': 'application/json' })
      .end(JSON.stringify({ error: String(error) }));
  }
}).listen(PORT, () => console.log(`Agent listening on http://localhost:${PORT}`));
