import { Injectable, signal } from '@angular/core';

export type Turn =
  | { by: 'agent'; surfaceId: string }
  | { by: 'staff'; text: string };

@Injectable({ providedIn: 'root' })
export class AgentChat {
  readonly turns = signal<Record<string, Turn[]>>({});

  hasSession(ticketId: string): boolean {
    return ticketId in this.turns();
  }

  startSession(ticketId: string) {
    if (this.hasSession(ticketId)) return;
    this.turns.update((all) => ({ ...all, [ticketId]: [] }));
  }

  addTurn(ticketId: string, turn: Turn) {
    this.turns.update((all) => ({
      ...all,
      [ticketId]: [...(all[ticketId] ?? []), turn],
    }));
  }
}
