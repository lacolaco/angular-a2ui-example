import { Injectable, signal } from '@angular/core';
import { INQUIRIES, Inquiry } from './inquiries';

export type Status = '未対応' | '返答待ち' | '解決済み';

export interface Message {
  from: 'customer' | 'staff';
  text: string;
  at: string;
}

export interface Ticket extends Inquiry {
  status: Status;
  thread: Message[];
}

const initial = (): Ticket[] =>
  INQUIRIES.map((i) => ({
    ...i,
    status: '未対応',
    thread: [{ from: 'customer', text: i.body, at: i.receivedAt }],
  }));

@Injectable({ providedIn: 'root' })
export class Desk {
  readonly tickets = signal<Ticket[]>(initial());

  reply(id: string, text: string, status: Status = '返答待ち') {
    this.update(id, (t) => ({
      ...t,
      status,
      thread: [...t.thread, { from: 'staff', text, at: '12月21日 11:05' }],
    }));
  }

  private update(id: string, fn: (t: Ticket) => Ticket) {
    this.tickets.update((list) => list.map((t) => (t.id === id ? fn(t) : t)));
  }
}
