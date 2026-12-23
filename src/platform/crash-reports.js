/**
 * @file Crash reports (Sentry) for a game that children play.
 *
 * - Off until an adult turns them on. A build without a DSN has no switch.
 * - The SDK is not in the main bundle: it is loaded only after that yes.
 *   A build without a DSN does not carry it at all.
 * - Errors only: no tracing, logs, replay, sessions or feedback.
 * - No personal or device data, and every event is scrubbed before it leaves.
 * - Turning them off stops sending at once.
 */

/** @internal Strip everything that is not needed to fix a crash. */
export function scrubEvent(event) {
  if (!event || typeof event !== 'object') return event;
  // Without an explicit null, Sentry's server stores the connection's address.
  event.user = { ip_address: null };
  event.sdk = { ...event.sdk, settings: { ...event.sdk?.settings, infer_ip: 'never' } };
  delete event.request;
  delete event.server_name;
  delete event.breadcrumbs;
  delete event.extra;
  delete event.tags;
  // The runtime's name and version are enough to group errors.
  if (event.contexts) event.contexts = event.contexts.runtime ? { runtime: event.contexts.runtime } : {};
  for (const exception of event.exception?.values || []) {
    for (const frame of exception.stacktrace?.frames || []) {
      if (typeof frame.filename === 'string') frame.filename = frame.filename.replace(/[?#].*$/, '');
      if (typeof frame.abs_path === 'string') frame.abs_path = frame.abs_path.replace(/[?#].*$/, '');
      delete frame.vars;
    }
  }
  return event;
}

/** @internal A real crash of the game, not an extension, a blocked script or browser noise. */
export function isGameCrash(error, filename = '', origin = '') {
  if (!(error instanceof Error)) return false;
  if (error.name === 'AbortError' || error.name === 'NotAllowedError') return false;
  const noise = /ResizeObserver loop|Script error\.?$|AbortError|The play\(\) request was interrupted|NotAllowedError/i;
  if (noise.test(String(error.message || ''))) return false;
  if (filename && origin && !filename.startsWith(origin)) return false;
  return !/(chrome|moz|safari(-web)?)-extension:\/\//.test(String(error.stack || ''));
}

/** The parts of Sentry's default set that are kept: no URL, browser or session data. */
const KEEP = new Set(['InboundFilters', 'FunctionToString', 'GlobalHandlers', 'LinkedErrors', 'Dedupe']);

// Vite replaces the DSN at build time, so without one the import, and with it the
// SDK's file, is left out of the build.
const importSdk = import.meta.env?.VITE_SENTRY_DSN ? () => import('./crash-sdk.js') : undefined;

/**
 * @param {{ dsn?: string, release?: string, environment?: string,
 *           loadSdk?: () => Promise<any> }} [config] the game uses the one instance below
 *
 * @internal
 */
export function createCrashReports({
  dsn = '',
  release = undefined,
  environment = 'production',
  loadSdk = importSdk,
} = {}) {
  let enabled = false;
  let loading = null;
  let sdk = null;
  // The first error seen while reports are off, in memory only: an adult who
  // says yes to the question that follows it sends that one too.
  let firstError = null;
  let firstSent = false;

  const available = () => Boolean(dsn);

  const options = () => ({
    dsn,
    release,
    environment,
    // Sentry 11 collects everything that is not switched off here.
    dataCollection: {
      userInfo: false,
      cookies: false,
      httpHeaders: false,
      httpBodies: [],
      urlQueryParams: false,
      stackFrameVariables: false,
    },
    maxBreadcrumbs: 0,
    sendClientReports: false,
    integrations: (defaults) => defaults.filter((integration) => KEEP.has(integration.name)),
    beforeBreadcrumb: () => null,
    beforeSend: (event) => (enabled ? scrubEvent(event) : null),
  });

  function sendFirstError() {
    if (!sdk || !firstError || firstSent) return;
    firstSent = true;
    try {
      sdk.captureException(firstError);
    } catch {
      // Best effort.
    }
  }

  async function stop() {
    const client = sdk?.getClient?.();
    sdk = null;
    loading = null;
    try {
      await client?.close?.(0);
    } catch {
      // Already closed.
    }
  }

  /**
   * Apply the adult's choice. Safe to call often.
   *
   * @returns {Promise<boolean>} whether reports are being sent now
   */
  async function set(on) {
    enabled = Boolean(on) && available();
    if (!enabled) {
      if (sdk) await stop();
      return false;
    }
    if (sdk) {
      sendFirstError();
      return true;
    }
    if (typeof navigator !== 'undefined' && navigator.onLine === false) return false;
    loading ||= loadSdk().then((module) => {
      if (!enabled) {
        // Switched off while loading: a later yes has to start again.
        loading = null;
        return false;
      }
      module.init(options());
      sdk = module;
      sendFirstError();
      return true;
    }).catch(() => {
      loading = null;
      return false;
    });
    return loading;
  }

  /**
   * While reports are off, call `onCrashWhileOff` once per visit, so that the
   * game can invite an adult to turn them on. When on, Sentry listens itself.
   *
   * @param {{ onCrashWhileOff?: () => void, target?: Window }} [options]
   * @returns {() => void} stop watching
   */
  function watch({ onCrashWhileOff, target = typeof window !== 'undefined' ? window : null } = {}) {
    if (!target || !available()) return () => {};
    let told = false;
    const origin = target.location?.origin || '';
    const handle = (error, filename) => {
      if (enabled || !isGameCrash(error, filename, origin)) return;
      firstError ||= error;
      if (told) return;
      told = true;
      onCrashWhileOff?.();
    };
    const onError = (event) => handle(event.error, event.filename);
    const onRejection = (event) => handle(event.reason, '');
    target.addEventListener('error', onError);
    target.addEventListener('unhandledrejection', onRejection);
    return () => {
      target.removeEventListener('error', onError);
      target.removeEventListener('unhandledrejection', onRejection);
    };
  }

  return { available, options, set, watch };
}

const reports = createCrashReports({
  dsn: import.meta.env?.VITE_SENTRY_DSN || '',
  release: import.meta.env?.VITE_RELEASE || undefined,
  environment: import.meta.env?.MODE || 'production',
});

/** Whether this build can send crash reports at all. */
export const crashReportsAvailable = () => reports.available();
export const setCrashReports = (on) => reports.set(on);
/** @param {{ onCrashWhileOff?: () => void }} [options] */
export const watchForCrashes = (options) => reports.watch(options);
