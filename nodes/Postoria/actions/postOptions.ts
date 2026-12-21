import type { IDataObject, IExecuteFunctions } from 'n8n-workflow';
import { jsonParse } from 'n8n-workflow';
import {
	compactObject,
	isRecord,
	optionalString,
	parameterObject,
	parsePositiveInteger,
	parseStringList,
} from '../shared/utils';

type Fields = Record<string, unknown>;

function rows(value: unknown, label: string): Fields[] {
	if (value === undefined || value === null || value === '') return [];
	if (isRecord(value) && Object.keys(value).length === 0) return [];
	let entries = isRecord(value) ? value.items : value;
	if (typeof entries === 'string') {
		entries = jsonParse<unknown>(entries, {
			errorMessage: `${label} must contain a valid JSON array`,
		});
	}
	if (!Array.isArray(entries) || !entries.every(isRecord)) {
		throw new Error(`${label} must contain an array of objects`);
	}
	return entries;
}

function readRows(fields: Fields, key: string, label: string): Fields[] {
	const items = rows(fields[key], label);
	const json = rows(fields[key + 'Json'], label);
	if (items.length && json.length) throw new Error(`Provide ${label} as fields or JSON, not both`);
	return items.length ? items : json;
}

function mediaAttachments(fields: Fields, mediaIds: number[]) {
	const items = readRows(fields, 'media', 'Media Attachments');
	if (items.length && mediaIds.length) {
		throw new Error('Leave Media IDs empty when using Media Attachments');
	}
	return items.map((item) => {
		const mediaId = parsePositiveInteger(item.mediaId ?? item.media_id, 'Media ID');
		const thumbnail = item.thumbnailMediaId ?? item.thumbnail_media_id;
		return {
			media_id: mediaId,
			...(optionalString(thumbnail)
				? { thumbnail_media_id: parsePositiveInteger(thumbnail, 'Thumbnail Media ID') }
				: {}),
		};
	});
}

function coordinate(value: unknown): number | undefined {
	if (!optionalString(value)) return undefined;
	const number = typeof value === 'string' ? Number(value) : value;
	if (typeof number !== 'number' || !Number.isFinite(number) || number < 0 || number > 1) {
		throw new Error('Instagram tag coordinates must be numbers from 0 to 1');
	}
	return number;
}

function instagramCollaborators(value: unknown): string[] {
	if (value === undefined) return [];
	if (
		typeof value !== 'string' &&
		!(Array.isArray(value) && value.every((name) => typeof name === 'string'))
	) {
		throw new Error(
			'Instagram collaborators must be a comma-separated string or an array of strings',
		);
	}
	const names = parseStringList(value);
	if (names.length > 3) throw new Error('Add at most 3 Instagram collaborators');
	return names;
}

function instagramTags(options: Fields, mediaIds: number[], contentType: unknown) {
	const tags = readRows(options, 'userTags', 'User Tags');
	if (tags.length > 20) throw new Error('Add at most 20 Instagram user tags per post');
	const seen = new Set<string>();
	return tags.map((tag) => {
		const mediaId = parsePositiveInteger(tag.mediaId ?? tag.media_id, 'Tagged Media ID');
		if (!mediaIds.includes(mediaId)) {
			throw new Error('Each Instagram tag must reference media attached to this post');
		}
		const username = typeof tag.username === 'string' ? tag.username.trim() : undefined;
		if (!username || !/^[A-Za-z_][A-Za-z0-9_.]{0,29}$/.test(username)) {
			throw new Error('Use an Instagram username without @, up to 30 characters');
		}
		const key = `${mediaId}:${username.toLowerCase()}`;
		if (seen.has(key)) throw new Error('Tag each Instagram username only once per media item');
		seen.add(key);

		const x = coordinate(tag.x);
		const y = coordinate(tag.y);
		if (
			(x === undefined) !== (y === undefined) ||
			((contentType === 'image' || contentType === 'carousel') && x === undefined)
		) {
			throw new Error('Include both X and Y coordinates for Instagram photo tags');
		}
		if ((contentType === 'video' || contentType === 'reel') && x !== undefined) {
			throw new Error('Omit coordinates for Instagram video tags');
		}
		return compactObject({ media_id: mediaId, username, x, y });
	});
}

function locationOptions(options: Fields) {
	const id = optionalString(options.locationId);
	if (
		id &&
		(!/^(?!0+$)[0-9]{1,64}$/.test(id) ||
			(typeof options.locationId === 'number' && !Number.isSafeInteger(options.locationId)))
	) {
		throw new Error('Provide Location ID as a positive numeric string of up to 64 digits');
	}
	return {
		location_id: id,
		also_publish_media_to_stories: options.alsoPublishMediaToStories,
	};
}

export function buildPostOptions(
	context: IExecuteFunctions,
	itemIndex: number,
	fields: Fields,
	mediaIds: number[],
): IDataObject {
	const media = mediaAttachments(fields, mediaIds);
	const instagram = parameterObject(context, 'instagramOptions', itemIndex);
	const pinterest = parameterObject(context, 'pinterestOptions', itemIndex);
	const google = parameterObject(context, 'googleBusinessProfileOptions', itemIndex);
	const tumblr = parameterObject(context, 'tumblrOptions', itemIndex);
	const taggedMedia = media.length ? media.map((item) => item.media_id) : mediaIds;
	const buttonType = optionalString(google.buttonType);
	const buttonUrl = optionalString(google.buttonUrl);
	if (buttonType && buttonType !== 'CALL' && !buttonUrl) {
		throw new Error('Button URL is required for every Google Business Profile button except Call');
	}
	return compactObject({
		media_ids: mediaIds,
		media,
		is_ai_generated: fields.isAiGenerated,
		facebook: locationOptions(parameterObject(context, 'facebookOptions', itemIndex)),
		instagram: {
			...locationOptions(instagram),
			collaborators: instagramCollaborators(instagram.collaborators),
			is_paid_partnership: instagram.isPaidPartnership,
			user_tags: instagramTags(instagram, taggedMedia, fields.contentType),
			publish_as_trial_reel: instagram.publishAsTrialReel,
			auto_share_if_performs_well: instagram.autoShareIfPerformsWell,
		},
		pinterest: {
			title: optionalString(pinterest.title),
			website: optionalString(pinterest.website),
			alt_text: optionalString(pinterest.altText),
		},
		google_business_profile: { button_type: buttonType, button_url: buttonUrl },
		tumblr: { tags: parseStringList(tumblr.tags) },
	});
}
