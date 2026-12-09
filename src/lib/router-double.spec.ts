/**
 * The claim is "one URL, and everything a component reads about the router derives from it", so the
 * specs read `url`, `routerState` and `events` after every move, and drive the double through a
 * real `TestBed` rather than calling the factory — an Angular provider that only works outside DI
 * is not a provider.
 */
import { Component, Injector, VERSION, computed, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { TestBed } from '@angular/core/testing';
import {
  ActivatedRoute,
  type Navigation,
  NavigationCancel,
  NavigationCancellationCode,
  NavigationEnd,
  NavigationError,
  NavigationSkipped,
  NavigationStart,
  Router,
  RouterLink,
  RouterLinkActive,
  Scroll,
  provideRouter,
} from '@angular/router';
import { filter, map, skip } from 'rxjs';
import { beforeAll, describe, expect, it } from 'vitest';

import { provideAutoSpy } from '../angular';
import { provideActivatedRoute } from './angular-router';
import { mockReadonlyProp } from './prop-mock';
import { collectRouterEvents, createRouterDouble, injectRouterDouble, provideRouterDouble } from './router-double';
import { NAVIGATION_END_CHECKOUT, REPORT_MAP_OUTLETS, SCROLL_ORIGIN } from './router-double.mock';
import { registerSignalMatchers } from './signal-matchers';

beforeAll(() => {
  registerSignalMatchers();
});

@Component({
  selector: 'vas-nav',
  standalone: true,
  template: `<span>{{ arrived() }} from {{ router.url }}</span>`,
})
class NavComponent {
  readonly router = inject(Router);
  readonly arrived = toSignal(
    this.router.events.pipe(
      filter((event): event is NavigationEnd => event instanceof NavigationEnd),
      map((event) => event.urlAfterRedirects),
    ),
    { initialValue: 'nowhere' },
  );

  checkout(): Promise<boolean> {
    return this.router.navigate(['/checkout'], { queryParams: { step: '1' } });
  }
}

@Component({
  selector: 'vas-own-router',
  standalone: true,
  template: '',
  providers: [provideRouterDouble({ url: '/own' })],
})
class OwnRouterComponent {}

@Component({
  selector: 'vas-linked',
  standalone: true,
  imports: [RouterLink],
  template: `<a [routerLink]="['reviews']" [queryParams]="{ page: '2' }">reviews</a>`,
})
class LinkedComponent {}

@Component({
  standalone: true,
  imports: [RouterLink, RouterLinkActive],
  template: `<a routerLink="/products" routerLinkActive="active">products</a>`,
})
class ActiveLinkComponent {}

describe('the navigation state RouterLinkActive reads', () => {
  it('starts navigated, matching the NavigationEnd replayed by events', () => {
    expect(createRouterDouble().router.navigated).toBe(true);
  });

  it('can start before initial navigation and updates before delivering NavigationEnd', async () => {
    const double = createRouterDouble({ navigated: false });
    const seen: boolean[] = [];
    double.router.events.subscribe(() => seen.push(double.router.navigated));

    expect(double.router.navigated).toBe(false);
    await double.emitNavigation(new NavigationStart(2, '/products'));
    await double.emitNavigation(new NavigationEnd(2, '/products', '/products'));

    expect(seen).toEqual([false, true]);
  });

  it.each([
    [NavigationCancellationCode.Redirect, false],
    [NavigationCancellationCode.SupersededByNewNavigation, false],
    [NavigationCancellationCode.GuardRejected, true],
    [NavigationCancellationCode.NoDataFromResolver, true],
    [undefined, true],
  ])('matches Angular when cancellation code is %s', async (code, expected) => {
    const double = createRouterDouble({ navigated: false });

    await double.emitNavigation(new NavigationCancel(2, '/products', 'cancelled', code));

    expect(double.router.navigated).toBe(expected);
  });

  it('leaves failed and skipped initial navigations pending', async () => {
    const double = createRouterDouble({ navigated: false });

    await double.emitNavigation(new NavigationError(2, '/products', new Error('failed')));
    await double.emitNavigation(new NavigationSkipped(3, '/products', 'skipped'));

    expect(double.router.navigated).toBe(false);
  });

  /* eslint-disable @typescript-eslint/no-deprecated -- Angular 20 RouterLinkActive calls this legacy method; verify its boolean and options overloads while that peer remains supported. */
  it('compares paths, query parameters and fragments with Angular match options', () => {
    const { router, setUrl } = createRouterDouble({ url: '/products/7?tab=reviews#details' });

    expect(router.isActive('/products', false)).toBe(true);
    expect(router.isActive('/products', true)).toBe(false);
    expect(router.isActive(router.parseUrl('/products/7?tab=reviews#other'), true)).toBe(true);
    expect(router.isActive('/products/7?tab=reviews#other', { fragment: 'exact' })).toBe(false);

    setUrl('/checkout');

    expect(router.isActive('/products', false)).toBe(false);
    expect(router.isActive('/checkout', true)).toBe(true);
  });
  /* eslint-enable @typescript-eslint/no-deprecated */

  it('keeps the last successful navigation through a failure and updates it before NavigationEnd', async () => {
    const double = createRouterDouble({ navigated: false });
    const seen: (string | undefined)[] = [];
    double.router.events.subscribe(() => seen.push(double.router.lastSuccessfulNavigation()?.finalUrl?.toString()));

    expect(double.router.lastSuccessfulNavigation).toHaveSignalValue(null);
    double.setCurrentNavigation({ id: 2, extras: { state: { from: 'card' } } });
    await double.emitNavigation(new NavigationEnd(2, '/products', '/products/7'));
    await double.emitNavigation(new NavigationError(3, '/broken', new Error('failed')));

    expect(seen).toEqual(['/products/7', '/products/7']);
    expect(double.router.lastSuccessfulNavigation()?.extras.state).toEqual({ from: 'card' });

    double.setUrl('/checkout');

    expect(double.router.lastSuccessfulNavigation()?.finalUrl?.toString()).toBe('/checkout');
    expect(double.router.navigated).toBe(true);
  });

  it('starts with no events before initial navigation and records the first real event', async () => {
    const double = createRouterDouble({ navigated: false });
    const recording = collectRouterEvents(double.router.events);

    recording.expect([]);
    expect(double.router.lastSuccessfulNavigation).toHaveSignalValue(null);

    await double.emitNavigation(new NavigationStart(2, '/products'));
    await double.emitNavigation(new NavigationEnd(2, '/products', '/products'));

    recording.expect([
      [NavigationStart, '/products'],
      [NavigationEnd, '/products'],
    ]);
    const later = collectRouterEvents(double.router.events);
    later.expect([]);
    await double.emitNavigation('/checkout');
    later.expect([[NavigationEnd, '/checkout']]);
  });

  it('exposes the navigation value directly on Angular 20, including the initial null', async () => {
    const restoreVersion = mockReadonlyProp(VERSION, 'major', '20');

    try {
      const double = createRouterDouble({ navigated: false });
      expect(double.router.lastSuccessfulNavigation).toBeNull();

      await double.emitNavigation('/products');

      expect(double.router.lastSuccessfulNavigation).toMatchObject({ finalUrl: double.router.parseUrl('/products') });

      double.setUrl('/checkout');

      expect(double.router.lastSuccessfulNavigation).toMatchObject({ finalUrl: double.router.parseUrl('/checkout') });
    } finally {
      restoreVersion();
    }
  });

  it('renders real RouterLinkActive and follows the double to another URL', async () => {
    TestBed.configureTestingModule({
      imports: [ActiveLinkComponent],
      providers: [provideRouterDouble({ url: '/products/7' }), provideActivatedRoute()],
    });
    const fixture = TestBed.createComponent(ActiveLinkComponent);
    fixture.detectChanges();
    await fixture.whenStable();
    const anchor: HTMLAnchorElement = fixture.nativeElement.querySelector('a');

    expect(anchor.classList.contains('active')).toBe(true);

    await injectRouterDouble().emitNavigation('/checkout');
    fixture.detectChanges();
    await fixture.whenStable();

    expect(anchor.classList.contains('active')).toBe(false);
  });
});

describe('createRouterDouble — where the router starts', () => {
  it('stands at the root until the spec moves it', () => {
    const { router } = createRouterDouble();

    expect(router.url).toBe('/');
    expect(router.routerState.snapshot.url).toBe('/');
  });

  it('serializes the URL it was given the way the router reports its own', () => {
    expect(createRouterDouble({ url: 'products/7?tab=reviews#specs' }).router.url).toBe('/products/7?tab=reviews#specs');
  });

  it('hands the root route the query parameters and the fragment of that URL', () => {
    const { router } = createRouterDouble({ url: '/products/7?tab=reviews#specs' });

    expect(router.routerState.root.snapshot.queryParams).toEqual({ tab: 'reviews' });
    expect(router.routerState.root.snapshot.fragment).toBe('specs');
    expect(router.routerState.root.snapshot.url).toEqual([]);
  });

  it('hands the root the routes a page has open, for code that walks the outlets', () => {
    const { router, setUrl } = createRouterDouble({
      url: '/cards/7',
      children: [{ routeConfig: { path: 'cards' }, children: [{ outlet: 'report' }, { outlet: 'map' }] }],
    });
    const outlets = (): string[] => (router.routerState.root.children[0]?.children ?? []).map((child) => child.outlet);

    expect(outlets()).toEqual(REPORT_MAP_OUTLETS);
    expect(router.routerState.root.firstChild?.routeConfig?.path).toBe('cards');
    expect(router.routerState.snapshot.root.children[0]?.children.map((child) => child.outlet)).toEqual(REPORT_MAP_OUTLETS);

    setUrl('/cards/8?tab=a');

    expect(outlets()).toEqual(REPORT_MAP_OUTLETS);
    expect(router.routerState.snapshot.root.queryParams).toEqual({ tab: 'a' });
    expect(router.routerState.snapshot.root.children).toHaveLength(1);
  });

  it('starts its events at the NavigationEnd that put it there', () => {
    const { router } = createRouterDouble({ url: '/products/7' });
    const seen: NavigationEnd[] = [];

    router.events.subscribe((event) => seen.push(event as NavigationEnd));

    expect(seen).toHaveLength(1);
    expect(seen[0]).toBeInstanceOf(NavigationEnd);
    expect(seen[0]?.urlAfterRedirects).toBe('/products/7');
  });
});

describe('setUrl', () => {
  it('moves the URL, the router state and the root route together', () => {
    const double = createRouterDouble();

    double.setUrl('/products/7?tab=reviews');

    expect(double.router.url).toBe('/products/7?tab=reviews');
    expect(double.router.routerState.snapshot.url).toBe('/products/7?tab=reviews');
    expect(double.router.routerState.root.snapshot.queryParams).toEqual({ tab: 'reviews' });
  });

  it('replaces the router state snapshot, as a navigation does', () => {
    const double = createRouterDouble();
    const before = double.router.routerState.snapshot;

    double.setUrl('/products/7');

    expect(double.router.routerState.snapshot).not.toBe(before);
    expect(double.router.routerState.snapshot).toBe(double.router.routerState.snapshot);
    expect(before.url).toBe('/');
  });

  it('says nothing on events: moving the URL is not a navigation', () => {
    const double = createRouterDouble();
    const seen: string[] = [];

    double.router.events.subscribe((event) => seen.push(event.toString()));
    double.setUrl('/products/7');

    expect(seen).toHaveLength(1);
  });
});

describe('emitNavigation', () => {
  it('builds the NavigationEnd for the URL it is given, and moves the URL with it', () => {
    const double = createRouterDouble();
    const seen: NavigationEnd[] = [];

    double.router.events.subscribe((event) => seen.push(event as NavigationEnd));
    double.emitNavigation('/products/8');

    expect(double.router.url).toBe('/products/8');
    expect(seen).toHaveLength(2);
    expect(seen[1]?.id).toBe(2);
    expect(seen[1]?.url).toBe('/products/8');
  });

  it('re-announces the current URL when given nothing', () => {
    const double = createRouterDouble({ url: '/products/7' });
    const seen: NavigationEnd[] = [];

    double.router.events.subscribe((event) => seen.push(event as NavigationEnd));
    double.emitNavigation();

    expect(seen[1]?.urlAfterRedirects).toBe('/products/7');
    expect(double.router.url).toBe('/products/7');
  });

  it('takes a NavigationEnd built by hand and follows its redirected URL', () => {
    const double = createRouterDouble();

    double.emitNavigation(new NavigationEnd(42, '/login?from=/admin', '/login'));

    expect(double.router.url).toBe('/login');
    expect(double.router.routerState.snapshot.url).toBe('/login');
  });

  it('passes any other event through without moving the URL', () => {
    const double = createRouterDouble({ url: '/products/7' });
    const seen: unknown[] = [];

    double.router.events.subscribe((event) => seen.push(event));
    double.emitNavigation(new NavigationStart(2, '/checkout'));

    expect(seen[1]).toBeInstanceOf(NavigationStart);
    expect(double.router.url).toBe('/products/7');
  });

  it('is still there for a subscriber that arrives afterwards', () => {
    const double = createRouterDouble();

    double.emitNavigation('/products/8');

    const seen: NavigationEnd[] = [];

    double.router.events.subscribe((event) => seen.push(event as NavigationEnd));

    expect(seen).toHaveLength(1);
    expect(seen[0]?.urlAfterRedirects).toBe('/products/8');
  });

  it('resolves once the terminal event is out and the navigation it ended is cleared', async () => {
    const { router, emitNavigation, setCurrentNavigation } = createRouterDouble();

    setCurrentNavigation({ extras: { state: { from: 'the card' } } });

    await emitNavigation('/checkout');

    expect(router.url).toBe('/checkout');
    expect(router.currentNavigation).toHaveSignalValue(null);
  });

  it('resolves for an event that ends no navigation too, with the state it left', async () => {
    const { router, emitNavigation } = createRouterDouble();

    await emitNavigation(new NavigationStart(3, '/checkout'));

    expect(router.currentNavigation()?.id).toBe(3);
    expect(router.url).toBe('/');
  });

  it('is ignorable, the way every caller of the fire-and-forget original called it', () => {
    const { router, emitNavigation } = createRouterDouble();

    emitNavigation('/products/8');

    expect(router.url).toBe('/products/8');
  });
});

describe('collectRouterEvents', () => {
  it('starts the recording empty: where the router stands is not something it emitted', async () => {
    const { router, emitNavigation } = createRouterDouble({ url: '/products/7' });
    const events = collectRouterEvents(router.events);

    expect(events.events).toEqual([]);

    await emitNavigation('/products/8');

    events.expect([[NavigationEnd, '/products/8']]);
  });

  it('asserts the class of every event and the URL it carries', async () => {
    const { router, emitNavigation } = createRouterDouble();
    const events = collectRouterEvents(router.events);

    await emitNavigation(new NavigationStart(2, '/checkout'));
    await emitNavigation(new NavigationEnd(2, '/checkout', '/checkout'));
    emitNavigation(new Scroll(new NavigationEnd(2, '/checkout', '/checkout'), SCROLL_ORIGIN, null));

    events.expect([[NavigationStart, '/checkout'], NAVIGATION_END_CHECKOUT, [Scroll]]);
  });

  it('names a recording that disagrees with the expectation', async () => {
    const { router, emitNavigation } = createRouterDouble();
    const events = collectRouterEvents(router.events);

    await emitNavigation(new NavigationStart(2, '/checkout'));

    expect(() => events.expect([[NavigationStart, '/checkout'], NAVIGATION_END_CHECKOUT])).toThrow(
      /^\[vitest-auto-spy\] collectRouterEvents\(\)\.expect\(\): #2 NavigationEnd \/checkout never came — 1 event recorded, 2 expected\.\nExpected: NavigationStart \/checkout, NavigationEnd \/checkout\nRecorded: NavigationStart \/checkout\nDocs: /,
    );
    expect(() => events.expect([NAVIGATION_END_CHECKOUT])).toThrow(
      /the events differ at #1: expected NavigationEnd \/checkout, got NavigationStart \/checkout\./,
    );
    expect(() => events.expect([[NavigationStart, '/wrong']])).toThrow(/expected NavigationStart \/wrong, got NavigationStart \/checkout/);
    expect(() => events.expect([])).toThrow(
      /#1 NavigationStart \/checkout was not expected — 1 event recorded, 0 expected\.\nExpected: \(none\)/,
    );
    expect(() => events.expect([[NavigationStart], [NavigationEnd]])).toThrow(/#2 NavigationEnd never came/);
    expect(() => collectRouterEvents(router.events).expect([[NavigationStart]])).toThrow(/Recorded: \(none\)/);

    const scrolls = collectRouterEvents(router.events);

    emitNavigation(new Scroll(new NavigationEnd(3, '/x', '/x'), SCROLL_ORIGIN, null));

    expect(() => scrolls.expect([])).toThrow(/#1 Scroll was not expected/);
  });
});

describe('navigate and navigateByUrl', () => {
  it('resolve true, which is what a component that awaits them expects', async () => {
    const double = createRouterDouble();

    await expect(double.router.navigate(['/checkout'])).resolves.toBe(true);
    await expect(double.router.navigateByUrl('/checkout')).resolves.toBe(true);
  });

  it('record the call, and take a different answer from the spec', async () => {
    const double = createRouterDouble();

    double.navigate.resolveWith(false);

    await expect(double.router.navigate(['/checkout'], { queryParams: { step: '1' } })).resolves.toBe(false);
    expect(double.navigate).toHaveBeenCalledWith(['/checkout'], { queryParams: { step: '1' } });
  });

  it('leave the URL where it was: a navigation runs guards, a spy does not', async () => {
    const double = createRouterDouble({ url: '/products/7' });

    await double.router.navigateByUrl('/checkout');

    expect(double.router.url).toBe('/products/7');
    expect(double.navigateByUrl).toHaveBeenCalledWith('/checkout');
  });
});

describe('the URL work, done for real', () => {
  it.each(['real', 'double'])('matches URL creation and route emissions on the %s router', async (kind) => {
    const initial = '/products?tab=old&sort=asc&page=1';
    const next = '/products?tab=new';
    TestBed.configureTestingModule({
      providers: [kind === 'real' ? provideRouter([{ path: 'products', component: NavComponent }]) : provideRouterDouble({ url: initial })],
    });
    const router = TestBed.inject(Router);

    if (kind === 'real') {
      await router.navigateByUrl(initial);
    }

    expect(router.serializeUrl(router.createUrlTree([], { queryParams: { tab: 'new' } }))).toBe(next);
    expect(
      router.serializeUrl(router.createUrlTree([], { queryParamsHandling: 'merge', queryParams: { tab: null, page: undefined } })),
    ).toBe('/products?sort=asc');

    const seen: unknown[][] = [];
    const subscription = router.routerState.root.queryParams.pipe(skip(1)).subscribe((params) => {
      const snapshot = router.routerState.snapshot;
      seen.push([params, router.url, snapshot.url, snapshot.root.queryParams]);
    });

    if (kind === 'real') {
      await router.navigateByUrl(next);
    } else {
      injectRouterDouble().setUrl(next);
    }

    subscription.unsubscribe();
    expect(seen).toEqual([[{ tab: 'new' }, next, next, { tab: 'new' }]]);
  });

  it("parses and serializes with the router's own serializer", () => {
    const { router } = createRouterDouble();

    expect(router.serializeUrl(router.parseUrl('/products/7?tab=reviews#specs'))).toBe('/products/7?tab=reviews#specs');
  });

  it('builds an absolute tree the way a redirecting guard does', () => {
    const { router } = createRouterDouble({ url: '/admin' });

    expect(router.serializeUrl(router.createUrlTree(['/login'], { queryParams: { from: '/admin' } }))).toBe('/login?from=%2Fadmin');
    expect(router.serializeUrl(router.createUrlTree(['/login']))).toBe('/login');
  });

  it('builds a tree relative to a route it is given', () => {
    TestBed.configureTestingModule({ providers: [provideActivatedRoute({ url: 'products/12' })] });

    const { router } = createRouterDouble();
    const relativeTo = TestBed.inject(ActivatedRoute);
    const tree = router.createUrlTree(['reviews'], { relativeTo });

    expect(router.serializeUrl(router.createUrlTree([], { relativeTo }))).toBe('/products/12');

    expect(router.serializeUrl(tree)).toBe('/products/12/reviews');
  });

  it('keeps or merges the current query parameters and fragment when asked', () => {
    const { router } = createRouterDouble({ url: '/products/7?tab=reviews#specs' });
    const preserved = router.createUrlTree(['/products/8'], { queryParamsHandling: 'preserve', preserveFragment: true });
    const merged = router.createUrlTree(['/products/8'], { queryParams: { page: '2' }, queryParamsHandling: 'merge' });

    expect(router.serializeUrl(preserved)).toBe('/products/8?tab=reviews#specs');
    expect(router.serializeUrl(merged)).toBe('/products/8?tab=reviews&page=2');
  });
});

describe('the navigation in flight', () => {
  it('is null on a router that is standing still, which is what the real one answers', () => {
    const { router } = createRouterDouble({ url: '/products/7' });

    expect(router.currentNavigation).toHaveSignalValue(null);
    // eslint-disable-next-line @typescript-eslint/no-deprecated -- the double answering the deprecated method as well is the assertion
    expect(router.getCurrentNavigation()).toBeNull();
  });

  it('takes one from the spec and derives the rest from where the router stands', () => {
    const { router, setCurrentNavigation } = createRouterDouble({ url: '/products/7' });

    setCurrentNavigation({ extras: { state: { from: 'the card' } } });

    const navigation = router.currentNavigation();

    expect(navigation?.extras.state).toEqual({ from: 'the card' });
    expect(navigation?.trigger).toBe('imperative');
    expect(navigation && navigation.initialUrl.toString()).toBe('/products/7');
    // eslint-disable-next-line @typescript-eslint/no-deprecated -- same one truth through the deprecated method
    expect(router.getCurrentNavigation()).toBe(navigation);
  });

  it('can be named at construction, because a component reads it in a field initializer', () => {
    const { router } = createRouterDouble({ currentNavigation: { extras: { state: { id: 7 } } } });

    expect(router.currentNavigation()?.extras.state).toEqual({ id: 7 });
  });

  it("starts on a NavigationStart, taking that event's id, URL and trigger", () => {
    const { router, emitNavigation } = createRouterDouble({ url: '/' });

    emitNavigation(new NavigationStart(4, '/products/8', 'popstate'));

    const navigation = router.currentNavigation();

    expect(navigation?.id).toBe(4);
    expect(navigation?.trigger).toBe('popstate');
    expect(navigation && navigation.extractedUrl.toString()).toBe('/products/8');
  });

  it('is gone once the navigation has ended, the way Angular drops it after NavigationEnd', () => {
    const { router, emitNavigation, setCurrentNavigation } = createRouterDouble();

    setCurrentNavigation();
    expect(router.currentNavigation).not.toHaveSignalValue(null);

    emitNavigation('/products/9');

    expect(router.currentNavigation).toHaveSignalValue(null);
  });

  it('is still in flight while the NavigationEnd is being delivered, the way the real router has it', () => {
    const { router, emitNavigation, setCurrentNavigation } = createRouterDouble();
    const seen: (Navigation | null)[] = [];

    setCurrentNavigation({ extras: { state: { from: 'the card' } } });
    // events is a BehaviorSubject seeded with the NavigationEnd that put the router where it stands,
    // so skip(1) is the difference between the subscription and the emit under test.
    router.events
      .pipe(
        skip(1),
        filter((event) => event instanceof NavigationEnd),
      )
      .subscribe(() => seen.push(router.currentNavigation()));

    emitNavigation('/products/9');

    // Angular emits the terminal event from a tap and clears the navigation in the finalize below
    // it, so a synchronous subscriber reads the navigation that just finished — not null.
    expect(seen).toHaveLength(1);
    expect(seen[0]?.extras.state).toEqual({ from: 'the card' });
    expect(router.currentNavigation).toHaveSignalValue(null);
  });

  it('is in flight while a cancel, an error or a skip is being delivered too', () => {
    const { router, emitNavigation, setCurrentNavigation } = createRouterDouble();
    const seen: (Navigation | null)[] = [];

    router.events.subscribe((event) => {
      if (event instanceof NavigationCancel || event instanceof NavigationError || event instanceof NavigationSkipped) {
        seen.push(router.currentNavigation());
      }
    });

    setCurrentNavigation();
    emitNavigation(new NavigationCancel(5, '/products/9', 'a guard said no'));

    setCurrentNavigation();
    emitNavigation(new NavigationError(6, '/products/9', new Error('a resolver threw')));

    setCurrentNavigation();
    emitNavigation(new NavigationSkipped(7, '/products/9', 'the URL did not change'));

    expect(seen).toHaveLength(3);
    expect(seen.every((navigation) => navigation !== null)).toBe(true);
  });

  it('is already up while the NavigationStart is being delivered', () => {
    const { router, emitNavigation } = createRouterDouble({ url: '/' });
    const seen: (Navigation | null)[] = [];

    router.events.pipe(filter((event) => event instanceof NavigationStart)).subscribe(() => seen.push(router.currentNavigation()));

    emitNavigation(new NavigationStart(4, '/products/8', 'popstate'));

    // The real router sets it in the switchMap above events.next(new NavigationStart(…)).
    expect(seen[0]?.id).toBe(4);
    expect(seen[0]?.trigger).toBe('popstate');
  });

  it('ends on a cancelled navigation too', () => {
    const { router, emitNavigation, setCurrentNavigation } = createRouterDouble();

    setCurrentNavigation();
    emitNavigation(new NavigationCancel(5, '/products/9', 'a guard said no'));

    expect(router.currentNavigation).toHaveSignalValue(null);
  });

  it('ends on a failed navigation, and on one the router skipped', () => {
    const { router, emitNavigation, setCurrentNavigation } = createRouterDouble();

    setCurrentNavigation();
    emitNavigation(new NavigationError(5, '/products/9', new Error('a resolver threw')));

    expect(router.currentNavigation).toHaveSignalValue(null);

    setCurrentNavigation();
    emitNavigation(new NavigationSkipped(6, '/products/9', 'the URL did not change'));

    expect(router.currentNavigation).toHaveSignalValue(null);
  });

  it('stands through an event that neither starts a navigation nor ends one', () => {
    const { router, emitNavigation, setCurrentNavigation } = createRouterDouble({ url: '/products/7' });

    setCurrentNavigation({ extras: { state: { from: 'the card' } } });
    emitNavigation(new Scroll(new NavigationEnd(5, '/products/9', '/products/9'), SCROLL_ORIGIN, null));

    expect(router.currentNavigation()?.extras.state).toEqual({ from: 'the card' });
    expect(router.url).toBe('/products/7');
  });

  it('falls back to an imperative trigger when the event carries none', () => {
    const { router, emitNavigation } = createRouterDouble({ url: '/' });
    const start = new NavigationStart(4, '/products/8');

    // Angular's constructor defaults the trigger, but leaves the field optional on the event type,
    // and `Navigation.trigger` is not optional.
    (start as { navigationTrigger?: NavigationStart['navigationTrigger'] }).navigationTrigger = undefined;

    emitNavigation(start);

    expect(router.currentNavigation()?.trigger).toBe('imperative');
  });

  it('carries an abort the code under test can call, inert until the spec passes its own', () => {
    const { router, setCurrentNavigation } = createRouterDouble();
    let aborted = 0;

    setCurrentNavigation();

    expect(() => router.currentNavigation()?.abort()).not.toThrow();

    setCurrentNavigation({
      abort: () => {
        aborted += 1;
      },
    });
    router.currentNavigation()?.abort();

    expect(aborted).toBe(1);
  });

  it('is a signal a component can read through a computed', () => {
    const { router, setCurrentNavigation } = createRouterDouble();
    const state = computed(() => router.currentNavigation()?.extras.state);

    expect(state).toHaveSignalValue(undefined);

    setCurrentNavigation({ extras: { state: { id: 7 } } });

    expect(state).toHaveSignalValue({ id: 7 });
  });

  it('is cleared by null, and the router is idle again', () => {
    const { router, setCurrentNavigation } = createRouterDouble();

    setCurrentNavigation({ trigger: 'popstate' });
    setCurrentNavigation(null);

    expect(router.currentNavigation).toHaveSignalValue(null);
  });
});

describe('the members it does not have', () => {
  it('names the one the code under test reached for, and what the double covers', () => {
    const { router } = createRouterDouble();

    expect(() => router.resetConfig([])).toThrow(/the Router double has no resetConfig/);
    // A field, not a prototype member: read off Router.prototype alone this one answered undefined,
    // and a component calling the signal died on "is not a function" somewhere below the read.
    expect(() => router.config).toThrow(/the Router double has no config/);
    expect(() => router.initialNavigation()).toThrow(/It answers url, events, navigated, navigate/);
  });

  it('ends that message with the docs link', () => {
    const { router } = createRouterDouble();

    expect(() => router.resetConfig([])).toThrow(/Docs: https:\/\/asdalexey\.github\.io\/vitest-auto-spy\/adapters\/angular-router/);
  });

  it("stays quiet for anything Angular's Router does not declare", () => {
    const router = createRouterDouble().router as unknown as Record<string, unknown>;

    expect(router['whateverTheSuiteInvented']).toBeUndefined();
    expect((router as unknown as Record<symbol, unknown>)[Symbol.iterator]).toBeUndefined();
  });

  it('answers the lifecycle members Angular itself reads off a provided value', () => {
    const router = createRouterDouble().router as unknown as { ngOnDestroy(): void; dispose(): void };

    expect(() => {
      router.ngOnDestroy();
      router.dispose();
    }).not.toThrow();
  });
});

describe('provideRouterDouble', () => {
  it('drives a component that injects the Router, through a real TestBed', async () => {
    TestBed.configureTestingModule({ providers: [provideRouterDouble({ url: '/products/7' })] });

    const fixture = TestBed.createComponent(NavComponent);
    const router = injectRouterDouble();

    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('/products/7 from /products/7');

    await expect(fixture.componentInstance.checkout()).resolves.toBe(true);
    expect(router.navigate).toHaveBeenCalledWith(['/checkout'], { queryParams: { step: '1' } });

    router.emitNavigation(new NavigationEnd(2, '/checkout', '/checkout'));
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('/checkout from /checkout');
  });

  it('shows a URL the spec set without a navigation', () => {
    TestBed.configureTestingModule({ providers: [provideRouterDouble()] });

    const fixture = TestBed.createComponent(NavComponent);

    injectRouterDouble().setUrl('/products/9');
    fixture.detectChanges();

    expect(fixture.componentInstance.router.url).toBe('/products/9');
    expect(fixture.nativeElement.textContent).toContain('from /products/9');
  });

  it('builds a fresh router for every module, so a hoisted provider list carries no URL over', () => {
    const providers = [provideRouterDouble({ url: '/products/7' })];

    TestBed.configureTestingModule({ providers });
    injectRouterDouble().setUrl('/checkout');
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({ providers });

    expect(TestBed.inject(Router).url).toBe('/products/7');
  });

  it("reads a component's own provider through the injector it is given", () => {
    const fixture = TestBed.createComponent(OwnRouterComponent);

    expect(injectRouterDouble(fixture.debugElement.injector).router.url).toBe('/own');
  });

  it("resolves a routerLink in a template, because the URL work is the router's own", () => {
    TestBed.configureTestingModule({
      providers: [provideActivatedRoute({ url: 'products/12' }), provideRouterDouble({ url: '/products/12' })],
    });

    const fixture = TestBed.createComponent(LinkedComponent);

    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('a').getAttribute('href')).toBe('/products/12/reviews?page=2');
  });
});

describe('injectRouterDouble — what it says when it cannot help', () => {
  it('names the missing provider in an injector that has none', () => {
    expect(() => injectRouterDouble(Injector.create({ providers: [] }))).toThrow(/nothing provides Router in the injector given/);
  });

  it("says which real router a TestBed without the double hands out, and that it is providedIn 'root'", () => {
    TestBed.configureTestingModule({});

    expect(() => injectRouterDouble()).toThrow(/the Router here is Angular's own, not one provideRouterDouble\(\) built/);
    expect(() => injectRouterDouble()).toThrow(/Router is providedIn 'root'/);
  });

  it('is not the one provideRouter() can take away, in either order', () => {
    TestBed.configureTestingModule({ providers: [provideRouterDouble({ url: '/first' }), provideRouter([])] });
    expect(injectRouterDouble().router.url).toBe('/first');

    TestBed.resetTestingModule();
    TestBed.configureTestingModule({ providers: [provideRouter([]), provideRouterDouble({ url: '/last' })] });
    expect(injectRouterDouble().router.url).toBe('/last');
  });

  it('distinguishes a generic Router spy from a router double', () => {
    TestBed.configureTestingModule({ providers: [provideAutoSpy(Router)] });

    expect(() => injectRouterDouble()).toThrow(/is a value written by hand/);
  });

  it('ends every message with the docs link', () => {
    TestBed.configureTestingModule({});

    expect(() => injectRouterDouble()).toThrow(/Docs: https:\/\/asdalexey\.github\.io\/vitest-auto-spy\/adapters\/angular-router/);
  });
});
