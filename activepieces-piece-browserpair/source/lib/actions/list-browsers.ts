import { createAction } from '@activepieces/pieces-framework';
import { browserpairAuth } from '../auth';
import { apiRequest } from '../common/client';
export const listBrowsers = createAction({
    auth: browserpairAuth, name: 'list_browsers', classification: 'SEARCH',
    displayName: 'List Browsers', description: 'List browsers authorized for this connection.',
    audience: 'both',
    aiMetadata: { description: 'Find an authorized browser ID before starting a task; this is a read-only request.', idempotent: true },
    props: {},
    async run(context) {
        return apiRequest(context.auth.secret_text, 'GET', '/v1/browsers');
    }
});
