import type { IDataObject, IExecuteFunctions } from 'n8n-workflow';
import { NodeOperationError } from 'n8n-workflow';
import { MAX_PAGE_SIZE } from './constants';
import { postoriaApiRequest } from './transport';
import type { PostoriaListResponse } from './types';
import { parsePositiveInteger } from './utils';

export async function getMany<T extends IDataObject = IDataObject>(
	context: IExecuteFunctions,
	itemIndex: number,
	path: string,
	filters: IDataObject,
): Promise<{ data: T[]; hasMore: boolean; conversationVersion?: number }> {
	const returnAll = context.getNodeParameter('returnAll', itemIndex, false);
	const limit = returnAll
		? Infinity
		: parsePositiveInteger(context.getNodeParameter('limit', itemIndex, 50), 'Limit');
	const data: T[] = [];
	const seen = new Set<string>();
	let cursor: string | undefined;
	let conversationVersion: number | undefined;
	let hasMore: boolean;
	do {
		const remaining = limit - data.length;
		const page = await (postoriaApiRequest<PostoriaListResponse<T>>).call(
			context,
			'GET',
			path,
			undefined,
			{ ...filters, limit: Math.min(MAX_PAGE_SIZE, remaining), ...(cursor ? { cursor } : {}) },
		);
		if (!cursor) conversationVersion = page.conversation_version;
		if (page.conversation_version !== conversationVersion) {
			throw new NodeOperationError(
				context.getNode(),
				'Conversation version changed during pagination',
				{ itemIndex },
			);
		}
		data.push(...page.data.slice(0, remaining));
		hasMore = page.pagination.has_more || page.data.length > remaining;
		if (data.length >= limit || !hasMore) break;
		cursor = page.pagination.next_cursor ?? undefined;
		if (!cursor || seen.has(cursor)) {
			throw new NodeOperationError(
				context.getNode(),
				'Postoria returned a missing or repeated pagination cursor',
				{ itemIndex },
			);
		}
		seen.add(cursor);
	} while (data.length < limit);
	return { data, hasMore, conversationVersion };
}
