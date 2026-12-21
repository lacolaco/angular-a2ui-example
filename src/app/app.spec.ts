import { TestBed } from '@angular/core/testing';
import { App } from './app';
import { appConfig } from './app.config';

describe('App', () => {
  afterEach(() => vi.restoreAllMocks());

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

  it('should send the inquiry to the agent and show its card', async () => {
    const fetch = vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      Response.json({
        messages: [
          {
            version: '1.0',
            createSurface: {
              surfaceId: 'billing-1',
              catalogId: 'https://a2ui.org/specification/v1_0/catalogs/basic/catalog.json',
              components: [{ id: 'root', component: 'Text', text: '要約' }],
            },
          },
        ],
      }),
    );
    const fixture = TestBed.createComponent(App);
    await fixture.whenStable();
    const el = fixture.nativeElement as HTMLElement;

    (el.querySelector('.list li button') as HTMLButtonElement).click();
    await vi.waitFor(() => expect(el.querySelector('aside.agent a2ui-v09-surface')).toBeTruthy());

    const [url, init] = fetch.mock.calls[0];
    expect(url).toBe('/api/agent');
    expect(JSON.parse(String(init?.body))).toMatchObject({ ticketId: 'billing', text: expect.stringContaining('48,000円') });
  });

  it('should append a staff reply and update status', async () => {
    vi.spyOn(globalThis, 'fetch').mockReturnValue(new Promise(() => {}));
    const fixture = TestBed.createComponent(App);
    await fixture.whenStable();
    const el = fixture.nativeElement as HTMLElement;

    (el.querySelector('.list li button') as HTMLButtonElement).click();
    await fixture.whenStable();
    expect(el.querySelector('aside.agent .hint')?.textContent).toContain('考えています…');

    const textarea = el.querySelector('.ticket .composer textarea') as HTMLTextAreaElement;
    textarea.value = '確認いたします。';
    textarea.dispatchEvent(new Event('input'));
    await fixture.whenStable();

    const form = el.querySelector('.ticket .composer') as HTMLFormElement;
    form.dispatchEvent(new Event('submit'));
    await fixture.whenStable();

    expect(el.querySelectorAll('.thread li').length).toBe(2);
    expect(el.querySelector('.ticket .status')?.textContent?.trim()).toBe('返答待ち');
  });
});
