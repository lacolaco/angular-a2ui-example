import { inject, Injectable } from '@angular/core';
import { A2uiRendererService } from '@a2ui/angular';
import { AgentChat } from './agent-chat';
import { SUPPORT_CATALOG_ID } from './customer-card';
import { Desk, Status } from './desk';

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

const updateDataModel = (surfaceId: string, path: string, value: unknown): Msg => ({
  version: VERSION,
  updateDataModel: { surfaceId, path, value },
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

const button = (id: string, label: string, extra: ComponentDef): ComponentDef[] => [
  { id, component: 'Button', variant: 'primary', child: `${id}_label`, ...extra },
  { id: `${id}_label`, component: 'Text', text: label },
];

const replyField = (id = 'reply'): ComponentDef => ({
  id,
  component: 'TextField',
  label: '顧客への返信',
  variant: 'longText',
  value: { '@path': '/reply' },
});

@Injectable({ providedIn: 'root' })
export class CannedAgent {
  private readonly renderer = inject(A2uiRendererService);
  private readonly chat = inject(AgentChat);
  private readonly desk = inject(Desk);
  private surfaceCount = 0;

  private nextSurfaceId(ticketId: string): string {
    return `${ticketId}-${++this.surfaceCount}`;
  }

  private deliver(ticketId: string, ...messages: Msg[]) {
    this.renderer.processMessages(messages);
    for (const m of messages) {
      const created = m['createSurface'] as { surfaceId: string } | undefined;
      if (created) {
        this.chat.addTurn(ticketId, { by: 'agent', surfaceId: created.surfaceId });
      }
    }
  }

  async open(ticketId: string) {
    if (this.chat.hasSession(ticketId)) return;
    this.chat.startSession(ticketId);
    await wait(400);

    const surfaceId = this.nextSurfaceId(ticketId);
    const send = (...m: Msg[]) => this.deliver(ticketId, ...m);

    switch (ticketId) {
      case 'billing':
        return send(
          createSurface(surfaceId),
          updateComponents(surfaceId, [
            ...card(['header', 'found', 'amount', 'seats', 'reply', 'submit']),
            ...header('payment', '二重請求と席数の変更'),
            {
              id: 'found',
              component: 'Text',
              text: '12月1日に48,000円の請求が2件 (in_8823, in_8824) あります。',
            },
            {
              id: 'amount',
              component: 'TextField',
              label: '返金額 (円)',
              variant: 'number',
              value: { '@path': '/amount' },
            },
            {
              id: 'seats',
              component: 'TextField',
              label: '1月1日からの席数',
              variant: 'number',
              value: { '@path': '/seats' },
            },
            replyField(),
            ...button('submit', '実行して返信する', {
              '@checks': [
                {
                  condition: { '@call': 'required', args: { value: { '@path': '/amount' } } },
                  message: '返金額を入力してください。',
                },
              ],
              action: {
                event: {
                  name: 'refund_and_change_seats',
                  userMessage: '返金と席数の変更を実行して、返信して。',
                  context: {
                    invoiceId: 'in_8824',
                    amount: { '@path': '/amount' },
                    seats: { '@path': '/seats' },
                    reply: { '@path': '/reply' },
                  },
                },
              },
            }),
          ]),
          updateDataModel(surfaceId, '/', {
            amount: '48000',
            seats: '17',
            reply: '山田様\n重複していた請求 (48,000円) を返金し、1月1日から席数を17に変更しました。',
          }),
        );
      case 'address':
        return send(
          createSurface(surfaceId),
          updateComponents(surfaceId, [
            ...card(['header', 'found', 'reply', 'submit']),
            ...header('warning', '情報が足りません'),
            {
              id: 'found',
              component: 'Text',
              text: '新しい宛名と、変更を適用する請求月が書かれていないので、確認の返信を用意しました。',
            },
            replyField(),
            ...button('submit', '返信する', {
              action: {
                event: {
                  name: 'ask_customer',
                  userMessage: 'この内容で返信して。',
                  context: { reply: { '@path': '/reply' } },
                },
              },
            }),
          ]),
          updateDataModel(surfaceId, '/', {
            reply: '鈴木様\n請求書の宛名を変更いたしますので、新しい宛名と、変更を適用する請求月をお知らせください。',
          }),
        );
      case 'demo':
        return send(
          createSurface(surfaceId),
          updateComponents(surfaceId, [
            ...card(['customer', 'header', 'slot', 'trial', 'reply', 'submit']),
            {
              id: 'customer',
              '@catalogId': SUPPORT_CATALOG_ID,
              component: 'CustomerCard',
              name: '田中 一郎',
              company: 'サンプルデザイン',
              plan: 'Trial',
              seats: 8,
            },
            ...header('event', 'デモとトライアルの延長'),
            {
              id: 'slot',
              component: 'ChoicePicker',
              label: 'デモの日時',
              options: [
                { label: '12月29日(火) 14:00〜15:00', value: '12月29日(火) 14:00〜15:00' },
                { label: '12月30日(水) 15:30〜16:30', value: '12月30日(水) 15:30〜16:30' },
              ],
              value: { '@path': '/slot' },
            },
            {
              id: 'trial',
              component: 'DateTimeInput',
              label: 'トライアルの終了日',
              enableDate: true,
              value: { '@path': '/trialEnd' },
            },
            replyField(),
            ...button('submit', '実行して返信する', {
              '@checks': [
                {
                  condition: { '@call': 'required', args: { value: { '@path': '/slot' } } },
                  message: 'デモの日時を選んでください。',
                },
                {
                  condition: { '@call': 'required', args: { value: { '@path': '/trialEnd' } } },
                  message: 'トライアルの終了日を入力してください。',
                },
              ],
              action: {
                event: {
                  name: 'schedule_demo',
                  userMessage: 'デモの招待とトライアルの延長を実行して、返信して。',
                  context: {
                    slot: { '@path': '/slot' },
                    trialEnd: { '@path': '/trialEnd' },
                    reply: { '@path': '/reply' },
                  },
                },
              },
            }),
          ]),
          updateDataModel(surfaceId, '/', {
            slot: [],
            trialEnd: '2027-01-23',
            reply: '田中様\nデモの招待をお送りしました。トライアルは1月23日まで延長しました。',
          }),
        );
    }
  }

  async send(message: Msg) {
    const action = message['action'] as {
      name: string;
      surfaceId: string;
      userMessage?: string;
      context: Record<string, unknown>;
    };
    const ticketId = action.surfaceId.replace(/-\d+$/, '');
    if (action.userMessage) {
      this.chat.addTurn(ticketId, { by: 'staff', text: action.userMessage });
    }
    await wait(600);

    const context = action.context;
    const surfaceId = this.nextSurfaceId(ticketId);
    const done = (title: string, detail: string, status: Status) => {
      this.desk.reply(ticketId, String(context['reply']), status);
      this.deliver(
        ticketId,
        createSurface(surfaceId),
        updateComponents(surfaceId, [
          ...card(['done_row', 'done_detail']),
          { id: 'done_row', component: 'Row', align: 'center', children: ['done_icon', 'done_title'] },
          { id: 'done_icon', component: 'Icon', name: 'check' },
          { id: 'done_title', component: 'Text', text: `**${title}**` },
          { id: 'done_detail', component: 'Text', text: detail },
        ]),
      );
    };

    if (action.name === 'refund_and_change_seats') {
      return done(
        '実行しました',
        `請求 ${context['invoiceId']} の${Number(context['amount']).toLocaleString('ja-JP')}円を返金し、1月1日からの席数を${context['seats']}に変更しました。顧客に返信し、解決済みにしました。`,
        '解決済み',
      );
    }
    if (action.name === 'ask_customer') {
      return done('返信しました', '顧客の返答を待つ状態にしました。', '返答待ち');
    }
    if (action.name === 'schedule_demo') {
      const [, month, day] = String(context['trialEnd']).split('-').map(Number);
      return done(
        '実行しました',
        `${(context['slot'] as string[])[0]} のデモの招待を送り、トライアルを${month}月${day}日まで延長しました。顧客に返信し、解決済みにしました。`,
        '解決済み',
      );
    }
  }
}
