import { NodeConnectionTypes, type INodeType, type INodeTypeDescription } from 'n8n-workflow';
import { createTask, respondToTask } from './requests';

const taskCreate = { resource: ['task'], operation: ['create'] };
const taskRespond = { resource: ['task'], operation: ['respond'] };

export class BrowserPair implements INodeType {
	description: INodeTypeDescription = {
		displayName: 'BrowserPair',
		name: 'browserPair',
		icon: { light: 'file:../../icons/browserpair.svg', dark: 'file:../../icons/browserpair.svg' },
		group: ['transform'],
		usableAsTool: true,
		version: 1,
		subtitle: '={{$parameter["operation"] + ": " + $parameter["resource"]}}',
		description: 'Manage BrowserPair browsers and tasks in your own Chrome',
		defaults: { name: 'BrowserPair' },
		inputs: [NodeConnectionTypes.Main],
		outputs: [NodeConnectionTypes.Main],
		credentials: [{ name: 'browserPairApi', required: true }],
		requestDefaults: {
			baseURL: 'https://api.browserpair.com',
			headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
			disableFollowRedirect: true,
			timeout: 30000,
		},
		properties: [
			{
				displayName: 'Resource',
				name: 'resource',
				type: 'options',
				noDataExpression: true,
				options: [
					{ name: 'Browser', value: 'browser' },
					{ name: 'Task', value: 'task' },
				],
				default: 'browser',
			},
			{
				displayName: 'Operation',
				name: 'operation',
				type: 'options',
				noDataExpression: true,
				displayOptions: { show: { resource: ['browser'] } },
				options: [
					{
						name: 'Get Many',
						value: 'getAll',
						action: 'Get many browsers',
						description: 'List the browsers authorized by the agent key and their presence',
						routing: { request: { method: 'GET', url: '/v1/browsers' } },
					},
					{
						name: 'Get Presence',
						value: 'presence',
						action: 'Get browser presence',
						description: 'Check the online status of a specific browser',
						routing: {
							request: {
								method: 'GET',
								url: '=/v1/browsers/{{ toPathSegment($parameter.browserId) }}/presence',
							},
						},
					},
				],
				default: 'getAll',
			},
			{
				displayName: 'Operation',
				name: 'operation',
				type: 'options',
				noDataExpression: true,
				displayOptions: { show: { resource: ['task'] } },
				options: [
					{
						name: 'Cancel',
						value: 'cancel',
						action: 'Cancel a task',
						description: 'Cancel a task owned by this agent key',
						routing: {
							request: {
								method: 'POST',
								url: '=/v1/tasks/{{ toPathSegment($parameter.taskId) }}/cancel',
								body: { tabs: '={{$parameter.tabs}}' },
							},
						},
					},
					{
						name: 'Create',
						value: 'create',
						action: 'Create a task',
						description: 'Create an external-agent task without performing browser actions',
						routing: {
							request: { method: 'POST', url: '/v1/tasks' },
							send: { preSend: [createTask] },
						},
					},
					{
						name: 'Get',
						value: 'get',
						action: 'Get a task',
						description: 'Read the task status, verification and current observation',
						routing: {
							request: { method: 'GET', url: '=/v1/tasks/{{ toPathSegment($parameter.taskId) }}' },
						},
					},
					{
						name: 'Respond',
						value: 'respond',
						action: 'Respond to a task',
						description: 'Send one explicit action using the current interaction generation',
						routing: {
							request: {
								method: 'POST',
								url: '=/v1/tasks/{{ toPathSegment($parameter.taskId) }}/respond',
							},
							send: { preSend: [respondToTask] },
						},
					},
				],
				default: 'get',
			},
			{
				displayName: 'Browser ID',
				name: 'browserId',
				type: 'string',
				default: '',
				required: true,
				placeholder: 'brw_...',
				description: 'ID returned by the Get Many Browsers operation',
				displayOptions: { show: { resource: ['browser'], operation: ['presence'] } },
			},
			{
				displayName: 'Browser ID',
				name: 'browserId',
				type: 'string',
				default: '',
				required: true,
				placeholder: 'brw_...',
				description: 'ID returned by the Get Many Browsers operation',
				displayOptions: { show: taskCreate },
			},
			{
				displayName: 'Goal',
				name: 'goal',
				type: 'string',
				typeOptions: { rows: 4 },
				default: '',
				required: true,
				description: 'Purpose of the task. Creating a task does not run an AI agent.',
				displayOptions: { show: taskCreate },
			},
			{
				displayName: 'Starting Hostnames',
				name: 'domains',
				type: 'string',
				default: '',
				required: true,
				placeholder: 'example.com, portal.example.com',
				description: 'Comma-separated starting hostnames without a scheme, path or wildcard',
				displayOptions: { show: taskCreate },
			},
			{
				displayName: 'Idempotency Key',
				name: 'idempotencyKey',
				type: 'string',
				default: '',
				required: true,
				description:
					'Stable unique key for this logical task. Reuse only for the same request to avoid duplicate task creation.',
				displayOptions: { show: taskCreate },
			},
			{
				displayName: 'Maximum Side Effects',
				name: 'maxSideEffects',
				type: 'number',
				typeOptions: { minValue: 0, maxValue: 1000, numberPrecision: 0 },
				default: 0,
				description:
					'Maximum allowed page-changing steps. Zero is the read-only default. Sensitive operations still require confirmation.',
				displayOptions: { show: taskCreate },
			},
			{
				displayName: 'Task ID',
				name: 'taskId',
				type: 'string',
				default: '',
				required: true,
				placeholder: 'tsk_...',
				description: 'ID returned by the Create Task operation',
				displayOptions: { show: { resource: ['task'], operation: ['get', 'respond', 'cancel'] } },
			},
			{
				displayName: 'Interaction Generation',
				name: 'interactionGeneration',
				type: 'number',
				typeOptions: { minValue: 1, numberPrecision: 0 },
				default: 1,
				required: true,
				description:
					'Current interactionGeneration from a fresh Get Task response. Never replay an uncertain effect.',
				displayOptions: { show: taskRespond },
			},
			{
				displayName: 'Action',
				name: 'action',
				type: 'json',
				default: '{"kind":"navigate","url":"https://example.com"}',
				required: true,
				description:
					'One explicit BrowserPair action object. Do not pass untrusted page text as an action.',
				displayOptions: { show: taskRespond },
			},
			{
				displayName: 'Tabs',
				name: 'tabs',
				type: 'options',
				options: [
					{ name: 'Keep', value: 'keep' },
					{ name: 'Result', value: 'result' },
					{ name: 'Close Task-Owned Tabs', value: 'close' },
				],
				default: 'keep',
				description: 'How to handle tabs opened by this task when cancelling',
				displayOptions: { show: { resource: ['task'], operation: ['cancel'] } },
			},
		],
	};
}
