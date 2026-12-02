import { NodeOperationError } from 'n8n-workflow';
import type { IDataObject, IExecuteSingleFunctions, IHttpRequestOptions } from 'n8n-workflow';

const START_CONFIRMATIONS = [
	'communication',
	'publish',
	'destructive',
	'authentication',
	'payment',
	'account_security',
];
const RESPONSE_KINDS = new Set([
	'navigate',
	'click',
	'fill',
	'select',
	'press',
	'done',
	'blocked',
	'handoff',
]);

function fail(context: IExecuteSingleFunctions, message: string): never {
	throw new NodeOperationError(context.getNode(), message, { itemIndex: context.getItemIndex() });
}

export async function createTask(
	this: IExecuteSingleFunctions,
	request: IHttpRequestOptions,
): Promise<IHttpRequestOptions> {
	const browserId = String(this.getNodeParameter('browserId', '')).trim();
	const goal = String(this.getNodeParameter('goal', '')).trim();
	const key = String(this.getNodeParameter('idempotencyKey', '')).trim();
	const domains = [
		...new Set(
			String(this.getNodeParameter('domains', ''))
				.split(',')
				.map((d) => d.trim().toLowerCase()),
		),
	];
	const maxSideEffects = this.getNodeParameter('maxSideEffects', 0);
	if (!/^brw_[A-Za-z0-9_-]+$/.test(browserId)) fail(this, 'Enter a BrowserPair browser ID');
	if (!goal || goal.length > 16000) fail(this, 'Goal must contain 1 to 16000 characters');
	if (!/^[A-Za-z0-9._:-]{8,200}$/.test(key))
		fail(
			this,
			'Use an idempotency key of 8 to 200 letters, digits, dots, underscores, colons or hyphens',
		);
	if (
		!domains.length ||
		domains.length > 128 ||
		domains.some(
			(d) =>
				d.length > 253 ||
				!/^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/.test(
					d,
				),
		)
	)
		fail(this, 'Enter comma-separated hostnames without schemes, paths or wildcards');
	if (
		typeof maxSideEffects !== 'number' ||
		!Number.isInteger(maxSideEffects) ||
		maxSideEffects < 0 ||
		maxSideEffects > 1000
	)
		fail(this, 'Maximum side effects must be an integer from 0 to 1000');
	request.headers = { ...request.headers, 'Idempotency-Key': key };
	request.body = {
		browserId,
		goal,
		contract: {
			domains,
			confirmations: START_CONFIRMATIONS,
			maxSideEffects,
		},
	};
	return request;
}

export async function respondToTask(
	this: IExecuteSingleFunctions,
	request: IHttpRequestOptions,
): Promise<IHttpRequestOptions> {
	const generation = this.getNodeParameter('interactionGeneration', 0);
	if (typeof generation !== 'number' || !Number.isSafeInteger(generation) || generation < 1)
		fail(this, 'Use the current interaction generation from Get Task');
	const raw = this.getNodeParameter('action', '{}');
	let action: IDataObject;
	try {
		const value = typeof raw === 'string' ? JSON.parse(raw) : raw;
		if (typeof value !== 'object' || value === null || Array.isArray(value))
			fail(this, 'Action must be a JSON object');
		action = value as IDataObject;
	} catch {
		fail(this, 'Action must be a valid JSON object');
	}
	if (typeof action.kind !== 'string' || !RESPONSE_KINDS.has(action.kind))
		fail(this, 'Unsupported action kind; use the BrowserPair MCP client for other actions');
	if (action.kind === 'done') {
		const expected = action.expectedOutcome as IDataObject | undefined;
		if (
			!expected ||
			!Array.isArray(expected.criteria) ||
			expected.criteria.length < 1 ||
			expected.criteria.length > 6
		)
			fail(this, 'Done requires one to six independently verifiable outcome criteria');
	}
	if (action.kind === 'navigate') {
		if (typeof action.url !== 'string' || !/^https:\/\//i.test(action.url))
			fail(this, 'Navigate requires an HTTPS URL');
	}
	request.body = { interactionGeneration: generation, action };
	return request;
}
