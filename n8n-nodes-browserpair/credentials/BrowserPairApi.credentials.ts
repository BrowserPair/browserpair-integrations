import type {
	IAuthenticateGeneric,
	ICredentialTestRequest,
	ICredentialType,
	Icon,
	INodeProperties,
} from 'n8n-workflow';

export class BrowserPairApi implements ICredentialType {
	name = 'browserPairApi';
	displayName = 'BrowserPair API';
	icon: Icon = { light: 'file:../icons/browserpair.svg', dark: 'file:../icons/browserpair.svg' };
	documentationUrl = 'https://docs.browserpair.com/';
	properties: INodeProperties[] = [
		{
			displayName: 'Agent Key',
			name: 'apiKey',
			type: 'string',
			typeOptions: { password: true },
			default: '',
			required: true,
			description: 'A BrowserPair agent key scoped to the Chrome profiles you authorize',
		},
	];
	authenticate: IAuthenticateGeneric = {
		type: 'generic',
		properties: { headers: { Authorization: '=Bearer {{$credentials.apiKey}}' } },
	};
	test: ICredentialTestRequest = {
		request: {
			baseURL: 'https://api.browserpair.com',
			url: '/v1/browsers',
			method: 'GET',
			disableFollowRedirect: true,
		},
	};
}
