import { Service, signal } from '@angular/core';

export type Turn = { surfaceId: string };

@Service()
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
