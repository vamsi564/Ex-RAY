// Page-level network policy. Enforcement scope: Chrome DevTools request
// interception on this page only. It is not an OS firewall; the Vite server
// and Node itself are unaffected. Every page request is classified before it
// leaves the browser: local server traffic continues, everything else aborts.
const LOCAL_SCHEMES = new Set(['data:', 'blob:', 'about:']);

export async function installNetworkPolicy(page, {allowedOrigins}) {
  const tracker = {allowedOrigins: [...allowedOrigins], attempted: [], blocked: [], externalResponses: [], allowed: []};
  const isAllowed = url => {
    if (LOCAL_SCHEMES.has(url.slice(0, url.indexOf(':') + 1))) {
      return true;
    }
    return allowedOrigins.some(origin => url === origin || url.startsWith(origin + '/'));
  };
  await page.setCacheEnabled(false);
  await page.setBypassServiceWorker(true);
  await page.setRequestInterception(true);
  page.on('request', request => {
    const url = request.url();
    if (isAllowed(url)) {
      if (tracker.allowed.length < 60) tracker.allowed.push(`${request.resourceType()} ${url}`);
      request.continue().catch(() => {});
      return;
    }
    tracker.attempted.push(url);
    tracker.blocked.push(url);
    request.abort('blockedbyclient').catch(() => {});
  });
  page.on('response', response => {
    const url = response.url();
    if (!isAllowed(url)) {
      tracker.externalResponses.push({url, status: response.status()});
    }
  });
  return tracker;
}

/**
 * Deliberate test of the blocker from inside the page: an external fetch must
 * fail before leaving the browser, a local fetch must succeed.
 */
export async function exerciseNetworkPolicy(page, {localUrl, externalUrl}) {
  const result = await page.evaluate(
    async (local, external) => {
      const out = {};
      try {
        const r = await fetch(local, {cache: 'no-store'});
        out.local = {ok: r.ok, status: r.status};
      } catch (e) {
        out.local = {ok: false, error: String(e)};
      }
      try {
        const r = await fetch(external, {cache: 'no-store', mode: 'no-cors'});
        out.external = {reached: true, status: r.status, type: r.type};
      } catch (e) {
        out.external = {reached: false, error: String(e)};
      }
      return out;
    },
    localUrl,
    externalUrl,
  );
  if (!result.local.ok) {
    throw new Error(`network policy: local fetch of ${localUrl} failed: ${JSON.stringify(result.local)}`);
  }
  if (result.external.reached) {
    throw new Error(`network policy: external fetch of ${externalUrl} was NOT blocked: ${JSON.stringify(result.external)}`);
  }
  return result;
}

export function summarizeNetwork(tracker) {
  return {
    scope: 'Chrome request interception on the capture page (not an OS firewall)',
    allowedOrigins: tracker.allowedOrigins,
    blockedRequestCount: tracker.blocked.length,
    blockedRequests: [...new Set(tracker.blocked)].slice(0, 50),
    externalResponseCount: tracker.externalResponses.length,
    externalResponses: tracker.externalResponses.slice(0, 50),
  };
}
