// Kept in step with the source by hook-registering-helpers.spec.ts.
export const hookRegisteringHelpers: readonly string[] = Object.freeze([
  'enableAngularDiagnostics',
  'enableTestBedDiagnostics',
  'guardDocumentPollution',
  'guardGlobalPatches',
  'guardPrototypePollution',
  'guardStrayConsole',
  'installPerTest',
  'mockNow',
  'setupAngularTestEnv',
  'setupAutoSpy',
  'setupFakeTimers',
  'trackMockRegistry',
  'trackNodeMocks',
  'useConsoleSpies',
  'useCountingClock',
]);
export const matcherRegisteringHelpers: readonly string[] = Object.freeze([
  'registerDirectiveMatchers',
  'registerFocusMatchers',
  'registerFormMatchers',
  'registerJasmineMatchers',
  'registerResourceMatchers',
  'registerSignalMatchers',
]);
export const installOnceHelpers: readonly string[] = Object.freeze([
  'enableJasmineCompat',
  'registerAutoSpyDefaults',
  'trackStrayListeners',
  'trackStrayRejections',
  'trackStrayTimers',
]);
