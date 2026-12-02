import { createAction, Property } from '@activepieces/pieces-framework';
import { browserpairAuth } from '../auth';
import { apiRequest, browserId, domainList, noRetry, stableKey } from '../common/client';
export const startTask = createAction({
    auth: browserpairAuth, name: 'start_read_only_task', classification: 'WRITE',
    displayName: 'Start Read-only Task', description: 'Start a bounded task in an authorized Chrome profile. The task waits for subsequent actions; it does not run autonomously.',
    audience: 'both',
    aiMetadata: { description: 'Start one read-only browser task with a stable idempotency key. Read its state and respond to the current interaction. A new accepted task may consume a credit; reuse the same key only for an identical request after an uncertain creation response.', idempotent: false },
    errorHandlingOptions: noRetry,
    props: {
        browser_id: Property.ShortText({ displayName: 'Browser ID', description: 'ID from List Browsers.', required: true }),
        goal: Property.LongText({ displayName: 'Read-only Goal', description: 'Describe the authorized reading task. Do not request submissions, downloads, sign-ins or page changes.', required: true }),
        domains: Property.LongText({ displayName: 'Starting Hostnames', description: 'Comma or newline separated DNS hosts. These are starting sites, not an absolute navigation boundary.', required: true }),
        idempotency_key: Property.ShortText({ displayName: 'Idempotency Key', description: 'Stable unique logical run ID, 8-200 permitted characters. Reuse only for the identical creation request.', required: true })
    },
    async run(context) {
        const p = context.propsValue;
        const goal = p.goal.trim();
        if (!goal || goal.length > 16000) throw new Error('Goal must contain 1-16000 characters.');
        return apiRequest(context.auth.secret_text, 'POST', '/v1/tasks', {
            browserId: browserId(p.browser_id), goal,
            contract: {
                domains: domainList(p.domains), maxSideEffects: 0,
                confirmations: ['communication', 'publish', 'destructive', 'authentication', 'payment', 'account_security', 'download', 'file_upload']
            }
        }, stableKey(p.idempotency_key));
    }
});
