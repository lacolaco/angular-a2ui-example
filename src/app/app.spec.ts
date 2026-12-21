import { TestBed } from '@angular/core/testing';
import { App } from './app';
import { appConfig } from './app.config';

describe('App', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [App],
      providers: [...appConfig.providers],
    }).compileComponents();
  });

  it('should create the app', () => {
    const fixture = TestBed.createComponent(App);
    expect(fixture.componentInstance).toBeTruthy();
  });

  it('should render the support desk and ticket list', async () => {
    const fixture = TestBed.createComponent(App);
    await fixture.whenStable();
    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelector('header')?.textContent).toContain('サポートデスク');
    const items = el.querySelectorAll('.list li button');
    expect(items.length).toBe(3);
  });

  it('should append a staff reply, update status, and show the AI agent panel', async () => {
    const fixture = TestBed.createComponent(App);
    await fixture.whenStable();
    const el = fixture.nativeElement as HTMLElement;

    const firstTicket = el.querySelector('.list li button') as HTMLButtonElement;
    firstTicket.click();
    await fixture.whenStable();

    expect(el.querySelector('aside.agent h2')?.textContent).toContain('AIエージェント');
    expect(el.querySelector('aside.agent .hint')?.textContent).toContain('まだメッセージはありません。');

    const textarea = el.querySelector('.composer textarea') as HTMLTextAreaElement;
    textarea.value = '確認いたします。';
    textarea.dispatchEvent(new Event('input'));
    await fixture.whenStable();

    const form = el.querySelector('.composer') as HTMLFormElement;
    form.dispatchEvent(new Event('submit'));
    await fixture.whenStable();

    expect(el.querySelectorAll('.thread li').length).toBe(2);
    expect(el.querySelector('.ticket .status')?.textContent?.trim()).toBe('返答待ち');
  });
});
