import { createAction, Property } from '@activepieces/pieces-framework';
import { browserpairAuth } from '../auth';
import { apiRequest, browserId } from '../common/client';
export const getPresence = createAction({
    auth: browserpairAuth, name: 'get_presence', classification: 'READ',
    displayName: 'Get Browser Presence', description: 'Check the current presence of an authorized browser.',
    audience: 'both',
    aiMetadata: { description: 'Use a browser ID from List Browsers to check whether that browser is connected before creating a task. Safe to retry.', idempotent: true },
    props: { browser_id: Property.ShortText({ displayName: 'Browser ID', description: 'ID from List Browsers.', required: true }) },
    async run(context) {
        return apiRequest(context.auth.secret_text, 'GET', '/v1/browsers/' + browserId(context.propsValue.browser_id) + '/presence');
    }
});
