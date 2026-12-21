import { computed, inject, Injectable, signal } from '@angular/core';
import { A2uiRendererService } from '@a2ui/angular';
import type { ActionPayload } from '@a2ui/web_core';
import { AgentChat } from './agent-chat';
import { Desk, Status } from './desk';

type Msg = Record<string, unknown>;

const isStatus = (value: unknown): value is Status => value === '返答待ち' || value === '解決済み';

@Injectable({ providedIn: 'root' })
export class GeminiAgent {
  private readonly renderer = inject(A2uiRendererService);
  private readonly chat = inject(AgentChat);
  private readonly desk = inject(Desk);
  private readonly metadata = {
    a2uiRendererCapabilities: this.renderer.processor.getRendererCapabilities({
      versions: ['1.0'],
    }),
  };
  // Requests in flight per ticket. The staff can send again before the agent answers.
  private readonly pending = signal<ReadonlyMap<string, number>>(new Map());
  readonly thinking = computed(
    () => new Set([...this.pending()].filter(([, count]) => count > 0).map(([id]) => id)),
  );

  async open(ticketId: string) {
    if (this.chat.hasSession(ticketId)) return;
    this.chat.startSession(ticketId);
    const t = this.desk.tickets().find((t) => t.id === ticketId)!;
    await this.post(ticketId, {
      text: `${t.from} (${t.company}) からの問い合わせ\n件名: ${t.subject}\n\n${t.body}`,
    });
  }

  async instruct(ticketId: string, text: string) {
    this.chat.addTurn(ticketId, { by: 'staff', text });
    await this.post(ticketId, { text });
  }

  async send(action: ActionPayload) {
    const ticketId = action.surfaceId.replace(/-\d+$/, '');
    if (action.userMessage) {
      this.chat.addTurn(ticketId, { by: 'staff', text: action.userMessage });
    }
    if (action.name === 'reply_to_customer') {
      const { reply, status } = action.context;
      if (!isStatus(status)) throw new Error(`Unknown status from the agent: ${status}`);
      this.desk.reply(ticketId, String(reply), status);
    }
    await this.post(ticketId, { action });
  }

  private async post(ticketId: string, body: { text: string } | { action: ActionPayload }) {
    this.count(ticketId, 1);
    try {
      const res = await fetch('/api/agent', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ ticketId, metadata: this.metadata, ...body }),
      });
      if (!res.ok) throw new Error(`Agent failed: ${(await res.json()).error}`);
      const { messages } = (await res.json()) as { messages: Msg[] };
      this.renderer.processMessages(messages);
      for (const m of messages) {
        const created = m['createSurface'] as { surfaceId: string } | undefined;
        if (created) {
          this.chat.addTurn(ticketId, { by: 'agent', surfaceId: created.surfaceId });
        }
      }
    } finally {
      this.count(ticketId, -1);
    }
  }

  private count(ticketId: string, delta: number) {
    this.pending.update((counts) =>
      new Map(counts).set(ticketId, (counts.get(ticketId) ?? 0) + delta),
    );
  }
}
