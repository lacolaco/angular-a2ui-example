import { Injectable, signal } from '@angular/core';

export type Turn = { surfaceId: string };

@Injectable({ providedIn: 'root' })
export class AgentChat {
  readonly turns = signal<Record<string, Turn[]>>({});

  addTurn(ticketId: string, turn: Turn) {
    this.turns.update((all) => ({
      ...all,
      [ticketId]: [...(all[ticketId] ?? []), turn],
    }));
  }
}
