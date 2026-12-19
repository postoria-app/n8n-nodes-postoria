import type { INodeProperties } from 'n8n-workflow';
import { NETWORK_OPTIONS } from '../shared/constants';

export const accountFilterOptions: INodeProperties[] = [
	{
		displayName: 'Networks',
		name: 'networks',
		type: 'multiOptions',
		options: NETWORK_OPTIONS,
		default: [],
		description: 'Only return results for these networks',
	},
	{
		displayName: 'Social Account Names or IDs',
		name: 'socialAccountIds',
		type: 'multiOptions',
		typeOptions: {
			loadOptionsMethod: 'getSocialAccounts',
			loadOptionsDependsOn: ['workspaceId.value'],
		},
		default: [],
		description:
			'Choose from the list, or specify IDs using an <a href="https://docs.n8n.io/code/expressions/">expression</a>',
	},
];

export function paginationFields(resource: string, operation: string[]): INodeProperties[] {
	const show = { resource: [resource], operation };
	return [
		{
			displayName: 'Return All',
			name: 'returnAll',
			type: 'boolean',
			displayOptions: { show },
			default: false,
			description: 'Whether to return all results or only up to a given limit',
		},
		{
			displayName: 'Limit',
			name: 'limit',
			type: 'number',
			typeOptions: { minValue: 1, maxValue: 10_000 },
			displayOptions: { show: { ...show, returnAll: [false] } },
			default: 50,
			description: 'Max number of results to return',
		},
	];
}

export const resourceProperty: INodeProperties = {
	displayName: 'Resource',
	name: 'resource',
	type: 'options',
	noDataExpression: true,
	options: [
		{ name: 'Analytics', value: 'analytics' },
		{
			name: 'Media',
			value: 'media',
		},
		{
			name: 'Post',
			value: 'post',
		},
		{
			name: 'Queue',
			value: 'queue',
		},
		{
			name: 'Social Account',
			value: 'socialAccount',
		},
		{ name: 'Social Inbox', value: 'socialInbox' },
		{ name: 'Usage', value: 'usage' },
		{
			name: 'Workspace',
			value: 'workspace',
		},
	],
	default: 'post',
};

export const workspaceProperty: INodeProperties = {
	displayName: 'Workspace',
	name: 'workspaceId',
	type: 'resourceLocator',
	default: { mode: 'list', value: '' },
	required: true,
	displayOptions: {
		show: {
			resource: ['post', 'media', 'socialAccount', 'queue', 'analytics', 'socialInbox'],
		},
	},
	modes: [
		{
			displayName: 'From List',
			name: 'list',
			type: 'list',
			typeOptions: {
				searchListMethod: 'searchWorkspaces',
				searchable: true,
				slowLoadNotice: {
					message: 'If loading takes longer than expected, select the workspace by ID',
					timeout: 10_000,
				},
			},
		},
		{
			displayName: 'By ID',
			name: 'id',
			type: 'string',
			placeholder: '123',
			validation: [
				{
					type: 'regex',
					properties: {
						regex: '^[1-9]\\d*$',
						errorMessage: 'The workspace ID must be a positive integer',
					},
				},
			],
		},
	],
};

export const queueLocatorProperty: INodeProperties = {
	displayName: 'Queue',
	name: 'queueId',
	type: 'resourceLocator',
	default: { mode: 'list', value: '' },
	required: true,
	displayOptions: {
		show: {
			resource: ['post'],
			operation: ['create'],
			publishMode: ['queue'],
		},
	},
	modes: [
		{
			displayName: 'From List',
			name: 'list',
			type: 'list',
			typeOptions: {
				searchListMethod: 'searchQueues',
				searchable: true,
				slowLoadNotice: {
					message: 'If loading takes longer than expected, select the queue by ID',
					timeout: 10_000,
				},
			},
		},
		{
			displayName: 'By ID',
			name: 'id',
			type: 'string',
			placeholder: '456',
			validation: [
				{
					type: 'regex',
					properties: {
						regex: '^[1-9]\\d*$',
						errorMessage: 'The queue ID must be a positive integer',
					},
				},
			],
		},
	],
};

export const simplifyPostProperty: INodeProperties = {
	displayName: 'Simplify',
	name: 'simplify',
	type: 'boolean',
	default: true,
	description: 'Whether to return only the post ID, status, date, queue ID, and account results',
	displayOptions: {
		show: {
			resource: ['post'],
			operation: ['create', 'get', 'getMany'],
		},
	},
};
