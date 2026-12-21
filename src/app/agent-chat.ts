import { Service, signal } from '@angular/core';

export type Turn = { surfaceId: string };

@Service()
export class AgentChat {
  readonly turns = signal<Record<string, Turn[]>>({});

  addTurn(ticketId: string, turn: Turn) {
    this.turns.update((all) => ({
      ...all,
      [ticketId]: [...(all[ticketId] ?? []), turn],
    }));
  }
}
