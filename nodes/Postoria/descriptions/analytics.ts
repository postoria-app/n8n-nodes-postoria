import type { INodeProperties } from 'n8n-workflow';
import { accountFilterOptions, paginationFields } from './common';

const resource = ['analytics'];
const accountData = {
	resource,
	operation: ['getAccountAnalytics', 'getAccountPerformanceSummary'],
};
const postSummary = { resource, operation: ['getPostPerformanceSummary'] };

function summaryFields(post: boolean): INodeProperties[] {
	const show = post ? postSummary : { resource, operation: ['getAccountPerformanceSummary'] };
	return [
		{
			displayName: 'Granularity',
			name: 'granularity',
			type: 'options',
			displayOptions: { show },
			options: [
				{ name: 'Entire Period', value: '' },
				...(post ? [{ name: 'Hour', value: 'hour' }] : []),
				{ name: 'Day', value: 'day' },
				{ name: 'Month', value: 'month' },
				{ name: 'Year', value: 'year' },
			],
			default: '',
			description: post
				? 'Time buckets in the workspace timezone'
				: 'Calendar buckets using source dates',
		},
		{
			displayName: 'Group By',
			name: 'groupBy',
			type: 'options',
			displayOptions: { show },
			options: [
				{ name: 'None', value: '' },
				...(post ? [{ name: 'Content Type', value: 'content_type' }] : []),
				{ name: 'Network', value: 'network' },
				{ name: 'Social Account', value: 'social_account' },
			],
			default: '',
		},
	];
}

export const analyticsProperties: INodeProperties[] = [
	{
		displayName: 'Operation',
		name: 'operation',
		type: 'options',
		noDataExpression: true,
		displayOptions: { show: { resource } },
		options: [
			{
				name: 'Get Account Analytics',
				value: 'getAccountAnalytics',
				action: 'Get daily account analytics',
				description: 'Get stored daily metrics by social account',
			},
			{
				name: 'Get Account Performance Summary',
				value: 'getAccountPerformanceSummary',
				action: 'Get account performance summary',
				description: 'Summarize account metrics over a calendar date range',
			},
			{
				name: 'Get Post Analytics',
				value: 'getPostAnalytics',
				action: 'Get post analytics',
				description: 'Get the latest metrics for selected posts by social account',
			},
			{
				name: 'Get Post Performance Summary',
				value: 'getPostPerformanceSummary',
				action: 'Get post performance summary',
				description: 'Summarize performance of posts published during a time interval',
			},
		],
		default: 'getPostAnalytics',
	},
	{
		displayName: 'Post IDs',
		name: 'postIds',
		type: 'string',
		required: true,
		default: '',
		placeholder: '101, 102',
		displayOptions: { show: { resource, operation: ['getPostAnalytics'] } },
		description: 'Supply 1 to 100 Postoria post IDs, separated by commas or as an array expression',
	},
	{
		displayName: 'Published From',
		name: 'publishedFrom',
		type: 'dateTime',
		displayOptions: { show: postSummary },
		required: true,
		default: '',
		description:
			'Inclusive start of the publication interval. Local times use the workflow timezone.',
	},
	{
		displayName: 'Published To',
		name: 'publishedTo',
		type: 'dateTime',
		displayOptions: { show: postSummary },
		required: true,
		default: '',
		description: 'Exclusive end of the publication interval, up to 366 days after the start',
	},
	{
		displayName: 'Date From',
		name: 'dateFrom',
		type: 'string',
		displayOptions: { show: accountData },
		required: true,
		default: '',
		placeholder: '2026-01-01',
		description: 'Inclusive start date in YYYY-MM-DD format, without timezone conversion',
	},
	{
		displayName: 'Date To',
		name: 'dateTo',
		type: 'string',
		displayOptions: { show: accountData },
		required: true,
		default: '',
		placeholder: '2026-02-01',
		description: 'Exclusive end date in YYYY-MM-DD format, up to 366 days after the start',
	},
	...summaryFields(true),
	...summaryFields(false),
	...paginationFields('analytics', ['getAccountAnalytics']),
	{
		displayName: 'Filters',
		name: 'filters',
		type: 'collection',
		placeholder: 'Add Filter',
		displayOptions: { show: accountData },
		default: {},
		options: accountFilterOptions,
	},
];
