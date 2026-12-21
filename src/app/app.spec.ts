import { TestBed } from '@angular/core/testing';
import { App } from './app';

describe('App', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [App],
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

  it('should append a staff reply and update status when replying', async () => {
    const fixture = TestBed.createComponent(App);
    await fixture.whenStable();
    const el = fixture.nativeElement as HTMLElement;

    const firstTicket = el.querySelector('.list li button') as HTMLButtonElement;
    firstTicket.click();
    await fixture.whenStable();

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
