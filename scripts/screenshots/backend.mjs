import fs from 'node:fs';
import http from 'node:http';
import { createRequire } from 'node:module';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const MIME_TYPES = {
	'.css': 'text/css',
	'.html': 'text/html',
	'.ico': 'image/x-icon',
	'.js': 'text/javascript',
	'.json': 'application/json',
	'.png': 'image/png',
	'.svg': 'image/svg+xml',
	'.ttf': 'font/ttf',
	'.webmanifest': 'application/manifest+json',
	'.woff': 'font/woff',
	'.woff2': 'font/woff2'
};

const APP_ICONS_PATH = '/assets/img/apps/';
const SHORTCUT_ICONS_PATH = '/assets/img/shortcuts/';
const SHORTCUT_ICONS_CDN = 'https://cdn.jsdelivr.net/gh/homarr-labs/dashboard-icons';

const serveShortcutIcon = async (file, response) => {
	const extension = path.extname(file).slice(1).toLowerCase();
	const upstream = await fetch(`${SHORTCUT_ICONS_CDN}/${extension}/${file}`).catch(() => { return null; });
	if (!upstream?.ok) {
		response.writeHead(404);
		response.end();
		return;
	}

	response.writeHead(200, { 'Content-Type': MIME_TYPES[`.${extension}`] || 'application/octet-stream' });
	response.end(Buffer.from(await upstream.arrayBuffer()));
};

const serveFile = (root, iconsDir, request, response) => {
	const pathname = decodeURIComponent(new URL(request.url, 'http://localhost').pathname);
	if (pathname.startsWith(SHORTCUT_ICONS_PATH)) {
		serveShortcutIcon(path.basename(pathname), response);
		return;
	}

	let file = (pathname.startsWith(APP_ICONS_PATH) ? path.join(iconsDir, pathname.slice(APP_ICONS_PATH.length)) : path.join(root, pathname));
	if (pathname.startsWith(APP_ICONS_PATH) && file.startsWith(iconsDir) && fs.existsSync(file)) {
		response.writeHead(200, { 'Content-Type': MIME_TYPES[path.extname(file).toLowerCase()] || 'application/octet-stream' });
		fs.createReadStream(file).pipe(response);
		return;
	}

	file = path.join(root, pathname);
	if (!file.startsWith(root) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) {
		file = path.join(root, 'index.html');
	}

	response.writeHead(200, { 'Content-Type': MIME_TYPES[path.extname(file).toLowerCase()] || 'application/octet-stream' });
	fs.createReadStream(file).pipe(response);
};

const SESSION_ROUTES = {
	'/session': { isCodeRequired: true },
	'/session/code': {}
};

const twoFactorSetup = (state, viewer) => {
	const { secret, issuer } = state.twoFactorSetup ?? {};
	const label = encodeURIComponent(`${issuer}:${viewer?.user}`);
	return { status: 'succeeded', secret, otpauthUrl: `otpauth://totp/${label}?secret=${secret}&issuer=${encodeURIComponent(issuer)}` };
};

const viewerOf = (socket) => {
	const value = /(?:^|;\s*)account_[^=]+=([^;]+)/.exec(socket.handshake.headers.cookie || '')?.[1];
	try {
		return JSON.parse(Buffer.from(decodeURIComponent(value), 'base64').toString('utf8'));
	} catch (error) {
		return null;
	}
};

const sessionsFor = (sessions, viewer) => {
	const isAdmin = (viewer?.groups || []).includes('admins');
	return (sessions || [])
		.filter((session) => { return isAdmin || session.username === viewer?.user; })
		.map(({ isViewer, ...session }) => { return { ...session, isCurrent: isViewer && session.username === viewer?.user }; });
};

