import { createPiece, PieceCategory } from '@activepieces/pieces-framework';
import { browserpairAuth } from './lib/auth';
import { listBrowsers } from './lib/actions/list-browsers';
import { getPresence } from './lib/actions/get-presence';
import { startTask } from './lib/actions/start-task';
import { getTask } from './lib/actions/get-task';
import { respondTask } from './lib/actions/respond-task';
import { cancelTask } from './lib/actions/cancel-task';

export const browserpair = createPiece({
    displayName: 'BrowserPair',
    description: 'Connect authorized Chrome profiles to workflows and AI agents using read-only browser tasks with verified outcomes.',
    logoUrl: 'https://raw.githubusercontent.com/BrowserPair/browserpair-integrations/270f70e0960f4e8a9f1949d82ea3681c5d451026/openclaw/assets/icon.png',
    minimumSupportedRelease: '0.94.0',
    categories: [PieceCategory.DEVELOPER_TOOLS],
    authors: ['browserpair-dev'],
    auth: browserpairAuth,
    actions: [listBrowsers, getPresence, startTask, getTask, respondTask, cancelTask],
    triggers: []
});
