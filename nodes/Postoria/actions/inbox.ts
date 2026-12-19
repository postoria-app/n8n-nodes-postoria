import type { IDataObject, IExecuteFunctions } from 'n8n-workflow';
import { NodeOperationError } from 'n8n-workflow';
import { getMany } from '../shared/pagination';
import { postoriaApiRequest } from '../shared/transport';
import {
	accountFilters,
	compactObject,
	getWorkspaceId,
	nonNegativeInteger,
	optionalString,
	parameterObject,
} from '../shared/utils';

function inboxId(value: unknown, name: string): string {
	const id = optionalString(value);
	if (!id || !/^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i.test(id)) {
		throw new Error(`${name} must be a Postoria UUID`);
	}
	return id;
}

function requiredText(value: unknown, name: string, limit: number): string {
	if (typeof value !== 'string' || !value.trim() || value.length > limit) {
		throw new Error(`${name} is required and must contain at most ${limit} characters`);
	}
	return value;
}

export async function executeInboxOperation(
	this: IExecuteFunctions,
	itemIndex: number,
): Promise<IDataObject[]> {
	const operation = this.getNodeParameter('operation', itemIndex);
	const base = `/v1/workspaces/${getWorkspaceId(this, itemIndex)}/inbox`;
	const request = (path: string, method: 'GET' | 'POST' | 'PATCH' = 'GET', body?: IDataObject) =>
		(postoriaApiRequest<IDataObject>).call(this, method, base + path, body);
	const list = async (path: string, filters: IDataObject) => {
		const { data, hasMore } = await getMany(this, itemIndex, base + path, filters);
		return data.map((item) => ({ ...item, has_more: hasMore }));
	};

	if (operation === 'getAccounts') {
		return list('/accounts', {});
	}
	if (operation === 'getManyConversations') {
		const filters = parameterObject(this, 'filters', itemIndex);
		const query = compactObject({
			...accountFilters(filters),
			kind: optionalString(filters.kind),
			status: optionalString(filters.status),
		});
		return list('/conversations', query);
	}
	if (operation === 'getReplyOperation') {
		const id = inboxId(this.getNodeParameter('operationId', itemIndex), 'Operation ID');
		return [await request(`/reply-operations/${id}`)];
	}

	const conversationId = inboxId(
		this.getNodeParameter('conversationId', itemIndex),
		'Conversation ID',
	);
	const path = `/conversations/${conversationId}`;
	const observedVersion = () =>
		nonNegativeInteger(this.getNodeParameter('observedVersion', itemIndex), 'Observed Version');

	switch (operation) {
		case 'getConversation':
			return [await request(path)];
		case 'getManyMessages': {
			const { data, hasMore, conversationVersion } = await getMany(
				this,
				itemIndex,
				base + path + '/messages',
				{},
			);
			const metadata = {
				conversation_id: conversationId,
				conversation_version: nonNegativeInteger(conversationVersion, 'Conversation Version'),
				has_more: hasMore,
			};
			if (this.getNodeParameter('splitMessages', itemIndex, false)) {
				return data.map((message) => ({ ...message, ...metadata }));
			}
			return [{ ...metadata, messages: data }];
		}
		case 'getMessage': {
			const id = inboxId(this.getNodeParameter('messageId', itemIndex), 'Message ID');
			return [{ ...(await request(`${path}/messages/${id}`)), conversation_id: conversationId }];
		}
		case 'sendReply': {
			const target = optionalString(this.getNodeParameter('replyToMessageId', itemIndex, ''));
			const body = {
				text: requiredText(this.getNodeParameter('text', itemIndex), 'Text', 10_000),
				idempotency_key: requiredText(
					this.getNodeParameter('idempotencyKey', itemIndex),
					'Idempotency Key',
					128,
				),
				observed_version: observedVersion(),
				...(target ? { reply_to_message_id: inboxId(target, 'Reply to Message ID') } : {}),
			};
			return [await request(path + '/replies', 'POST', body)];
		}
		case 'updateConversation': {
			const resolved = this.getNodeParameter('resolved', itemIndex);
			if (typeof resolved !== 'boolean') {
				throw new NodeOperationError(this.getNode(), 'Resolved must be a boolean', { itemIndex });
			}
			return [await request(path, 'PATCH', { resolved, observed_version: observedVersion() })];
		}
		default:
			throw new NodeOperationError(
				this.getNode(),
				`Unsupported Social Inbox operation: ${operation}`,
				{ itemIndex },
			);
	}
}