const startBackend = async ({ uiDir, apiDir, appsDir }) => {
	const require = createRequire(path.join(apiDir, 'package.json'));
	const { Server } = await import(pathToFileURL(require.resolve('socket.io')).href);
	const { getTopologies } = await import(pathToFileURL(path.join(apiDir, 'src/utils/topology.js')).href);
	const yaml = require('js-yaml');
	const { version: apiVersion } = JSON.parse(fs.readFileSync(path.join(apiDir, 'package.json'), 'utf8'));
	const root = path.join(uiDir, 'dist');
	if (!fs.existsSync(path.join(root, 'index.html'))) {
		throw new Error(`No build found at ${root}.`);
	}

	const state = {};
	const iconsDir = path.join(appsDir, 'images');
	const server = http.createServer((request, response) => {
		if (request.method === 'POST' && SESSION_ROUTES[new URL(request.url, 'http://localhost').pathname]) {
			request.resume();
			response.writeHead(200, { 'Content-Type': 'application/json' });
			response.end(JSON.stringify(SESSION_ROUTES[new URL(request.url, 'http://localhost').pathname]));
			return;
		}

		serveFile(root, iconsDir, request, response);
	});
	const io = new Server(server, { path: '/api', serveClient: false });

	io.of('/runtime').on('connection', (socket) => {
		socket.emit('role', 'node');
	});

	io.of('/host').on('connection', (socket) => {
		socket.on('host:terminal:connect', () => {
			socket.emit('host:terminal:connected', { username: 'voyager' });
			if (state.hostTerminal) {
				socket.emit('host:terminal:output', state.hostTerminal);
			}
		});
		socket.emit('host:update', state.update ?? null);
		socket.emit('host:updates:check', state.checkUpdates ?? false);
		socket.emit('host:system', state.system);
		socket.emit('host:discovery', state.discovery);
		socket.emit('host:peers', state.peers ?? []);
		socket.emit('host:peers:external', state.externalPeers ?? []);
		socket.emit('host:peer:requests', state.peerRequests ?? []);
		socket.emit('host:drives', state.drives);
		socket.emit('host:storage:topologies', state.topologies);
		socket.emit('host:storage', state.storage);
		socket.emit('host:storage:importable', state.importable);
		socket.emit('host:storage:snapshots', state.snapshots ?? {});
		socket.emit('host:snapshotRules', state.snapshotRules ?? []);
		socket.emit('host:replications', state.replications ?? {});
		socket.emit('host:replications:received', state.receivedReplications ?? {});
		socket.emit('host:certificate', state.certificate);
		socket.emit('host:updates', state.updates);
		socket.emit('host:cpu:sensors', state.cpuSensors);
		socket.emit('host:memory', state.memory);
		socket.emit('host:arc', state.arc);
		socket.emit('host:stats:history', state.stats);
		const statsTimer = setInterval(() => {
			const latest = state.stats?.at(-1);
			if (latest) {
				socket.emit('host:stats', latest);
			}
		}, 1000);
		socket.on('disconnect', () => { clearInterval(statsTimer); });
		socket.emit('host:time', state.time);
		socket.emit('host:ups', state.ups);
		socket.emit('host:setupCompleted', state.setupCompleted);
		socket.emit('host:system:services', state.services ?? null);
		socket.on('host:system:services:fetch', () => {
			socket.emit('host:system:services', state.services ?? null);
		});
		socket.emit('host:firewall', state.firewall ?? null);
		socket.on('host:firewall:fetch', () => {
			socket.emit('host:firewall', state.firewall ?? null);
		});
		socket.on('host:service:logs:connect', (unit) => {
			socket.emit('host:service:logs:connected');
			socket.emit('host:service:logs:output', state.serviceLogs?.[unit] || []);
		});
		socket.on('host:storage:importable:fetch', () => {
			socket.emit('host:storage:importable', state.importable);
		});
	});

	io.of('/configuration').on('connection', (socket) => {
		socket.emit('configuration', state.configuration);
		socket.on('configuration:fleet:domain:availability', (_data, acknowledge) => {
			acknowledge?.({ status: 'succeeded', available: true });
		});
	});

	io.of('/weather').on('connection', (socket) => {
		if (state.weather) {
			socket.emit('weather', state.weather);
		}
	});

	io.of('/job').on('connection', (socket) => {
		socket.emit('jobs', state.jobs);
	});

	io.of('/user').on('connection', (socket) => {
		socket.emit('users', state.users);
		socket.emit('user:sessions', sessionsFor(state.sessions, viewerOf(socket)));
		socket.on('user:sessions:list', (_data, acknowledge) => {
			acknowledge?.({ status: 'succeeded' });
		});
		socket.emit('user:two-factor', state.twoFactor?.[viewerOf(socket)?.user] ?? null);
		socket.on('user:two-factor:begin', (_data, acknowledge) => {
			acknowledge?.(twoFactorSetup(state, viewerOf(socket)));
		});
		socket.on('user:two-factor:change', (_data, acknowledge) => {
			acknowledge?.(twoFactorSetup(state, viewerOf(socket)));
		});
		socket.on('user:two-factor:confirm', (_data, acknowledge) => {
			acknowledge?.({ status: 'succeeded', recoveryCodes: state.twoFactorSetup?.recoveryCodes ?? [] });
		});
		socket.on('user:two-factor:recovery-codes', (_data, acknowledge) => {
			acknowledge?.({ status: 'succeeded', recoveryCodes: state.twoFactorSetup?.recoveryCodes ?? [] });
		});
	});

	io.of('/share').on('connection', (socket) => {
		if (state.shares) {
			socket.emit('shares', state.shares);
		}
		if (state.shareClients) {
			socket.emit('share:clients', state.shareClients);
		}
		socket.on('share:paths:custom', () => {
			socket.emit('share:paths:custom', state.customPaths ?? []);
		});
	});

	io.of('/shortcut');

	io.of('/indexer').on('connection', (socket) => {
		socket.on('indexer:search', (query, acknowledge) => {
			acknowledge?.({ status: 'succeeded', results: (query?.dataset ? state.folderSnapshotSearch : state.snapshotSearch) ?? [], hasMore: false });
		});
		socket.on('indexer:browse', (config, acknowledge) => {
			const listings = (config?.dataset ? state.folderBrowseListings : state.browseListings);
			acknowledge?.(listings?.[config?.path ?? ''] ?? { status: 'failed', message: 'The folder is not in that snapshot.' });
		});
		socket.on('indexer:browse:changes', (_config, acknowledge) => {
			acknowledge?.({ status: 'succeeded', total: 0, hasMore: false, items: [] });
		});
		socket.on('indexer:restore:folders', (config, acknowledge) => {
			const folders = (config?.dataset ? state.folderRestoreFolders : state.restoreFolders);
			acknowledge?.({ status: 'succeeded', folders: folders?.[config?.path ?? ''] ?? [] });
		});
		socket.on('indexer:restore:inspect', (_config, acknowledge) => {
			acknowledge?.(state.restoreInspection ?? { status: 'failed', message: 'Nothing to restore.' });
		});
	});

	io.of('/docker').on('connection', (socket) => {
		socket.emit('app:configured', state.configured);
		socket.emit('app:containers', state.containers);
		if (state.templates) {
			socket.emit('app:templates', state.templates);
		}
		if (state.appsResourceMetrics) {
			socket.emit('app:resourceMetrics', state.appsResourceMetrics);
		}
		if (state.imageUpdates) {
			socket.emit('app:updates', state.imageUpdates);
		}
		const nextcloud = { appUpdates: state.nextcloudAppUpdates, accounts: state.nextcloudAccounts };
		if (state.nextcloudAppUpdates || state.nextcloudAccounts) {
			socket.emit('app:nextcloud', nextcloud);
		}
		if (state.mailserver) {
			socket.emit('app:mailserver', state.mailserver);
		}
		if (state.traefik) {
			socket.emit('app:traefik', state.traefik);
		}
		socket.on('app:nextcloud:accounts:fetch', () => {
			if (state.nextcloudAccounts) {
				socket.emit('app:nextcloud', nextcloud);
			}
		});
		socket.on('app:mailserver:fetch', () => {
			if (state.mailserver) {
				socket.emit('app:mailserver', state.mailserver);
			}
		});
		socket.on('app:mailserver:dns:check', (config, acknowledge) => {
			const records = state.mailDnsChecks?.[config?.domain];
			acknowledge?.(records ? { status: 'succeeded', records } : { status: 'failed', message: 'Nothing to check.' });
		});
		socket.on('app:traefik:fetch', () => {
			if (state.traefik) {
				socket.emit('app:traefik', state.traefik);
			}
		});
		socket.on('docker:container:logs:connect', (containerId) => {
			socket.emit('docker:container:logs:connected');
			socket.emit('docker:container:logs:output', state.containerLogs?.[containerId] || []);
		});
		socket.on('docker:container:terminal:connect', (containerId) => {
			socket.emit('docker:container:terminal:connected');
			if (state.containerTerminal?.[containerId]) {
				socket.emit('docker:container:terminal:output', state.containerTerminal[containerId]);
			}
		});
	});

	await new Promise((resolve) => { server.listen(0, '127.0.0.1', resolve); });

	return {
		url: `http://localhost:${server.address().port}`,
		appsDir,
		apiVersion,
		parseYaml: (file) => { return yaml.load(fs.readFileSync(file, 'utf8')); },
		getTopologies,
		broadcast: (namespace, event, payload) => {
			io.of(namespace).emit(event, payload);
		},
		setState: (next) => {
			for (const key of Object.keys(state)) {
				delete state[key];
			}

			Object.assign(state, next);
		},
		close: () => {
			io.close();
			server.close();
		}
	};
};

export {
	startBackend
};
