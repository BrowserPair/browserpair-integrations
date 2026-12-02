import { createAction, Property } from '@activepieces/pieces-framework';
import { browserpairAuth } from '../auth';
import { apiRequest, httpsUrl, noRetry, record, taskId, JsonRecord } from '../common/client';

function text(value: unknown, max: number): string {
    if (typeof value !== 'string' || !value.trim() || value.length > max) throw new Error('A non-empty text value within the documented limit is required.');
    return value;
}
function only(a: JsonRecord, allowed: string[]): void {
    if (Object.keys(a).some(k => !allowed.includes(k))) throw new Error('Unsupported action property.');
}
export function readOnlyAction(a: JsonRecord): JsonRecord {
    switch (a['kind']) {
        case 'navigate':
            only(a, ['kind', 'url']);
            return { kind: 'navigate', url: httpsUrl(a['url']) };
        case 'done': {
            only(a, ['kind', 'summary', 'expectedOutcome']);
            const outcome = record(a['expectedOutcome']);
            only(outcome, ['criteria']);
            const criteria = outcome['criteria'];
            if (!Array.isArray(criteria) || criteria.length < 1 || criteria.length > 6) throw new Error('Provide 1-6 verification criteria.');
            const verified = criteria.map(value => {
                const c = record(value);
                only(c, ['kind', 'value']);
                if (!['url_equals', 'url_contains', 'text_contains', 'text_absent'].includes(String(c['kind']))) throw new Error('Unsupported read-only verification criterion.');
                return { kind: c['kind'], value: text(c['value'], 500) };
            });
            return { kind: 'done', summary: text(a['summary'], 4000), expectedOutcome: { criteria: verified }, tabs: 'close' };
        }
        case 'blocked':
        case 'handoff':
            only(a, ['kind', 'summary']);
            return { kind: a['kind'], summary: text(a['summary'], 4000) };
        default:
            throw new Error('Only navigate, done, blocked and handoff actions are supported.');
    }
}
export const respondTask = createAction({
    auth: browserpairAuth, name: 'respond_to_read_only_task', classification: 'WRITE',
    displayName: 'Respond to Read-only Task', description: 'Send one fresh navigate, done, blocked or handoff action. No page-changing controls, confirmation or uncertain-effect resolution.',
    audience: 'both',
    aiMetadata: { description: 'Respond once to the latest observation of a read-only task. Get Task State first and pass its current interaction generation. Never retry a response after a lost result or unknown effect; read state again. Done requires explicit verification evidence.', idempotent: false },
    errorHandlingOptions: noRetry,
    props: {
        task_id: Property.ShortText({ displayName: 'Task ID', required: true }),
        generation: Property.Number({ displayName: 'Interaction Generation', description: 'Current integer from Get Task State.', required: true }),
        action_json: Property.LongText({ displayName: 'Action JSON', description: 'Navigate: {"kind":"navigate","url":"https://quotes.toscrape.com/"}. Done: {"kind":"done","summary":"Verified page","expectedOutcome":{"criteria":[{"kind":"text_contains","value":"Tags:"}]}}. Blocked or handoff: kind and summary. Never supply secrets.', required: true })
    },
    async run(context) {
        const p = context.propsValue;
        if (!Number.isSafeInteger(p.generation) || p.generation < 1) throw new Error('A positive integer interaction generation is required.');
        let a: JsonRecord;
        try { a = record(JSON.parse(p.action_json)); } catch { throw new Error('Action must be valid JSON.'); }
        const action = readOnlyAction(a);
        const path = '/v1/tasks/' + taskId(p.task_id);
        const current = record(record(await apiRequest(context.auth.secret_text, 'GET', path))['task']);
        if (current['status'] !== 'input_required' || current['interactionGeneration'] !== p.generation ||
            current['effectState'] === 'executing' || current['effectState'] === 'effect_unknown') {
            throw new Error('Task is not ready for this generation or has an uncertain effect. Read fresh state; do not replay.');
        }
        return apiRequest(context.auth.secret_text, 'POST', path + '/respond', { interactionGeneration: p.generation, action });
    }
});
