import { PieceAuth } from '@activepieces/pieces-framework';
import { apiRequest } from './common/client';

export const browserpairAuth = PieceAuth.SecretText({
    displayName: 'BrowserPair Agent Key',
    description: 'Create a revocable Agent Key in https://app.browserpair.com/. Scope it to the browser you authorize for this flow. Never paste passwords or a session cookie.',
    required: true,
    validate: async ({ auth }) => {
        try {
            await apiRequest(auth, 'GET', '/v1/browsers');
            return { valid: true };
        } catch {
            return { valid: false, error: 'Could not validate this Agent Key. Verify the key, browser scope and HTTPS connectivity.' };
        }
    }
});
