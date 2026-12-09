import type { Router } from '@angular/router';

const SERVICES = `
import { Injectable, InjectionToken, Service as AngularService } from '@angular/core';
import { Subject } from 'rxjs';

@AngularService()
export class ToolbarService {
  readonly closeSubpanelsEvent$ = new Subject<boolean>();
  activePanel = '';
  expanded = false;
}

@Injectable()
export class PanelService {
  label = '';
  expanded = false;
  close = (): void => {};
}

export class PlainPanel {
  label = '';
  expanded = false;
}

export const PANEL_CONFIG = new InjectionToken<{ label: string; expanded: boolean }>('Panel config');
`;

const TEST_BED = "import { TestBed } from '@angular/core/testing';";
const TOOLBAR_IMPORT = "import { ToolbarService } from './services';\nimport { Subject } from 'rxjs';";
const TOOLBAR_VALUE = '{ closeSubpanelsEvent$: new Subject<boolean>() }';
const TOOLBAR_PROVIDER = `{ provide: ToolbarService, useValue: ${TOOLBAR_VALUE} }`;
const routerValue = { navigated: false } satisfies Pick<Router, 'navigated'>;

function configureTestingModule(provider: string): string {
  return `TestBed.configureTestingModule({ providers: [${provider}] });`;
}

function configure(imports: string, provider: string): string {
  return `${TEST_BED}\n${imports}\n${configureTestingModule(provider)}`;
}

export const PARTIAL_PROVIDER_FIXTURES = {
  'services.ts': SERVICES,
  'service.spec.ts': configure(TOOLBAR_IMPORT, TOOLBAR_PROVIDER),
  'injectable.spec.ts': configure("import { PanelService } from './services';", "{ provide: PanelService, useValue: { label: 'Layers' } }"),
  'router.spec.ts': configure("import { Router } from '@angular/router';", `{ provide: Router, useValue: ${JSON.stringify(routerValue)} }`),
  'override.spec.ts': `${TEST_BED}\n${TOOLBAR_IMPORT}\nTestBed.overrideProvider(ToolbarService, { useValue: ${TOOLBAR_VALUE} });`,
  'named-literal.spec.ts': `${TEST_BED}\n${TOOLBAR_IMPORT}\nconst toolbar = ${TOOLBAR_VALUE};\n${configureTestingModule(
    '{ provide: ToolbarService, useValue: toolbar }',
  )}`,
  'token-config.spec.ts': configure(
    "import { PANEL_CONFIG } from './services';",
    "{ provide: PANEL_CONFIG, useValue: { label: 'Layers' } }",
  ),
  'complete-value.spec.ts': configure(
    TOOLBAR_IMPORT,
    "{ provide: ToolbarService, useValue: { closeSubpanelsEvent$: new Subject<boolean>(), activePanel: 'layers', expanded: true } }",
  ),
  'undecorated.spec.ts': configure("import { PlainPanel } from './services';", "{ provide: PlainPanel, useValue: { label: 'Layers' } }"),
  'non-di.spec.ts': `${TOOLBAR_IMPORT}\nexport const fixture = { providers: [${TOOLBAR_PROVIDER}] };`,
  'fake-testbed.spec.ts': `
${TOOLBAR_IMPORT}
declare const TestBed: {
  configureTestingModule(config: { providers: { provide: typeof ToolbarService; useValue: Partial<ToolbarService> }[] }): void;
  overrideProvider(token: typeof ToolbarService, config: { useValue: Partial<ToolbarService> }): void;
};
${configureTestingModule(TOOLBAR_PROVIDER)}
TestBed.overrideProvider(ToolbarService, { useValue: ${TOOLBAR_VALUE} });
`,
  'factory.spec.ts': `
${TEST_BED}
${TOOLBAR_IMPORT}
declare function createFixture<T>(fixture: T): T;
${configureTestingModule(`{ provide: ToolbarService, useValue: createFixture(${TOOLBAR_VALUE}) }`)}
`,
  'multi.spec.ts': configure(TOOLBAR_IMPORT, `{ provide: ToolbarService, useValue: ${TOOLBAR_VALUE}, multi: true }`),
  'callback.spec.ts': configure("import { PanelService } from './services';", '{ provide: PanelService, useValue: { close: () => {} } }'),
};
