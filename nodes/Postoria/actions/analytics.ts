import type { IDataObject, IExecuteFunctions } from 'n8n-workflow';
import { NodeOperationError } from 'n8n-workflow';
import { toUtcIso } from '../shared/dateTime';
import { getMany } from '../shared/pagination';
import { postoriaApiRequest } from '../shared/transport';
import {
	accountFilters,
	compactObject,
	getWorkspaceId,
	parameterObject,
	parsePositiveIntegerList,
} from '../shared/utils';

function calendarDate(input: unknown): string {
	const date = String(input).trim();
	if (
		!/^\d{4}-\d{2}-\d{2}$/.test(date) ||
		!Number.isFinite(Date.parse(date)) ||
		new Date(date).toISOString().slice(0, 10) !== date
	) {
		throw new Error('Use a valid calendar date in YYYY-MM-DD format');
	}
	return date;
}

function checkPeriod(start: string, end: string): void {
	const duration = Date.parse(end) - Date.parse(start);
	if (duration <= 0 || duration > 366 * 86_400_000) {
		throw new Error('The end must be after the start and at most 366 days later');
	}
}

export async function executeAnalyticsOperation(
	this: IExecuteFunctions,
	itemIndex: number,
): Promise<IDataObject[]> {
	const operation = this.getNodeParameter('operation', itemIndex);
	const base = `/v1/workspaces/${getWorkspaceId(this, itemIndex)}/analytics`;
	const summaryOptions = () =>
		compactObject({
			granularity: this.getNodeParameter('granularity', itemIndex, ''),
			group_by: this.getNodeParameter('groupBy', itemIndex, ''),
		});
	const rows = async (path: string, query: IDataObject) => {
		const response = await (postoriaApiRequest<{ data: IDataObject[]; timezone?: string }>).call(
			this,
			'GET',
			base + path,
			undefined,
			query,
		);
		return response.timezone
			? response.data.map((row) => ({ ...row, timezone: response.timezone }))
			: response.data;
	};

	switch (operation) {
		case 'getPostAnalytics': {
			const ids = parsePositiveIntegerList(this.getNodeParameter('postIds', itemIndex), 'Post IDs');
			if (!ids.length || ids.length > 100) {
				throw new NodeOperationError(
					this.getNode(),
					'Provide 1 to 100 distinct Postoria post IDs',
					{ itemIndex },
				);
			}
			return rows('/posts', { post_ids: ids });
		}
		case 'getPostPerformanceSummary': {
			const from = toUtcIso(
				String(this.getNodeParameter('publishedFrom', itemIndex)),
				this.getTimezone(),
			);
			const to = toUtcIso(
				String(this.getNodeParameter('publishedTo', itemIndex)),
				this.getTimezone(),
			);
			checkPeriod(from, to);
			return rows('/post-performance/summary', {
				published_from: from,
				published_to: to,
				...summaryOptions(),
			});
		}
		case 'getAccountAnalytics':
		case 'getAccountPerformanceSummary': {
			const from = calendarDate(this.getNodeParameter('dateFrom', itemIndex));
			const to = calendarDate(this.getNodeParameter('dateTo', itemIndex));
			checkPeriod(from, to);
			const query = {
				date_from: from,
				date_to: to,
				...accountFilters(parameterObject(this, 'filters', itemIndex)),
			};
			if (operation === 'getAccountAnalytics') {
				return (await getMany(this, itemIndex, base + '/accounts', query)).data;
			}
			return rows('/account-performance/summary', { ...query, ...summaryOptions() });
		}
		default:
			throw new NodeOperationError(
				this.getNode(),
				`Unsupported Analytics operation: ${operation}`,
				{ itemIndex },
			);
	}
}
