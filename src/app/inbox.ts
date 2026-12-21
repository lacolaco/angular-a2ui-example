import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { SurfaceComponent } from '@a2ui/angular';
import { AgentChat } from './agent-chat';
import { Desk } from './desk';
import { GeminiAgent } from './gemini-agent';

@Component({
  selector: 'app-inbox',
  imports: [SurfaceComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <ul class="list">
      @for (t of tickets(); track t.id) {
        <li>
          <button type="button" [class.selected]="t.id === selectedId()" (click)="open(t.id)">
            <span class="from">{{ t.from }}</span>
            <span class="status" [attr.data-status]="t.status">{{ t.status }}</span>
            <span class="subject">{{ t.subject }}</span>
          </button>
        </li>
      }
    </ul>
    @if (ticket(); as t) {
      <section class="ticket">
        <header>
          <h1>{{ t.subject }}</h1>
          <p>
            {{ t.from }} · {{ t.company }} ·
            <span class="status" [attr.data-status]="t.status">{{ t.status }}</span>
          </p>
        </header>
        <ol class="thread">
          @for (m of t.thread; track $index) {
            <li [class]="m.from">
              <p class="who">{{ m.from === 'customer' ? t.from : 'サポート' }} · {{ m.at }}</p>
              <p class="bubble">{{ m.text }}</p>
            </li>
          }
        </ol>
        <form class="composer" (submit)="send($event, t.id)">
          <textarea
            name="draft"
            rows="2"
            placeholder="顧客に返信する"
            [value]="draft()"
            (input)="draft.set($any($event.target).value)"
          ></textarea>
          <button type="submit" [disabled]="!draft().trim()">返信</button>
        </form>
      </section>
      <aside class="agent">
        <h2>AIエージェント</h2>
        <ol class="turns">
          @for (turn of chat.turns()[t.id] ?? []; track $index) {
            @if (turn.by === 'agent') {
              <li><a2ui-v09-surface [surfaceId]="turn.surfaceId" /></li>
            } @else {
              <li class="mine">
                <p class="bubble">{{ turn.text }}</p>
              </li>
            }
          }
          @if (agent.thinking().has(t.id)) {
            <li class="hint">考えています…</li>
          }
        </ol>
        <form class="composer" (submit)="instruct($event, t.id)">
          <textarea
            name="instruction"
            rows="2"
            placeholder="エージェントに指示する"
            [value]="instruction()"
            (input)="instruction.set($any($event.target).value)"
          ></textarea>
          <button type="submit" [disabled]="!instruction().trim()">送信</button>
        </form>
      </aside>
    } @else {
      <p class="placeholder">問い合わせを選んでください。</p>
    }
  `,
  styles: `
    :host {
      display: grid;
      grid-template-columns: 240px minmax(0, 1fr) 380px;
      height: 100%;
    }
    .list {
      list-style: none;
      margin: 0;
      padding: 0;
      border-right: 1px solid #e5e7eb;
      overflow: auto;
    }
    .list button {
      all: unset;
      box-sizing: border-box;
      display: grid;
      grid-template-columns: 1fr auto;
      gap: 4px 8px;
      width: 100%;
      padding: 12px 16px;
      border-bottom: 1px solid #f3f4f6;
      cursor: pointer;
    }
    .list button.selected {
      background: #eef2ff;
    }
    .from {
      font-weight: 600;
      font-size: 14px;
    }
    .subject {
      grid-column: 1 / 3;
      font-size: 13px;
      color: #4b5563;
    }
    .status {
      font-size: 11px;
      padding: 1px 8px;
      border-radius: 999px;
      background: #fee2e2;
      color: #991b1b;
    }
    .status[data-status='返答待ち'] {
      background: #fef3c7;
      color: #92400e;
    }
    .status[data-status='解決済み'] {
      background: #dcfce7;
      color: #166534;
    }
    .ticket {
      display: grid;
      grid-template-rows: auto 1fr auto;
      min-height: 0;
    }
    .ticket header {
      padding: 12px 20px;
      border-bottom: 1px solid #e5e7eb;
    }
    h1 {
      font-size: 17px;
      margin: 0 0 4px;
    }
    .ticket header p {
      margin: 0;
      font-size: 13px;
      color: #6b7280;
    }
    .thread,
    .turns {
      list-style: none;
      margin: 0;
      padding: 16px 20px;
      overflow: auto;
      display: flex;
      flex-direction: column;
      gap: 14px;
    }
    .who {
      margin: 0 0 4px;
      font-size: 12px;
      color: #6b7280;
    }
    .bubble {
      margin: 0;
      padding: 10px 14px;
      border-radius: 12px;
      line-height: 1.6;
      white-space: pre-wrap;
      background: #f3f4f6;
    }
    .thread .staff {
      align-self: flex-end;
      max-width: 85%;
    }
    .thread .staff .bubble {
      background: #e0e7ff;
    }
    .composer {
      display: flex;
      gap: 8px;
      padding: 10px 20px;
      border-top: 1px solid #e5e7eb;
    }
    .composer textarea {
      flex: 1;
      padding: 8px 10px;
      border: 1px solid #d1d5db;
      border-radius: 8px;
      font: inherit;
      resize: none;
    }
    .composer button {
      padding: 8px 14px;
      border: 0;
      border-radius: 8px;
      background: #4f46e5;
      color: white;
      font: inherit;
      cursor: pointer;
    }
    .composer button:disabled {
      background: #c7d2fe;
      cursor: default;
    }
    .agent {
      display: grid;
      grid-template-rows: auto 1fr auto;
      min-height: 0;
      border-left: 1px solid #e5e7eb;
      background: #fafafa;
    }
    .agent h2 {
      font-size: 14px;
      margin: 0;
      padding: 14px 16px;
      border-bottom: 1px solid #e5e7eb;
    }
    .turns {
      padding: 12px;
    }
    .mine {
      align-self: flex-end;
    }
    .mine .bubble {
      background: #4f46e5;
      color: white;
    }
    .hint,
    .placeholder {
      color: #6b7280;
      font-size: 13px;
    }
    .placeholder {
      padding: 20px 24px;
      margin: 0;
    }
  `,
})
export class Inbox {
  private readonly desk = inject(Desk);
  protected readonly chat = inject(AgentChat);
  protected readonly agent = inject(GeminiAgent);
  protected readonly tickets = this.desk.tickets;
  protected readonly selectedId = signal<string | undefined>(undefined);
  protected readonly ticket = computed(() =>
    this.tickets().find((t) => t.id === this.selectedId()),
  );
  protected readonly draft = signal('');
  protected readonly instruction = signal('');

  open(id: string) {
    this.selectedId.set(id);
    void this.agent.open(id);
  }

  send(event: SubmitEvent, id: string) {
    event.preventDefault();
    const trimmed = this.draft().trim();
    if (!trimmed) return;
    this.desk.reply(id, trimmed);
    this.draft.set('');
  }

  instruct(event: SubmitEvent, id: string) {
    event.preventDefault();
    const trimmed = this.instruction().trim();
    if (!trimmed) return;
    void this.agent.instruct(id, trimmed);
    this.instruction.set('');
  }
}
