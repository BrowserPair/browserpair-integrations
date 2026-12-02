import { request } from 'node:https';

const HOST = 'api.browserpair.com';
const MAX_RESPONSE_BYTES = 2 * 1024 * 1024;
type Method = 'GET' | 'POST';
export type JsonRecord = Record<string, unknown>;

export function record(value: unknown): JsonRecord {
    if (typeof value !== 'object' || value === null || Array.isArray(value)) {
        throw new Error('Expected a JSON object.');
    }
    return value as JsonRecord;
}
export function browserId(value: string): string {
    if (!/^brw_[a-f0-9]{32}$/.test(value)) throw new Error('Use an ID returned by List Browsers.');
    return value;
}
export function taskId(value: string): string {
    if (!/^tsk_[a-f0-9]{32}$/.test(value)) throw new Error('Use an ID returned by Start Read-only Task.');
    return value;
}
export function stableKey(value: string): string {
    if (!/^[A-Za-z0-9._:-]{8,200}$/.test(value)) throw new Error('Use a stable 8-200 character idempotency key.');
    return value;
}
export function domainList(value: string): string[] {
    const domains = [...new Set(value.split(/[\s,]+/).filter(Boolean).map(x => x.toLowerCase()))];
    if (domains.length < 1 || domains.length > 128 ||
        domains.some(x => x.length > 253 || !/^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z](?:[a-z0-9-]{0,61}[a-z0-9])?$/.test(x))) {
        throw new Error('Provide valid DNS hostnames without schemes or ports.');
    }
    return domains;
}
export function httpsUrl(value: unknown): string {
    if (typeof value !== 'string' || value.length > 4096 || /[\s\\]/.test(value)) throw new Error('Provide an HTTPS URL.');
    const u = new URL(value);
    if (u.protocol !== 'https:' || u.username || u.password || u.port || u.hash) {
        throw new Error('Only HTTPS URLs without credentials, custom ports or fragments are supported.');
    }
    domainList(u.hostname);
    return u.href;
}
function allowedRoute(method: Method, path: string): boolean {
    return method === 'GET'
        ? /^\/v1\/(?:browsers(?:\/brw_[a-f0-9]{32}\/presence)?|tasks\/tsk_[a-f0-9]{32})$/.test(path)
        : /^\/v1\/tasks(?:\/tsk_[a-f0-9]{32}\/(?:respond|cancel))?$/.test(path);
}
const knownErrors = new Set([
    'agent_authentication_required', 'browser_scope_denied', 'browser_not_found',
    'task_not_found', 'idempotency_key_required', 'invalid_goal',
    'invalid_task_contract', 'idempotency_key_reused', 'agent_scope_changed',
    'task_credit_limit_reached', 'agent_task_rate_limit', 'task_not_waiting_for_action',
    'stale_interaction_generation', 'observation_in_progress', 'unsupported_interaction',
    'task_terminal', 'effect_unknown', 'invalid_action'
]);
// The shared HTTP client at the pinned upstream commit disables TLS verification.
// Enforce certificate validation and refuse redirects and retries for scoped Agent Keys.
export async function apiRequest(
    key: string, method: Method, path: string, body?: JsonRecord, idempotency?: string
): Promise<unknown> {
    if (typeof key !== 'string' || !key || key.length > 4096 || /[\s\x00-\x1f\x7f]/.test(key)) {
        throw new Error('A valid BrowserPair Agent Key is required.');
    }
    if (!allowedRoute(method, path)) throw new Error('Unsupported BrowserPair API route.');
    const payload = body === undefined ? undefined : JSON.stringify(body);
    const headers: Record<string, string | number> = {
        Authorization: 'Bearer ' + key, Accept: 'application/json'
    };
    if (payload !== undefined) {
        headers['Content-Type'] = 'application/json';
        headers['Content-Length'] = Buffer.byteLength(payload);
    }
    if (idempotency !== undefined) headers['Idempotency-Key'] = stableKey(idempotency);
    return new Promise((resolve, reject) => {
        const fail = (message: string) => {
            clearTimeout(timer);
            reject(new Error(message));
        };
        const req = request({
            protocol: 'https:', hostname: HOST, port: 443, method, path,
            servername: HOST, rejectUnauthorized: true, minVersion: 'TLSv1.2',
            agent: false, headers
        }, res => {
            const status = res.statusCode ?? 0;
            const chunks: Buffer[] = [];
            let size = 0;
            res.on('data', (chunk: Buffer) => {
                size += chunk.length;
                if (size > MAX_RESPONSE_BYTES) {
                    fail('BrowserPair response exceeded the size limit.');
                    req.destroy();
                } else chunks.push(chunk);
            });
            res.on('error', () => fail('BrowserPair response failed. Read the task state before retrying an action.'));
            res.on('end', () => {
                clearTimeout(timer);
                if (status >= 300 && status < 400) {
                    fail('Unexpected BrowserPair redirect refused.');
                    return;
                }
                let data: unknown;
                try { data = JSON.parse(Buffer.concat(chunks).toString('utf8')); }
                catch { fail('BrowserPair returned an invalid JSON response.'); return; }
                if (status < 200 || status >= 300) {
                    const code = typeof data === 'object' && data !== null ? (data as JsonRecord)['error'] : undefined;
                    fail('BrowserPair API HTTP ' + status + (typeof code === 'string' && knownErrors.has(code) ? ': ' + code : ''));
                    return;
                }
                resolve(data);
            });
        });
        const timer = setTimeout(() => {
            fail('BrowserPair request timed out. Read the task state before retrying an action.');
            req.destroy();
        }, 30_000);
        req.on('error', () => fail('BrowserPair HTTPS request failed. Check connectivity and TLS; read task state before retrying.'));
        req.end(payload);
    });
}
export const noRetry = {
    retryOnFailure: { defaultValue: false, hide: true },
    continueOnFailure: { defaultValue: false }
};
