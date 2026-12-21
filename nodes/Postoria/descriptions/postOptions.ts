import type { INodeProperties } from 'n8n-workflow';

const mediaId: INodeProperties = {
	displayName: 'Media ID',
	name: 'mediaId',
	type: 'number',
	required: true,
	typeOptions: { minValue: 1 },
	default: 0,
	description: 'Postoria media ID returned by the Media operation',
};

export const mediaAttachmentFields: INodeProperties[] = [
	{
		displayName: 'Media Attachments',
		name: 'media',
		type: 'fixedCollection',
		typeOptions: { multipleValues: true, sortable: true },
		placeholder: 'Add Attachment',
		default: {},
		description:
			'Ordered attachments with optional video covers. Leave Media IDs empty when using attachments.',
		options: [
			{
				displayName: 'Attachment',
				name: 'items',
				values: [
					mediaId,
					{
						displayName: 'Thumbnail Media ID',
						name: 'thumbnailMediaId',
						type: 'string',
						default: '',
						description:
							'Optional ready image ID for this video. Use its generated thumbnail_media_id or a separate image. TikTok requires a generated frame.',
					},
				],
			},
		],
	},
	{
		displayName: 'Media Attachments (JSON)',
		name: 'mediaJson',
		type: 'json',
		default: '[]',
		description:
			'Array of objects with media_id and optional thumbnail_media_id. Leave Media IDs and Media Attachments empty.',
	},
];

const locationId: INodeProperties = {
	displayName: 'Location ID',
	name: 'locationId',
	type: 'string',
	default: '',
	description: 'Facebook Page ID for the physical location, as a string of up to 64 digits',
};
const alsoPublish: INodeProperties = {
	displayName: 'Also Publish Media to Stories',
	name: 'alsoPublishMediaToStories',
	type: 'boolean',
	default: false,
	description: 'Whether to publish each media item as a Story in addition to the regular post',
};

const userTags: INodeProperties = {
	displayName: 'User Tags',
	name: 'userTags',
	type: 'fixedCollection',
	typeOptions: { multipleValues: true },
	default: {},
	placeholder: 'Add Tag',
	description:
		'Up to 20 tags. Include both coordinates for photos. Omit them for video or Reels. Only photos can be tagged in carousels.',
	options: [
		{
			displayName: 'Tag',
			name: 'items',
			values: [
				mediaId,
				{
					displayName: 'Username',
					name: 'username',
					type: 'string',
					default: '',
					required: true,
					description: 'Instagram username without @',
				},
				{
					displayName: 'X',
					name: 'x',
					type: 'string',
					default: '',
					placeholder: '0.5',
					description: 'Horizontal position from 0 (left) to 1 (right)',
				},
				{
					displayName: 'Y',
					name: 'y',
					type: 'string',
					default: '',
					placeholder: '0.5',
					description: 'Vertical position from 0 (top) to 1 (bottom)',
				},
			],
		},
	],
};

function networkOptions(
	displayName: string,
	name: string,
	options: INodeProperties[],
): INodeProperties {
	return {
		displayName,
		name,
		type: 'collection',
		placeholder: 'Add Option',
		displayOptions: { show: { resource: ['post'], operation: ['create'] } },
		default: {},
		options,
	};
}

export const networkProperties: INodeProperties[] = [
	networkOptions('Facebook Options', 'facebookOptions', [alsoPublish, locationId]),
	networkOptions('Google Business Profile Options', 'googleBusinessProfileOptions', [
		{
			displayName: 'Button Type',
			name: 'buttonType',
			type: 'options',
			default: 'LEARN_MORE',
			options: [
				{ name: 'Book', value: 'BOOK' },
				{ name: 'Call', value: 'CALL' },
				{ name: 'Learn More', value: 'LEARN_MORE' },
				{ name: 'Order', value: 'ORDER' },
				{ name: 'Shop', value: 'SHOP' },
				{ name: 'Sign Up', value: 'SIGN_UP' },
			],
		},
		{
			displayName: 'Button URL',
			name: 'buttonUrl',
			type: 'string',
			default: '',
			description:
				'Required for every button except Call. Use an HTTP(S) URL or {{location.website_url}}.',
		},
	]),
	networkOptions('Instagram Options', 'instagramOptions', [
		alsoPublish,
		{
			displayName: 'Auto Share If Performs Well',
			name: 'autoShareIfPerformsWell',
			type: 'boolean',
			default: false,
			description:
				'Whether to let Instagram share a successful Trial Reel with followers automatically',
		},
		{
			displayName: 'Collaborators',
			name: 'collaborators',
			type: 'string',
			default: '',
			description:
				'Up to three Instagram usernames without @, separated by commas or supplied as an array',
		},
		locationId,
		{
			displayName: 'Paid Partnership',
			name: 'isPaidPartnership',
			type: 'boolean',
			default: false,
			description: 'Whether to request the Paid partnership label on Instagram',
		},
		{
			displayName: 'Publish as Trial Reel',
			name: 'publishAsTrialReel',
			type: 'boolean',
			default: false,
			description: 'Whether to publish one video as a Trial Reel on an eligible Instagram account',
		},
		userTags,
		{
			displayName: 'User Tags (JSON)',
			name: 'userTagsJson',
			type: 'json',
			default: '[]',
			description:
				'Array of objects with media_id, username and optional x and y. Leave User Tags empty.',
		},
	]),
	networkOptions('Pinterest Options', 'pinterestOptions', [
		{
			displayName: 'Alt Text',
			name: 'altText',
			type: 'string',
			default: '',
			description: 'Alternative text describing the Pin image',
		},
		{ displayName: 'Title', name: 'title', type: 'string', default: '' },
		{
			displayName: 'Website',
			name: 'website',
			type: 'string',
			default: '',
			description: 'Destination URL for the Pin',
		},
	]),
	networkOptions('Tumblr Options', 'tumblrOptions', [
		{
			displayName: 'Tags',
			name: 'tags',
			type: 'string',
			default: '',
			description: 'Comma-separated Tumblr tags or an array of tags',
		},
	]),
];
