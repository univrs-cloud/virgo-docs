import * as apps from './apps.mjs';
import { adoptedPeers, externalPeers } from './network.mjs';

const MINUTE = 60 * 1000;
const DAY = 24 * 60 * MINUTE;
const GIB = 1024 ** 3;
const REPLICATED_APPS = [apps.EXAMPLE_APP, 'pihole'];
const NOT_REPLICATED_APP = 'gitea';
const NOT_REPLICATED_FOLDER = 'Public';
const SOURCE_ID = adoptedPeers()[0].id;
const EXTERNAL_ID = externalPeers()[0].id;

const oldestSnapshotAt = () => {
	const stamps = Object.values(apps.appSnapshots(apps.EXAMPLE_APP)).map((snapshot) => { return snapshot.snapshotName.match(/\d{4}-\d{2}-\d{2}_\d{2}:\d{2}:\d{2}/)[0]; });
	return Date.parse(`${stamps.sort()[0].replace('_', 'T')}Z`);
};

const sent = (now) => {
	return {
		[`messier/apps/${apps.EXAMPLE_APP}`]: [
			{ nodeId: SOURCE_ID, isEnabled: true, state: 'succeeded', sent: null, total: null, error: null, lastAttemptAt: null, nextAttemptAt: null, lastSucceededAt: now - 38 * MINUTE, oldestSnapshotAt: oldestSnapshotAt(), isBehind: false },
			{ nodeId: EXTERNAL_ID, isEnabled: true, state: 'running', sent: 41.6 * GIB, total: 96.4 * GIB, error: null, lastAttemptAt: now - 52 * MINUTE, nextAttemptAt: null, lastSucceededAt: now - DAY, oldestSnapshotAt: oldestSnapshotAt(), isBehind: false }
		],
		'messier/apps/pihole': [
			{ nodeId: SOURCE_ID, isEnabled: true, state: 'succeeded', sent: null, total: null, error: null, lastAttemptAt: null, nextAttemptAt: null, lastSucceededAt: now - 38 * MINUTE, oldestSnapshotAt: oldestSnapshotAt(), isBehind: false }
		]
	};
};

const problem = (nodeId, state, isBehind, now) => {
	return { nodeId, isEnabled: true, state, sent: null, total: null, error: (state === 'failed' ? 'Could not reach the node.' : null), lastAttemptAt: now - 4 * MINUTE, nextAttemptAt: now + 6 * MINUTE, lastSucceededAt: now - 2 * DAY, oldestSnapshotAt: oldestSnapshotAt(), isBehind };
};

const problems = (now) => {
	return {
		[`messier/apps/${apps.EXAMPLE_APP}`]: [problem(SOURCE_ID, 'failed', true, now)],
		'messier/apps/pihole': [problem(SOURCE_ID, 'failed', true, now)],
		'messier/folders/photos': [problem(SOURCE_ID, 'succeeded', true, now), problem(EXTERNAL_ID, 'succeeded', true, now)]
	};
};

const withNotReplicated = (node, now) => {
	const datasets = [
		...REPLICATED_APPS.map((name) => { return `messier/apps/${name}`; }),
		...node.shares.filter((share) => { return share.dataset && share.comment !== NOT_REPLICATED_FOLDER; }).map((share) => { return share.dataset; })
	];
	return {
		...node,
		configured: node.configured.map((entry) => { return (entry.name === NOT_REPLICATED_APP ? { ...entry, hasDataset: true } : entry); }),
		replications: Object.fromEntries(datasets.map((dataset) => {
			return [dataset, [{ nodeId: SOURCE_ID, isEnabled: true, state: 'succeeded', sent: null, total: null, error: null, lastAttemptAt: null, nextAttemptAt: null, lastSucceededAt: now - 38 * MINUTE, oldestSnapshotAt: oldestSnapshotAt(), isBehind: false }]];
		}))
	};
};

const withoutHere = (node) => {
	return {
		...node,
		configured: node.configured.map((entry) => { return (entry.name === NOT_REPLICATED_APP ? { ...entry, hasDataset: false } : entry); }),
		shares: node.shares.map((share) => { return (share.comment === NOT_REPLICATED_FOLDER ? { ...share, hasDataset: false } : share); })
	};
};

const asReplica = (appState) => {
	const replicated = [...REPLICATED_APPS, NOT_REPLICATED_APP];
	return {
		...appState,
		configured: appState.configured.map((entry) => {
			if (entry.name === NOT_REPLICATED_APP) {
				return { ...entry, hasDataset: true, replicaOf: null };
			}
			return (REPLICATED_APPS.includes(entry.name) ? { ...entry, hasDataset: true, replicaOf: SOURCE_ID } : entry);
		}),
		containers: appState.containers.filter((container) => { return !replicated.includes(container.labels.comDockerComposeProject); }),
		appsResourceMetrics: appState.appsResourceMetrics.map((metrics) => {
			return (replicated.includes(metrics.name) ? { ...metrics, cpu: { percent: 0 }, memory: { usage: 0, percent: 0 }, network: { rx: 0, tx: 0 }, containers: [] } : metrics);
		})
	};
};

const received = (now) => {
	return Object.fromEntries(REPLICATED_APPS.map((name) => {
		const dataset = `messier/apps/${name}`;
		return [dataset, { dataset, sourceId: SOURCE_ID, isEnabled: true, state: 'succeeded', isBehind: false, error: null, lastSucceededAt: now - 38 * MINUTE, receivedAt: now - 2 * MINUTE, isDisconnected: false }];
	}));
};

export {
	REPLICATED_APPS,
	NOT_REPLICATED_APP,
	sent,
	problems,
	withNotReplicated,
	withoutHere,
	asReplica,
	received
};
