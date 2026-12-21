export interface Inquiry {
  id: string;
  from: string;
  company: string;
  subject: string;
  body: string;
  receivedAt: string;
}

export const INQUIRIES: Inquiry[] = [
  {
    id: 'billing',
    from: '山田 太郎',
    company: '株式会社サンプル物流',
    subject: '二重請求の返金と、席数の変更について',
    body: '12月1日に、利用料48,000円が2回請求されていました。重複分の返金をお願いします。あと、来月から3名退職するので、席を20から17に減らしたいです。',
    receivedAt: '12月21日 10:42',
  },
  {
    id: 'address',
    from: '鈴木 花子',
    company: 'サンプル歯科クリニック',
    subject: '請求書の宛名を変更したいです',
    body: '請求書の宛名を変更したいです。手続きをお願いできますか。',
    receivedAt: '12月21日 09:15',
  },
  {
    id: 'demo',
    from: '田中 一郎',
    company: 'サンプルデザイン',
    subject: 'デモとトライアル延長のお願い',
    body: '来週、チーム向けにデモをお願いできますか。火曜か水曜の午後だと助かります。あわせて、社内の検討が年明けまでかかるので、トライアルを延長できないでしょうか。',
    receivedAt: '12月20日 17:03',
  },
];
