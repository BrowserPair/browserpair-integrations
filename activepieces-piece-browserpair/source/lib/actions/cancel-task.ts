import { createAction, Property } from '@activepieces/pieces-framework';
import { browserpairAuth } from '../auth';
import { apiRequest, noRetry, taskId } from '../common/client';
export const cancelTask = createAction({
    auth: browserpairAuth, name: 'cancel_task', classification: 'DESTRUCTIVE',
    displayName: 'Cancel Task', description: 'Stop a known task and release its browser. Does not undo website effects.',
    audience: 'both',
    aiMetadata: { description: 'Cancel the specified task only when the user requests it or the workflow explicitly requires cleanup. Cancellation cannot undo previous effects; read state after an uncertain response.', idempotent: false },
    errorHandlingOptions: noRetry,
    props: { task_id: Property.ShortText({ displayName: 'Task ID', required: true }) },
    async run(context) {
        return apiRequest(context.auth.secret_text, 'POST', '/v1/tasks/' + taskId(context.propsValue.task_id) + '/cancel');
    }
});
