import { inject, Injectable } from '@angular/core';
import { A2uiRendererService } from '@a2ui/angular';
import { AgentChat } from './agent-chat';

const BASIC_CATALOG_ID = 'https://a2ui.org/specification/v1_0/catalogs/basic/catalog.json';
const VERSION = '1.0';

type Msg = Record<string, unknown>;
type ComponentDef = Record<string, unknown>;

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

const createSurface = (surfaceId: string): Msg => ({
  version: VERSION,
  createSurface: { surfaceId, catalogId: BASIC_CATALOG_ID },
});

const updateComponents = (surfaceId: string, components: ComponentDef[]): Msg => ({
  version: VERSION,
  updateComponents: { surfaceId, components },
});

const header = (icon: string, title: string): ComponentDef[] => [
  { id: 'header', component: 'Row', align: 'center', children: ['header_icon', 'header_title'] },
  { id: 'header_icon', component: 'Icon', name: icon },
  { id: 'header_title', component: 'Text', text: `**${title}**` },
];

const card = (children: string[]): ComponentDef[] => [
  { id: 'root', component: 'Card', child: 'col' },
  { id: 'col', component: 'Column', children },
];

const row = (id: string, icon: string, label: string, value: string): ComponentDef[] => [
  { id, component: 'Row', align: 'center', justify: 'spaceBetween', children: [`${id}_left`, `${id}_value`] },
  { id: `${id}_left`, component: 'Row', align: 'center', children: [`${id}_icon`, `${id}_label`] },
  { id: `${id}_icon`, component: 'Icon', name: icon },
  { id: `${id}_label`, component: 'Text', text: label },
  { id: `${id}_value`, component: 'Text', text: `**${value}**` },
];

const slot = (id: string, date: string, time: string): ComponentDef[] => [
  { id, component: 'Card', child: `${id}_col` },
  { id: `${id}_col`, component: 'Column', children: [`${id}_date`, `${id}_time`] },
  { id: `${id}_date`, component: 'Text', text: `**${date}**` },
  { id: `${id}_time`, component: 'Text', text: time },
];

@Injectable({ providedIn: 'root' })
export class CannedAgent {
  private readonly renderer = inject(A2uiRendererService);
  private readonly chat = inject(AgentChat);

  private deliver(ticketId: string, ...messages: Msg[]) {
    this.renderer.processMessages(messages);
    for (const m of messages) {
      const created = m['createSurface'] as { surfaceId: string } | undefined;
      if (created) {
        this.chat.addTurn(ticketId, { surfaceId: created.surfaceId });
      }
    }
  }

  async open(ticketId: string) {
    if (this.chat.hasSession(ticketId)) return;
    this.chat.startSession(ticketId);
    await wait(400);

    const surfaceId = `${ticketId}-1`;
    const send = (...m: Msg[]) => this.deliver(ticketId, ...m);

    switch (ticketId) {
      case 'billing':
        return send(
          createSurface(surfaceId),
          updateComponents(surfaceId, [
            ...card(['header', 'charges_title', 'charge1', 'charge2', 'divider', 'ops_title', 'op_refund', 'op_seats']),
            ...header('payment', '二重請求と席数の変更'),
            { id: 'charges_title', component: 'Text', variant: 'caption', text: '12月の請求' },
            ...row('charge1', 'error', 'in_8823 · 12月1日', '48,000円'),
            ...row('charge2', 'error', 'in_8824 · 12月1日', '48,000円'),
            { id: 'divider', component: 'Divider' },
            { id: 'ops_title', component: 'Text', variant: 'caption', text: '対応案' },
            ...row('op_refund', 'refresh', '重複分を返金', '48,000円'),
            ...row('op_seats', 'person', '1月1日からの席数', '20 → 17'),
          ]),
        );
      case 'address':
        return send(
          createSurface(surfaceId),
          updateComponents(surfaceId, [
            ...card(['header', 'missing_title', 'missing1', 'missing2', 'divider', 'question']),
            ...header('help', '確認が必要です'),
            { id: 'missing_title', component: 'Text', variant: 'caption', text: '問い合わせに書かれていない情報' },
            ...row('missing1', 'warning', '新しい宛名', '不明'),
            ...row('missing2', 'warning', '変更を適用する請求月', '不明'),
            { id: 'divider', component: 'Divider' },
            {
              id: 'question',
              component: 'Text',
              text: '「新しい宛名と、変更を適用する請求月をお知らせください。」と顧客に尋ねることを提案します。',
            },
          ]),
        );
      case 'demo':
        return send(
          createSurface(surfaceId),
          updateComponents(surfaceId, [
            ...card(['header', 'slots_title', 'slots', 'divider', 'trial']),
            ...header('event', 'デモとトライアルの延長'),
            { id: 'slots_title', component: 'Text', variant: 'caption', text: '希望 (火曜か水曜の午後) に合う空き' },
            { id: 'slots', component: 'Row', children: ['slot1', 'slot2'] },
            ...slot('slot1', '12月29日(火)', '14:00〜15:00'),
            ...slot('slot2', '12月30日(水)', '15:30〜16:30'),
            { id: 'divider', component: 'Divider' },
            ...row('trial', 'calendarToday', 'トライアルの終了日', '1月9日 → 1月23日'),
          ]),
        );
    }
  }
}
