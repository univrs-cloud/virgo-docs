import { SETTLE_MS, sleep, newPage, closePage, controlClock, open, setValue, followLink, openMenu, openModal, closeModal } from '../capture.mjs';
import * as apps from '../data/apps.mjs';
import { DOMAINS, BANNED_ADDRESS, fqdn, system as networkSystem, holdingPeer, adoptedPeers, externalPeers, discoveredPeers, peerRequests, externalWaitingJob, externalAdoptedJob, externalDeclinedJob, externalBlockedJob, requestAcceptedJob, requestBlockedJob } from '../data/network.mjs';
import { nodeState } from '../data/node.mjs';
import { upsCharging, upsOnBattery, upsMissing, upsUnreachable, upsFailed } from '../data/status.mjs';
import * as serviceData from '../data/services.mjs';
import * as settings from '../data/settings.mjs';
import * as replication from '../data/replication.mjs';
import * as shares from '../data/shares.mjs';
import * as shortcuts from '../data/shortcuts.mjs';
import * as snapshotRules from '../data/snapshot_rules.mjs';
import * as traefik from '../data/traefik.mjs';
import * as updates from '../data/updates.mjs';
import * as users from '../data/users.mjs';

const PADDING = 32;
const ACCOUNT_MENU_PADDING = { top: 12, right: PADDING, bottom: 8, left: PADDING };
const DASHBOARD_HEIGHT = 960;
const IN_USE_POOL_PERCENT = 34;
const VISIBLE_ACCOUNT = 'header .account:not(.sm\\:d-none)';

const managedNode = (backend, overrides = {}) => {
	return nodeState(backend.getTopologies, {
		setupCompleted: true,
		poolUsedPercent: IN_USE_POOL_PERCENT,
		isRegistered: true,
		certificateStatus: 'issued',
		runningApps: apps.CORE_APP_NAMES,
		userList: users.USERS,
		sessionList: users.sessions(),
		withStatus: true,
		...overrides
	});
};

const waitForCharts = async (page) => {
	await page.waitForFunction(() => {
		const canvases = [...document.querySelectorAll('#resources-monitor .resource-chart canvas')];
		return canvases.length > 0 && canvases.every((canvas) => {
			const pixels = canvas.getContext('2d').getImageData(0, 0, canvas.width, canvas.height).data;
			return pixels.some((value, index) => { return index % 4 === 3 && value > 0; });
		});
	}, { timeout: 15000 });
	await sleep(SETTLE_MS);
};

const collapseMenu = async (page) => {
	await page.click(MENU_TOGGLE);
	await page.mouse.move(0, 0);
	await sleep(SETTLE_MS);
};

const signedInPage = async (browser, backend, viewport, user, options) => {
	const page = await newPage(browser, { ...viewport, height: DASHBOARD_HEIGHT }, options);
	await page.setCookie(users.accountCookie(backend.url, user));
	return page;
};

const PROFILE_TWO_FACTOR = '#profile .container-fluid > .row > .col:nth-child(3)';
const PROFILE_SESSIONS = '#profile .container-fluid > .row > .col:nth-child(4)';
const SETTINGS_PAGE = '#settings .container-fluid:not(.d-none)';
const CARD_PADDING = { top: PADDING, right: PADDING, bottom: PADDING, left: 8 };
const FLEET_CARD = '#settings .row > .col-12:nth-child(1) .card';
const MEMORY_CACHE_CARD = '#settings .row > .col-12:nth-child(4) .card';

const NETWORK_PAGE = '#network .container-fluid:not(.d-none)';
const networkCard = (index) => { return `#network .container-fluid > .row > .col-12:nth-child(${index}) .card`; };
const TRUSTED_PROXY = '192.168.1.5';
const FIREWALL_BANS = `${networkCard(4)} dl.row`;
const BAN_DETAILS = `#network .item[data-address="${BANNED_ADDRESS}"] .icon-info`;

const SERVICES_PAGE = '#system-services .container-fluid:not(.d-none)';
const SERVICES_FILTER = '#system-services .dropdown:has(.filter-menu)';

const searchServices = async (page, value) => {
	await page.$eval('#system-services .search', (element, value) => {
		element.value = value;
		element.dispatchEvent(new Event('input', { bubbles: true }));
	}, value);
	await sleep(SETTLE_MS);
};

const STORAGE_PAGE = '#storage .container-fluid:not(.d-none)';
const STORAGE_POOL = '#storage .details .item';
const POOL_INTEGRITY = '#storage .details .detail-facts > .list-group > .list-group-item:nth-child(1)';
const POOL_TOPOLOGY = '#storage .details .detail-main > .overflow-y-scroll > .list-group > .list-group-item';
const VDEV_DETAILS = '#storage .details [id^="vdev-details-"].show';
const EXPAND_BUTTON = '#storage .details u-button[data-bs-target="#pool-expand"]';
const REPLACE_BUTTON = '#storage .details [data-bs-target="#pool-drive-replace"]';
const SNAPSHOT_COUNT = 142;
const POOL_CARD_PADDING = { top: 0, right: PADDING, bottom: 8, left: 8 };

const storageNode = (backend, overrides = {}) => {
	return managedNode(backend, { now: settings.WEATHER_CLOCK, scrub: 'finished', snapshotCount: SNAPSHOT_COUNT, ...overrides });
};

const storagePage = async (browser, backend, viewport) => {
	const page = await signedInPage(browser, backend, viewport, users.owner());
	await controlClock(page, settings.WEATHER_CLOCK);
	return page;
};

const TIGHT_PADDING = 12;
const UPS_ROW = '#resources-monitor .ups';
const UPS_BADGE = `${UPS_ROW} u-badge`;
const UPS_FAULT = `${UPS_ROW} > div:first-child > span + span`;
const PEER_LIST = '#peer .node-list';
const REPLICATION_PROBLEMS = '#peer u-badge[data-bs-toggle="menu"]';
const PEER_EXTERNAL = '#peer-external';
const BANS_CARD = '#bans';
const BANS_LIST = '#bans-list';
const EXTERNAL_ADDRESS = '10.8.0.2';
const TOAST = 'u-notifier >>> .toast';
const STATUS_BAND = ['#resources-monitor .resources-toolbar', '#resources-monitor > .card'];
const DATA_COLUMN = '#resources-monitor .storage-data';
const DRIVES_BADGE = `${DATA_COLUMN} a[href="/storage"]`;
const WARM_DRIVE = 'nvme1n1';
const WARM_TEMPERATURE = 86;
const WARNING_DRIVE = 'nvme0n1';
const WARNING_HEALTH = { status: 'warning', problems: [], message: 'Available spare below threshold' };
const FLUSH_TOP_PADDING = { top: 0, right: TIGHT_PADDING, bottom: TIGHT_PADDING, left: TIGHT_PADDING };
const REORDER_GROUP = '#apps-shortcuts .group:nth-child(4)';

const DRAG_IMAGE_OFFSET = { x: 90, y: 34 };
const windowToggle = (label) => { return `#apps-shortcuts .open-window[data-label="${label}"]`; };
const WINDOW_TOGGLE = windowToggle(apps.WINDOW_APP);
const DOCKED_APPS = ['Nextcloud', 'Gitea'];
const WINDOW_ENTRY = 'header .navbar .nav .nav-window';
const MENU_TOGGLE = 'header nav .menu-toggle';
const CPU_CHART = '#resources-monitor .resource-chart[data-chart="cpu"] .u-over';
const CHART_TOOLTIP = '.uplot-tooltip:not(.d-none)';
const STATUS_HOVER = { x: 0.27, y: 0.6 };
const MENU_ITEM = 'header nav a[href="/storage"]';

const serveWindowPage = async (page, urls) => {
	await page.setRequestInterception(true);
	page.on('request', (request) => {
		if (urls.some((url) => { return request.url().toLowerCase().startsWith(url.toLowerCase()); })) {
			request.respond({ contentType: 'text/html', body: traefik.windowPage() });
			return;
		}

		request.continue();
	});
};

const showDragImage = (card, pointer, offset) => {
	const box = card.getBoundingClientRect();
	const image = card.cloneNode(true);
	image.classList.add('drag-image');
	Object.assign(image.style, {
		position: 'fixed',
		left: `${pointer.x - box.width / 2 + offset.x}px`,
		top: `${pointer.y - box.height / 2 + offset.y}px`,
		width: `${box.width}px`,
		opacity: '1',
		background: '#FFFFFF',
		boxShadow: '0 14px 32px rgba(0, 0, 0, 0.22)',
		pointerEvents: 'none',
		zIndex: '2000'
	});
	document.body.append(image);
};

const centerOf = (element) => {
	const box = element.getBoundingClientRect();
	return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
};

const APPS_PAGE = '#apps .container-fluid:not(.d-none)';
const APP_CENTER_READY = '#app-center .tab-content:not(.d-none)';
const appRow = (name) => { return `#apps tr[data-name="${name}"]`; };
const appService = (id) => { return `#apps .details .service[data-id="${id}"]`; };
const APP_FILTER = '#apps .dropdown:has(.filter-menu)';
const APP_FILTER_MENU = '#apps .filter-menu.show';
const STOPPED_APP = 'authelia';
const TERMINAL_OUTPUT = 'voyager@spica:~$ uptime\r\n 14:28:03 up 12 days,  3:41,  1 user,  load average: 0.21, 0.18, 0.15\r\nvoyager@spica:~$ ';
const RECOVERY_TAB = '#apps .details [data-app-tab="recovery"]';
const ROLLBACK_BUTTON = `#apps .details [data-rollback-snapshot$="${apps.ROLLBACK_POINT}"]:not([disabled])`;
const SNAPSHOT_SEARCH = '#apps .details .snapshot-search';
const SNAPSHOT_SEARCH_PANE = '#apps .details .snapshot-pane:has(.snapshot-search)';
const SNAPSHOT_RESULTS = '#apps .details .snapshot-pane:has(.snapshot-search-clear) > .table-scroll';
const SNAPSHOT_DOWNLOADS = `${SNAPSHOT_RESULTS} .menu.show`;
const SNAPSHOT_RESTORE = '#snapshot-restore';
const SNAPSHOT_RESTORE_CONFLICT = '#snapshot-restore-conflict';
const SNAPSHOT_BROWSER = '#snapshot-browser';
const BROWSER_HEIGHT = 760;
const browseCheck = (path) => { return `${SNAPSHOT_BROWSER} .browse-check[data-path="${path}"]`; };

const appsNode = (backend, { names = apps.CORE_APP_NAMES, updatable = null, jobs = [], domain = 'univrs' } = {}) => {
	const appState = apps.installed({ appsDir: backend.appsDir, parseYaml: backend.parseYaml, fqdn: fqdn(domain), domainName: DOMAINS[domain], names, updatable });
	return {
		...managedNode(backend, { jobs, domain }),
		...appState,
		snapshots: Object.assign({}, ...names.map((name) => { return apps.appSnapshots(name); })),
		containerLogs: apps.containerLogs(settings.WEATHER_CLOCK),
		containerTerminal: apps.containerTerminal()
	};
};

const appsPage = async (browser, backend, viewport) => {
	const page = await signedInPage(browser, backend, viewport, users.owner());
	await controlClock(page, settings.WEATHER_CLOCK);
	await open(page, backend.url, '/apps', APPS_PAGE);
	await waitForImages(page, '#apps tbody img');
	return page;
};

const openAppCenter = async (page) => {
	await openModal(page, '#apps [data-bs-target="#app-center"]', '#app-center');
	await page.waitForSelector(APP_CENTER_READY, { visible: true });
	await waitForImages(page, '#app-center #app-center-explore img');
};

const CUSTOM_APP_FORM = '#app-custom-create';
const CUSTOM_APP_ICON = `https://cdn.jsdelivr.net/gh/homarr-labs/dashboard-icons/svg/${apps.CUSTOM_ICON}.svg`;
const EDITABLE_APP = 'gitea';

const customAppNode = (backend, { names = apps.CORE_APP_NAMES, domain = 'univrs', isInstalled = true } = {}) => {
	const node = appsNode(backend, { names, domain });
	if (!isInstalled) {
		return node;
	}

	const custom = apps.customApp({ domainName: DOMAINS[domain], appIndex: names.length });
	return {
		...node,
		configured: [...node.configured, custom.configured],
		containers: [...node.containers, ...custom.containers],
		appsResourceMetrics: [...node.appsResourceMetrics, custom.metrics],
		snapshots: { ...node.snapshots, ...apps.appSnapshots(apps.CUSTOM_APP) }
	};
};

const checkBox = async (page, selector, isChecked) => {
	await page.$eval(selector, (element, isChecked) => {
		element.checked = isChecked;
		element.dispatchEvent(new CustomEvent('checked-changed', { bubbles: true, composed: true }));
	}, isChecked);
	await sleep(SETTLE_MS);
};

const fillCustomService = async (page, index, service) => {
	const scope = `${CUSTOM_APP_FORM} .service:nth-child(${index + 1})`;
	await setValue(page, `${scope} .service-name`, service.name);
	await setValue(page, `${scope} .service-image`, service.image);
	await checkBox(page, `${scope} .service-internal`, service.network !== 'public');
	await checkBox(page, `${scope} .service-public`, service.network !== 'internal');
	if (service.network !== 'internal') {
		await setValue(page, `${scope} .service-domain`, service.domain);
		await setValue(page, `${scope} .service-port`, service.port);
		await checkBox(page, `${scope} .service-private`, service.isPrivate);
	}
	for (const [volumeIndex, volume] of service.volumes.entries()) {
		await clickInForm(page, `${scope} .add-volume`);
		await setValue(page, `${scope} .volume:nth-child(${volumeIndex + 1}) .volume-source`, volume.source);
		await setValue(page, `${scope} .volume:nth-child(${volumeIndex + 1}) .volume-target`, volume.target);
	}
	for (const [variableIndex, variable] of service.variables.entries()) {
		await clickInForm(page, `${scope} .add-variable`);
		await setValue(page, `${scope} .variable:nth-child(${variableIndex + 1}) .variable-name`, variable.name);
		await setValue(page, `${scope} .variable:nth-child(${variableIndex + 1}) .variable-value`, variable.value);
	}
};

const clickInForm = async (page, selector) => {
	await page.$eval(selector, (element) => { element.click(); });
	await sleep(SETTLE_MS);
};

const scrollCustomForm = async (page, position) => {
	await page.$eval(`${CUSTOM_APP_FORM} .dialog-body`, (body, position) => { body.scrollTop = (position === 'bottom' ? body.scrollHeight : 0); }, position);
	await sleep(SETTLE_MS);
};

const SHORTCUTS_PAGE = '#shortcuts .container-fluid:not(.d-none)';
const ICON_POPOVER = '#shortcut-create .shortcut-icon-box .popover';
const shortcutRow = (shortcut) => { return `#shortcuts tr[data-name="${shortcut.name}"]`; };

const shortcutsNode = (backend) => {
	return managedNode(backend, { shortcutList: shortcuts.shortcuts(DOMAINS.univrs) });
};

const waitForImages = async (page, selector) => {
	await page.waitForFunction((selector) => {
		const images = [...document.querySelectorAll(selector)];
		return images.length > 0 && images.every((image) => { return image.complete && image.naturalWidth > 0; });
	}, {}, selector);
	await sleep(SETTLE_MS);
};

const openShortcutCreate = async (browser, backend, viewport) => {
	const page = await signedInPage(browser, backend, viewport, users.owner());
	await open(page, backend.url, '/shortcuts', SHORTCUTS_PAGE);
	await openModal(page, '#shortcuts [data-bs-target="#shortcut-create"]', '#shortcut-create');
	return page;
};

const SNAPSHOT_RULES_PAGE = '#snapshot-rules .container-fluid:not(.d-none)';
const snapshotRuleRow = (name) => { return `#snapshot-rules tr[data-name="${name}"]`; };

const FOLDERS_PAGE = '#folders .container-fluid:not(.d-none)';
const FOLDER_CREATE_READY = '#folder-create .content:not(.d-none)';
const folderRow = (share) => { return `#folders tr[data-id="${share.name}"]`; };
const FOLDER_DETAILS = '#folders .details .item';
const DETAILS_TAB_PADDING = { top: 16, right: PADDING, bottom: PADDING, left: PADDING };
const detailsTab = (details) => { return [`${details} .card-image-row`, `${details} .nav`, `${details} .table-scroll > div:not(.d-none) .list-group-item`]; };

const FOLDER_PROTECTION_TAB = '#folders .details [data-folder-tab="protection"]';
const FOLDER_RECOVERY_TAB = '#folders .details [data-folder-tab="recovery"]';
const FOLDER_PROTECTION_PANE = '#folders .details .detail-main > .table-scroll:not(.detail-pane-off) .list-group-item';
const FOLDER_ROLLBACK_BUTTON = '#folders .details [data-rollback-snapshot]';
const FOLDER_SNAPSHOT_SEARCH = '#folders .details .snapshot-search';
const FOLDER_SNAPSHOT_SEARCH_PANE = '#folders .details .snapshot-pane:has(.snapshot-search)';
const FOLDER_SNAPSHOT_RESULTS = '#folders .details .snapshot-pane:has(.snapshot-search-clear) > .table-scroll';

const foldersNode = (backend) => {
	const node = appsNode(backend, { names: [...apps.CORE_APP_NAMES, apps.EXAMPLE_APP] });
	return {
		...node,
		shares: shares.folders(),
		shareClients: shares.clients(),
		snapshots: {
			...Object.fromEntries(Object.entries(shares.folderSnapshots()).filter(([, snapshot]) => { return snapshot.dataset !== shares.FOLDER_SNAPSHOTS_DATASET; })),
			...shares.ownFolderSnapshots(apps.appSnapshots(apps.EXAMPLE_APP)),
			...node.snapshots
		},
		customPaths: shares.customPaths(),
		snapshotSearch: apps.snapshotSearch().filter((result) => { return result.path.startsWith(`${shares.NEXTCLOUD_SHARE_ROOT}/`); }),
		browseListings: apps.browseListings(),
		restoreFolders: apps.restoreFolders(),
		restoreInspection: apps.restoreInspection(),
		folderSnapshotSearch: shares.folderSnapshotSearch(),
		folderBrowseListings: shares.folderBrowseListings(),
		folderRestoreFolders: shares.folderRestoreFolders()
	};
};

const fillFolder = async (page, folder) => {
	if (folder.path) {
		await setValue(page, '#folder-create .path', folder.path);
	}
	await setValue(page, '#folder-create .comment', folder.comment);
	await page.$$eval('#folder-create .valid-users u-checkbox', (checkboxes, users) => {
		for (const checkbox of checkboxes) {
			checkbox.checked = users.includes(checkbox.onValue);
		}
	}, folder.users);
	if (folder.capacity) {
		await setValue(page, '#folder-create .refquota', folder.capacity);
	}
};

const TIME_CAPSULE_PAGE = '#time-capsule .container-fluid:not(.d-none)';
const DASHBOARD_GROUP_PADDING = { top: 12, right: 16, bottom: 16, left: 16 };
const backupDiskRow = (share) => { return `#time-capsule tr[data-id="${share.name}"]`; };
const BACKUP_DISK_DETAILS = '#time-capsule .details .item';

const hoverTooltip = async (page, selector) => {
	await page.hover(selector);
	await page.waitForSelector('.tooltip.show', { visible: true });
	await sleep(SETTLE_MS);
};

const TOPOLOGY_PAGE = '#topology .container-fluid:not(.d-none)';
const TOPOLOGY_APPS = [...apps.CORE_APP_NAMES, 'nextcloud', 'pihole', 'wg-easy', 'plausible', 'gitea', 'gitea-runner-build', 'gitea-runner-deploy'];

const BRANCH_PADDING = { top: 0, right: 0, bottom: PADDING, left: 0 };
const topologyBranch = (key) => { return `#topology li:has(> button[data-key="${key}"])`; };

const setBranches = async (page, branches) => {
	for (const [key, isOpen] of Object.entries(branches)) {
		const button = `#topology button[data-key="${key}"]`;
		const isOpened = await page.$eval(button, (element) => { return Boolean(element.querySelector('.icon-minus')); });
		if (isOpened !== isOpen) {
			await page.click(button);
			await page.waitForFunction((selector, wanted) => { return Boolean(document.querySelector(selector)?.querySelector('.icon-minus')) === wanted; }, {}, button, isOpen);
			await sleep(SETTLE_MS);
		}
	}
	await page.click('#topology [data-action="fit"]');
	await page.evaluate(() => { document.activeElement?.blur(); });
	await page.mouse.move(0, 0);
	await page.waitForSelector('.tooltip.show', { hidden: true });
	await sleep(SETTLE_MS);
};

const topologyNode = (backend) => {
	const node = appsNode(backend, { names: TOPOLOGY_APPS });
	const peered = managedNode(backend, { peer: 'adopted' });
	return {
		...node,
		discovery: peered.discovery,
		peers: peered.peers,
		configured: [...node.configured, ...shortcuts.shortcuts(DOMAINS.univrs)],
		shares: [...shares.folders(), ...shares.backupDisks(settings.WEATHER_CLOCK)],
		shareClients: shares.clients()
	};
};

const UPDATES_PAGE = '#system-updates .container-fluid:not(.d-none)';
const UPDATES_EMPTY = '#system-updates .empty-list:not(.d-none)';
const MENU_PADDING = { top: 4, right: 16, bottom: 8, left: 16 };

const pages = {
	authentication: async ({ browser, backend, capture, viewport }) => {
		backend.setState(managedNode(backend));
		const page = await newPage(browser, { ...viewport, height: DASHBOARD_HEIGHT });
		await open(page, backend.url, '/login', 'main .username');
		await setValue(page, 'main .username', users.owner().username);
		await setValue(page, 'main .password', users.OWNER_PASSWORD);
		await capture.viewport(page, 'login');

		await page.click('#login-password [type="submit"]');
		await page.waitForSelector('#login-code:not(.d-none) .code', { visible: true });
		await sleep(SETTLE_MS);
		await setValue(page, '#login-code .code', users.TWO_FACTOR_CODE);
		await capture.viewport(page, 'login-code');
		await closePage(page);

		const dashboard = await newPage(browser, { ...viewport, height: DASHBOARD_HEIGHT });
		await controlClock(dashboard);
		await open(dashboard, backend.url, '/', `${VISIBLE_ACCOUNT} a[href^="/login"]`);
		await waitForCharts(dashboard);
		await capture.viewport(dashboard, 'local');
		await closePage(dashboard);

		const signedIn = await signedInPage(browser, backend, viewport, users.owner());
		await open(signedIn, backend.url, '/', `${VISIBLE_ACCOUNT} .account-toggle`);
		await openMenu(signedIn, `${VISIBLE_ACCOUNT} .account-toggle`, `${VISIBLE_ACCOUNT} .menu.show`);
		await capture.region(signedIn, [`${VISIBLE_ACCOUNT} .menu.show`, `${VISIBLE_ACCOUNT} .account-toggle`], 'account-menu', ACCOUNT_MENU_PADDING);
		await closePage(signedIn);
	},
	apps: async ({ browser, backend, capture, viewport }) => {
		const example = `#app-center .item[data-name="${apps.EXAMPLE_APP}"]`;
		const exampleContainer = `${apps.EXAMPLE_APP}-${apps.EXAMPLE_APP}`;
		backend.setState(appsNode(backend));
		const page = await appsPage(browser, backend, viewport);
		await capture.viewport(page, 'apps');

		await openAppCenter(page);
		await capture.region(page, ['#app-center'], 'app-center', PADDING);

		await page.click(`${example} .install`);
		await page.waitForSelector('#app-install[open]:not(.hiding)', { visible: true });
		await sleep(SETTLE_MS);
		await capture.region(page, ['#app-install'], 'app-install', PADDING);
		await closePage(page);

		const filterNode = appsNode(backend, { names: [...apps.CORE_APP_NAMES, ...replication.REPLICATED_APPS, replication.NOT_REPLICATED_APP], updatable: apps.EXAMPLE_APP });
		backend.setState({
			...filterNode,
			containers: filterNode.containers.map((container) => { return (container.labels.comDockerComposeProject === STOPPED_APP ? { ...container, state: 'exited' } : container); }),
			peers: adoptedPeers(),
			externalPeers: externalPeers(),
			replications: replication.sent(settings.WEATHER_CLOCK)
		});
		const filtered = await appsPage(browser, backend, viewport);
		await openMenu(filtered, `${APP_FILTER} [data-bs-toggle="menu"]`, APP_FILTER_MENU);
		await filtered.click(`${APP_FILTER_MENU} [data-filter-key="status"][data-value="running"]`);
		await sleep(SETTLE_MS);
		await capture.region(filtered, ['#apps .search', APP_FILTER, '#apps table', APP_FILTER_MENU], 'apps-filter', PADDING);
		await closePage(filtered);

		backend.setState(appsNode(backend, { domain: 'custom' }));
		const custom = await appsPage(browser, backend, viewport);
		await openAppCenter(custom);
		await custom.click(`${example} .install`);
		await custom.waitForSelector('#app-install[open]:not(.hiding)', { visible: true });
		await sleep(SETTLE_MS);
		await capture.region(custom, ['#app-install'], 'app-install-custom', PADDING);
		await closePage(custom);

		backend.setState(appsNode(backend, { jobs: [apps.installingJobFor()] }));
		const installing = await appsPage(browser, backend, viewport);
		await openAppCenter(installing);
		await capture.region(installing, [example], 'app-center-installing', TIGHT_PADDING);
		await closePage(installing);

		backend.setState(appsNode(backend, { names: [...apps.CORE_APP_NAMES, apps.EXAMPLE_APP], updatable: apps.EXAMPLE_APP }));
		const installed = await appsPage(browser, backend, viewport);
		await openMenu(installed, `${appRow(apps.EXAMPLE_APP)} [data-bs-toggle="menu"]`, '#apps .menu.show');
		await capture.region(installed, ['#apps .search', '#apps table', '#apps .menu.show'], 'apps-menu', PADDING);
		await installed.keyboard.press('Escape');
		await sleep(SETTLE_MS);

		await open(installed, backend.url, `/apps/${apps.EXAMPLE_APP}`, '#apps .details .item');
		await waitForImages(installed, '#apps .details img');
		await installed.mouse.move(0, 0);
		await capture.viewport(installed, 'app-details');

		await installed.click(`${appService(exampleContainer)} .open-logs`);
		await installed.waitForSelector('#apps .details .logs-container:not(.d-none) li', { visible: true });
		await installed.mouse.move(0, 0);
		await sleep(SETTLE_MS);
		await capture.viewport(installed, 'app-logs');
		await installed.click('#apps .details .close-logs');
		await sleep(SETTLE_MS);

		await installed.click(`${appService(exampleContainer)} .open-terminal`);
		await installed.waitForSelector('#apps .details .terminal-container:not(.d-none) .xterm', { visible: true });
		await sleep(SETTLE_MS * 2);
		await capture.viewport(installed, 'app-terminal');
		await installed.click('#apps .details .close-terminal');
		await sleep(SETTLE_MS);

		await closePage(installed);

		backend.setState({ ...appsNode(backend, { names: [...apps.CORE_APP_NAMES, apps.EXAMPLE_APP] }), nextcloudAppUpdates: apps.nextcloudAppUpdates() });
		const nextcloudApps = await appsPage(browser, backend, viewport);
		await open(nextcloudApps, backend.url, `/apps/${apps.EXAMPLE_APP}`, '#apps .details .item');
		await waitForImages(nextcloudApps, '#apps .details img');
		await nextcloudApps.click('#apps .details [data-app-tab="nextcloud-apps"]');
		await nextcloudApps.waitForSelector('#apps .details [data-nextcloud-action="check"]', { visible: true });
		await nextcloudApps.click('#apps .details [data-nextcloud-changelog="calendar"]');
		await sleep(SETTLE_MS);
		await nextcloudApps.mouse.move(0, 0);
		await sleep(SETTLE_MS);
		await capture.viewport(nextcloudApps, 'app-nextcloud-apps');
		await closePage(nextcloudApps);

		backend.setState({ ...appsNode(backend, { names: [...apps.CORE_APP_NAMES, apps.EXAMPLE_APP] }), nextcloudAccounts: apps.nextcloudAccounts(settings.WEATHER_CLOCK) });
		const nextcloudAccounts = await appsPage(browser, backend, viewport);
		await open(nextcloudAccounts, backend.url, `/apps/${apps.EXAMPLE_APP}`, '#apps .details .item');
		await waitForImages(nextcloudAccounts, '#apps .details img');
		await nextcloudAccounts.click('#apps .details [data-app-tab="nextcloud-accounts"]');
		await nextcloudAccounts.waitForSelector('#apps .details .icon-users', { visible: true });
		await nextcloudAccounts.mouse.move(0, 0);
		await sleep(SETTLE_MS);
		await capture.viewport(nextcloudAccounts, 'app-nextcloud-accounts');
		await openModal(nextcloudAccounts, '#apps .details [href="#nextcloud-account-create"]', '#nextcloud-account-create');
		await capture.region(nextcloudAccounts, ['#nextcloud-account-create'], 'app-nextcloud-account-create', PADDING);
		await closeModal(nextcloudAccounts, '#nextcloud-account-create');
		await nextcloudAccounts.evaluate(() => { document.querySelector('#apps .details [href="#nextcloud-account-delete"][data-user="james"]').click(); });
		await nextcloudAccounts.waitForSelector('#nextcloud-account-delete[open]:not(.hiding)', { visible: true });
		await sleep(SETTLE_MS);
		await capture.region(nextcloudAccounts, ['#nextcloud-account-delete'], 'app-nextcloud-account-delete', PADDING);
		await closeModal(nextcloudAccounts, '#nextcloud-account-delete');
		await nextcloudAccounts.evaluate(() => { document.querySelector('#apps .details [data-bs-target="#nextcloud-account-update"][data-user="james"]').click(); });
		await nextcloudAccounts.waitForSelector('#nextcloud-account-update[open]:not(.hiding)', { visible: true });
		await sleep(SETTLE_MS);
		await capture.region(nextcloudAccounts, ['#nextcloud-account-update'], 'app-nextcloud-account-update', PADDING);
		await closeModal(nextcloudAccounts, '#nextcloud-account-update');
		await closePage(nextcloudAccounts);

		const title = 'Nextcloud';
		backend.setState(appsNode(backend, { names: [...apps.CORE_APP_NAMES, apps.EXAMPLE_APP], updatable: apps.EXAMPLE_APP, jobs: [apps.updatingJob(title)] }));
		const updating = await appsPage(browser, backend, viewport);
		await updating.waitForSelector(`${appRow(apps.EXAMPLE_APP)} .icon-settings.icon-spin`, { visible: true });
		await sleep(SETTLE_MS);
		await capture.viewport(updating, 'app-updating');

		backend.broadcast('/docker', 'app:updates', []);
		backend.broadcast('/job', 'job', apps.updatedJob(title));
		await updating.waitForSelector(`${appRow(apps.EXAMPLE_APP)} [data-bs-toggle="menu"]`, { visible: true });
		await sleep(SETTLE_MS);
		await capture.viewport(updating, 'app-updated');
		await closePage(updating);
	},
	'custom-apps': async ({ browser, backend, capture, viewport }) => {
		const config = apps.customAppConfig(DOMAINS.univrs);
		backend.setState(customAppNode(backend, { isInstalled: false }));
		const page = await appsPage(browser, backend, viewport);
		await openModal(page, '#apps [data-bs-target="#app-custom-create"]', CUSTOM_APP_FORM);
		await setValue(page, `${CUSTOM_APP_FORM} .app-name`, config.name);
		await page.$eval(`${CUSTOM_APP_FORM} .shortcut-icon-img`, (image, source) => { image.src = source; }, CUSTOM_APP_ICON);
		await waitForImages(page, `${CUSTOM_APP_FORM} .shortcut-icon-img`);
		await fillCustomService(page, 0, config.services[0]);
		await clickInForm(page, `${CUSTOM_APP_FORM} .add-service`);
		await fillCustomService(page, 1, config.services[1]);
		await clickInForm(page, `${CUSTOM_APP_FORM} .service:nth-child(2) .toggle-service`);
		await scrollCustomForm(page, 'top');
		await page.mouse.move(0, 0);
		await sleep(SETTLE_MS);
		await capture.region(page, [CUSTOM_APP_FORM], 'app-custom', PADDING);

		await clickInForm(page, `${CUSTOM_APP_FORM} .service:nth-child(2) .toggle-service`);
		await clickInForm(page, `${CUSTOM_APP_FORM} .service:nth-child(1) .toggle-service`);
		await scrollCustomForm(page, 'bottom');
		await page.mouse.move(0, 0);
		await sleep(SETTLE_MS);
		await capture.region(page, [CUSTOM_APP_FORM], 'app-custom-internal', PADDING);
		await closePage(page);

		backend.setState(customAppNode(backend));
		const installed = await appsPage(browser, backend, viewport);
		await openMenu(installed, `${appRow(apps.CUSTOM_APP)} [data-bs-toggle="menu"]`, '#apps .menu.show');
		await capture.region(installed, ['#apps .search', '#apps table', '#apps .menu.show'], 'app-custom-menu', PADDING);
		await closePage(installed);

		backend.setState(appsNode(backend, { names: [...apps.CORE_APP_NAMES, EDITABLE_APP], domain: 'custom' }));
		const editable = await appsPage(browser, backend, viewport);
		await openMenu(editable, `${appRow(EDITABLE_APP)} [data-bs-toggle="menu"]`, '#apps .menu.show');
		await editable.click('#apps .menu.show [data-action="edit"]');
		await editable.waitForSelector('#app-install[open]:not(.hiding)', { visible: true });
		await sleep(SETTLE_MS);
		await capture.region(editable, ['#app-install'], 'app-edit', PADDING);
		await closePage(editable);
	},
	snapshots: async ({ browser, backend, capture, viewport }) => {
		backend.setState({ ...appsNode(backend, { names: [...apps.CORE_APP_NAMES, apps.EXAMPLE_APP] }), snapshotSearch: apps.snapshotSearch(), restoreFolders: apps.restoreFolders(), restoreInspection: apps.restoreInspection(), browseListings: apps.browseListings() });
		const page = await signedInPage(browser, backend, viewport, users.owner());
		await controlClock(page, apps.SNAPSHOT_CLOCK);
		await open(page, backend.url, `/apps/${apps.EXAMPLE_APP}`, '#apps .details .item');
		await waitForImages(page, '#apps .details img');
		await page.click(RECOVERY_TAB);
		await page.waitForSelector('#apps .details .snapshots', { visible: true });
		await page.mouse.move(0, 0);
		await sleep(SETTLE_MS);
		await capture.viewport(page, 'app-snapshots');

		await setValue(page, SNAPSHOT_SEARCH, apps.SNAPSHOT_SEARCH_TERM);
		await page.$eval(SNAPSHOT_SEARCH, (element) => { element.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, composed: true })); });
		await page.waitForSelector(SNAPSHOT_RESULTS, { visible: true });
		await sleep(SETTLE_MS);
		const resultsOverflow = await page.$eval(SNAPSHOT_RESULTS, (element) => { return element.scrollHeight - element.clientHeight; });
		await page.setViewport({ ...viewport, height: viewport.height + resultsOverflow });
		await sleep(SETTLE_MS);
		await capture.region(page, [`${SNAPSHOT_SEARCH_PANE} .card-body:has(.snapshot-search)`, `${SNAPSHOT_RESULTS} .tree-rows`], 'app-snapshots-search', FLUSH_TOP_PADDING);

		const folderDownloads = await page.$$(`${SNAPSHOT_RESULTS} .tree-rows [data-bs-toggle="menu"]`);
		await folderDownloads.at(-1).click();
		await page.waitForSelector(SNAPSHOT_DOWNLOADS, { visible: true });
		await sleep(SETTLE_MS);
		await capture.region(page, [SNAPSHOT_RESULTS], 'app-snapshots-download', FLUSH_TOP_PADDING);
		await page.keyboard.press('Escape');

		const resultsViewport = page.viewport();
		await page.setViewport({ ...viewport, height: BROWSER_HEIGHT });
		await page.$eval(`${SNAPSHOT_RESULTS} .snapshot-browse[data-browse-snapshot="${apps.BROWSE_SNAPSHOT}"][data-browse-focus="${apps.BROWSE_FILE}"]`, (element) => { element.click(); });
		await page.waitForSelector(`${SNAPSHOT_BROWSER}[open] ${'.browse-check'}:checked`, { visible: true });
		await page.mouse.move(0, 0);
		await sleep(SETTLE_MS);
		await capture.region(page, [`${SNAPSHOT_BROWSER}`], 'app-snapshots-browse', PADDING);

		const crumbToggles = await page.$$(`${SNAPSHOT_BROWSER} .breadcrumb [data-bs-toggle="menu"]`);
		await crumbToggles.at(-1).click();
		await page.waitForSelector(`${SNAPSHOT_BROWSER} .breadcrumb .menu.show`, { visible: true });
		await sleep(SETTLE_MS);
		await capture.region(page, [`${SNAPSHOT_BROWSER}`], 'app-snapshots-browse-folders', PADDING);
		await page.keyboard.press('Escape');

		await page.click(`${SNAPSHOT_BROWSER} thead [data-bs-toggle="menu"][data-bs-auto-close="outside"]`);
		await page.waitForSelector(`${SNAPSHOT_BROWSER} thead .menu.show`, { visible: true });
		await page.click(`${SNAPSHOT_BROWSER} .browse-filter[value="deleted"]`);
		await page.mouse.move(0, 0);
		await sleep(SETTLE_MS);
		await capture.region(page, [`${SNAPSHOT_BROWSER}`], 'app-snapshots-browse-filter', PADDING);
		await page.click(`${SNAPSHOT_BROWSER} .browse-filter-clear`);
		await page.keyboard.press('Escape');

		await page.click(browseCheck(apps.BROWSE_FILE));
		for (const pick of apps.BROWSE_PICKS) {
			await page.click(browseCheck(pick));
		}
		await page.$eval(`${SNAPSHOT_BROWSER} .browse-go[data-path="${apps.BROWSE_SUBFOLDER}"]`, (element) => { element.click(); });
		await page.waitForSelector(browseCheck(apps.BROWSE_EXCEPTION), { visible: true });
		await page.click(`${SNAPSHOT_BROWSER} .browse-check-all`);
		await page.click(browseCheck(apps.BROWSE_EXCEPTION));
		await page.mouse.move(0, 0);
		await sleep(SETTLE_MS);
		await capture.region(page, [`${SNAPSHOT_BROWSER}`], 'app-snapshots-browse-select', PADDING);

		await page.click(`${SNAPSHOT_BROWSER} .dialog-footer .browse-collection`);
		await page.waitForSelector(`${SNAPSHOT_BROWSER} .browse-expand`, { visible: true });
		const expandable = await page.$$eval(`${SNAPSHOT_BROWSER} .browse-expand`, (elements) => { return elements.map((element) => { return element.dataset.path; }); });
		for (const expandPath of expandable) {
			await page.click(`${SNAPSHOT_BROWSER} .browse-expand[data-path="${expandPath}"]`);
		}
		await page.mouse.move(0, 0);
		await sleep(SETTLE_MS);
		await capture.region(page, [`${SNAPSHOT_BROWSER}`], 'app-snapshots-browse-selected', PADDING);

		await page.click(`${SNAPSHOT_BROWSER} .browse-restore`);
		await page.waitForSelector(`${SNAPSHOT_RESTORE}[open] .restore-folders .restore-folder`, { visible: true });
		await page.$eval(`${SNAPSHOT_RESTORE} .restore-folder[data-path="/data/olivia/files"] > .tree-row .folder-toggle`, (element) => { element.click(); });
		await page.waitForSelector(`${SNAPSHOT_RESTORE} .restore-folder[data-path="${apps.RESTORE_FOLDER}"]`, { visible: true });
		await page.$eval(`${SNAPSHOT_RESTORE} .restore-folder[data-path="${apps.RESTORE_FOLDER}"] > .tree-row .folder-select`, (element) => { element.click(); });
		await page.mouse.move(0, 0);
		await sleep(SETTLE_MS);
		await capture.region(page, [`${SNAPSHOT_RESTORE}`], 'app-snapshots-restore-selection', PADDING);
		await page.click(`${SNAPSHOT_RESTORE} [data-bs-dismiss="dialog"]`);
		await page.waitForSelector(`${SNAPSHOT_RESTORE}[open]`, { hidden: true });
		await page.click(`${SNAPSHOT_BROWSER} .dialog-footer [data-bs-dismiss="dialog"]`);
		await page.waitForSelector(`${SNAPSHOT_BROWSER}[open]`, { hidden: true });
		await page.setViewport(resultsViewport);
		await sleep(SETTLE_MS);

		await page.$eval(`${SNAPSHOT_RESULTS} .snapshot-restore[data-path$="${apps.RESTORE_SNAPSHOT}${apps.RESTORE_FILE}"]`, (element) => { element.click(); });
		await page.waitForSelector(`${SNAPSHOT_RESTORE}[open] .restore-folders .bg-subtle-primary`, { visible: true });
		await page.mouse.move(0, 0);
		await sleep(SETTLE_MS);
		await capture.region(page, [`${SNAPSHOT_RESTORE}`], 'app-snapshots-restore', PADDING);

		await page.click(`${SNAPSHOT_RESTORE} .restore-submit`);
		await page.waitForSelector(`${SNAPSHOT_RESTORE_CONFLICT}[open] .restore-confirm`, { visible: true });
		await page.mouse.move(0, 0);
		await sleep(SETTLE_MS);
		await capture.region(page, [`${SNAPSHOT_RESTORE_CONFLICT}`], 'app-snapshots-restore-conflict', PADDING);

		await page.click(`${SNAPSHOT_RESTORE_CONFLICT} [data-bs-dismiss="dialog"]`);
		await page.waitForSelector(`${SNAPSHOT_RESTORE_CONFLICT}[open]`, { hidden: true });
		await page.$eval(`${SNAPSHOT_RESTORE} .restore-folder[data-path="${apps.RESTORE_FOLDER}"] > .tree-row .folder-add`, (element) => { element.click(); });
		await page.waitForSelector(`${SNAPSHOT_RESTORE} .folder-name`, { visible: true });
		await page.type(`${SNAPSHOT_RESTORE} .folder-name`, apps.RESTORE_NEW_FOLDER);
		await page.mouse.move(0, 0);
		await sleep(SETTLE_MS);
		await capture.region(page, [`${SNAPSHOT_RESTORE}`], 'app-snapshots-restore-folder-name', PADDING);

		await page.click(`${SNAPSHOT_RESTORE} .draft-add`);
		await page.waitForSelector(`${SNAPSHOT_RESTORE} .folder-remove`, { visible: true });
		await page.mouse.move(0, 0);
		await sleep(SETTLE_MS);
		await capture.region(page, [`${SNAPSHOT_RESTORE}`], 'app-snapshots-restore-folder-new', PADDING);
		await closePage(page);
	},
	replication: async ({ browser, backend, capture, viewport }) => {
		const names = [...apps.CORE_APP_NAMES, ...replication.REPLICATED_APPS, replication.NOT_REPLICATED_APP];
		backend.setState({ ...appsNode(backend, { names }), peers: adoptedPeers(), externalPeers: externalPeers(), discovery: discoveredPeers('univrs', true), replications: replication.sent(apps.SNAPSHOT_CLOCK) });
		const page = await signedInPage(browser, backend, viewport, users.owner());
		await controlClock(page, apps.SNAPSHOT_CLOCK);
		await open(page, backend.url, `/apps/${apps.EXAMPLE_APP}`, '#apps .details .item');
		await waitForImages(page, '#apps .details img');
		await page.click('#apps .details [data-app-tab="protection"]');
		await page.waitForSelector('#apps .details .replication-switch', { visible: true });
		await page.mouse.move(0, 0);
		await sleep(SETTLE_MS);
		await capture.viewport(page, 'replication-protection');

		await open(page, backend.url, '/apps', APPS_PAGE);
		await waitForImages(page, '#apps tbody img');
		await page.mouse.move(0, 0);
		await sleep(SETTLE_MS);
		await capture.viewport(page, 'replication-apps');

		backend.setState({ ...replication.asReplica(appsNode(backend, { names })), system: networkSystem('univrs', false), discovery: holdingPeer('univrs'), peers: adoptedPeers(), externalPeers: [], receivedReplications: replication.received(apps.SNAPSHOT_CLOCK) });
		await open(page, backend.url, '/apps', APPS_PAGE);
		await waitForImages(page, '#apps tbody img');
		await page.mouse.move(0, 0);
		await sleep(SETTLE_MS);
		await capture.viewport(page, 'replication-replica-apps');

		await open(page, backend.url, `/apps/${apps.EXAMPLE_APP}`, '#apps .details .item');
		await waitForImages(page, '#apps .details img');
		await page.waitForSelector('#apps .details .snapshots', { visible: true });
		await page.mouse.move(0, 0);
		await sleep(SETTLE_MS);
		await capture.viewport(page, 'replication-replica-details');
		await closePage(page);
	},
	traefik: async ({ browser, backend, capture, viewport }) => {
		backend.setState({ ...appsNode(backend), traefik: apps.traefik(fqdn('univrs')) });
		const page = await signedInPage(browser, backend, viewport, users.owner());
		await controlClock(page, settings.WEATHER_CLOCK);
		await open(page, backend.url, '/apps/traefik', '#apps .details .item');
		await waitForImages(page, '#apps .details img');
		await page.click('#apps .details [data-app-tab="traefik-blocked"]');
		await page.waitForSelector('#apps .details [data-traefik-action="ban:remove"]', { visible: true });
		await page.mouse.move(0, 0);
		await sleep(SETTLE_MS);
		await capture.viewport(page, 'app-traefik-blocked');

		await page.click('#apps .details [data-app-tab="traefik-certificates"]');
		await page.waitForSelector('#apps .details [data-traefik-action="certificates:remove"]', { visible: true });
		await page.mouse.move(0, 0);
		await sleep(SETTLE_MS);
		await capture.viewport(page, 'app-traefik-certificates');
		await closePage(page);
	},
	mail: async ({ browser, backend, capture, viewport }) => {
		const mailTab = (tab) => { return `#apps .details [data-app-tab="${tab}"]`; };
		backend.setState({ ...appsNode(backend, { names: [...apps.CORE_APP_NAMES, apps.MAIL_APP] }), mailserver: apps.mailserver(), mailDnsChecks: apps.mailDnsChecks() });
		const page = await signedInPage(browser, backend, viewport, users.owner());
		await controlClock(page, settings.WEATHER_CLOCK);
		await open(page, backend.url, `/apps/${apps.MAIL_APP}`, '#apps .details .item');
		await waitForImages(page, '#apps .details img');

		await page.click(mailTab('mail-domains'));
		await page.waitForSelector('#apps .details [data-mail-dns="example.com"]', { visible: true });
		await page.click('#apps .details [data-mail-dns="example.com"]');
		await page.waitForSelector('#apps .details [data-mail-dns-check="example.com"]:not([disabled])', { visible: true });
		await page.mouse.move(0, 0);
		await sleep(SETTLE_MS);
		await capture.viewport(page, 'app-mail-domains');

		await openModal(page, '#apps .details [href="#mail-domain-create"]', '#mail-domain-create');
		await setValue(page, '#mail-domain-create u-input.domain', 'example.net');
		await page.click('#mail-domain-create .dialog-footer u-button[type="submit"]');
		await page.waitForSelector('#mail-domain-create[open]', { hidden: true });
		const withNewDomain = apps.mailserver();
		withNewDomain.domains.push(apps.mailDomain('example.net', { hasDkim: true }));
		backend.broadcast('/docker', 'app:mailserver', withNewDomain);
		backend.broadcast('/job', 'job', { id: 'job-mail-domain', name: 'app:mailserver:domain:add', opts: {}, data: { config: { name: apps.MAIL_APP, domain: 'example.net' } }, progress: { state: 'completed', message: 'example.net added.', progress: {} } });
		await page.waitForSelector('pierce/u-button[click="setup"]', { visible: true });
		await page.mouse.move(0, 0);
		await sleep(SETTLE_MS);
		await capture.viewport(page, 'app-mail-domain-added');
		await page.click('pierce/u-button[click="setup"]');
		await page.waitForSelector('#mail-domain-setup[open]:not(.hiding)', { visible: true });
		await sleep(SETTLE_MS);
		await capture.region(page, ['#mail-domain-setup'], 'app-mail-domain-setup', PADDING);
		await closeModal(page, '#mail-domain-setup');
		backend.broadcast('/docker', 'app:mailserver', apps.mailserver());

		await page.click(mailTab('mail-accounts'));
		await page.waitForSelector('#apps .details [href="#mail-account-create"]', { visible: true });
		await page.mouse.move(0, 0);
		await sleep(SETTLE_MS);
		await capture.viewport(page, 'app-mail-accounts');

		await openModal(page, '#apps .details [href="#mail-account-create"]', '#mail-account-create');
		await capture.region(page, ['#mail-account-create'], 'app-mail-account-create', PADDING);
		await closeModal(page, '#mail-account-create');

		await page.click(mailTab('mail-blocked'));
		await page.waitForSelector('#apps .details [href="#mail-ban-create"]', { visible: true });
		await page.mouse.move(0, 0);
		await sleep(SETTLE_MS);
		await capture.viewport(page, 'app-mail-blocked');
		await closePage(page);
	},
	rollback: async ({ browser, backend, capture, viewport }) => {
		const title = 'Gitea';
		const node = appsNode(backend, { names: [...apps.CORE_APP_NAMES, apps.ROLLBACK_APP] });
		backend.setState({ ...node, snapshots: { ...node.snapshots, ...apps.rollbackSnapshots() } });
		const page = await signedInPage(browser, backend, viewport, users.owner());
		await controlClock(page, apps.SNAPSHOT_CLOCK);
		await open(page, backend.url, `/apps/${apps.ROLLBACK_APP}`, '#apps .details .item');
		await waitForImages(page, '#apps .details img');
		await page.click(RECOVERY_TAB);
		await page.waitForSelector('#apps .details .snapshots', { visible: true });
		await page.waitForSelector(ROLLBACK_BUTTON, { visible: true });
		await page.$eval(ROLLBACK_BUTTON, (element) => { element.scrollIntoView({ block: 'center' }); });
		await page.mouse.move(0, 0);
		await sleep(SETTLE_MS);
		await capture.viewport(page, 'app-rollback');

		await page.click(ROLLBACK_BUTTON);
		await page.waitForSelector('dialog.dialog[open]:not(.hiding)', { visible: true });
		await sleep(SETTLE_MS);
		await capture.region(page, ['dialog.dialog[open]'], 'app-rollback-confirm', PADDING);
		await page.click('dialog.dialog[open] .dialog-body .check');
		await page.click('dialog.dialog[open] .dialog-footer button[data-index="0"]');
		await page.waitForSelector('dialog.dialog[open]', { hidden: true });

		backend.broadcast('/job', 'job', apps.rollingBackJob(title));
		await page.waitForSelector('#apps .details .snapshot-points .icon-spin', { visible: true });
		await page.mouse.move(0, 0);
		await sleep(SETTLE_MS);
		await capture.viewport(page, 'app-rollback-progress');
		await closePage(page);
	},
	dashboard: async ({ browser, backend, capture, viewport }) => {
		const dashboardNode = (peer) => {
			return managedNode(backend, {
				appEntries: apps.catalogue(backend.appsDir),
				location: settings.location(),
				weather: settings.weather(),
				shortcutList: shortcuts.shortcuts(DOMAINS.univrs),
				shareList: [...shares.folders(), ...shares.backupDisks(settings.WEATHER_CLOCK)],
				now: settings.WEATHER_CLOCK,
				hasBans: true,
				peer
			});
		};

		backend.setState({ ...dashboardNode('adopted'), mailserver: apps.mailserver(), traefik: apps.traefik(fqdn('univrs')) });
		const page = await signedInPage(browser, backend, viewport, users.owner(), { menuCollapsed: false });
		await controlClock(page, settings.WEATHER_CLOCK);
		await open(page, backend.url, '/', '#peer .node');
		await waitForCharts(page);
		await waitForImages(page, '#apps-shortcuts img');
		await capture.region(page, [MENU_TOGGLE, `${VISIBLE_ACCOUNT} .account-toggle`], 'menu-toggle', MENU_PADDING);

		await collapseMenu(page);
		await capture.fullPage(page, 'dashboard');

		const dark = await signedInPage(browser, backend, viewport, users.owner(), { colorMode: 'dark' });
		await controlClock(dark, settings.WEATHER_CLOCK);
		await open(dark, backend.url, '/', '#peer .node');
		await waitForCharts(dark);
		await waitForImages(dark, '#apps-shortcuts img');
		await dark.mouse.move(0, 0);
		await capture.fullPage(dark, 'dashboard-dark');
		await closePage(dark);

		await capture.region(page, STATUS_BAND, 'dashboard-status', TIGHT_PADDING);

		await capture.region(page, [BANS_CARD], 'dashboard-security', TIGHT_PADDING);
		await openModal(page, `${BANS_CARD} .card`, BANS_LIST);
		await page.mouse.move(0, 0);
		await sleep(SETTLE_MS);
		await capture.region(page, [BANS_LIST], 'dashboard-blocked', PADDING);
		await closeModal(page, BANS_LIST);

		const cpuChart = await page.$eval(CPU_CHART, (element) => { return element.getBoundingClientRect().toJSON(); });
		await page.mouse.move(cpuChart.left + (cpuChart.width * STATUS_HOVER.x), cpuChart.top + (cpuChart.height * STATUS_HOVER.y));
		await page.waitForSelector(CHART_TOOLTIP, { visible: true });
		await sleep(SETTLE_MS);
		await capture.region(page, ['#resources-monitor .timeline', '#resources-monitor .network', CHART_TOOLTIP], 'dashboard-status-hover', TIGHT_PADDING);
		await page.mouse.move(0, 0);

		const windowToggles = [...DOCKED_APPS.map(windowToggle), WINDOW_TOGGLE];
		await serveWindowPage(page, await Promise.all(windowToggles.map((toggle) => { return page.$eval(toggle, (element) => { return element.dataset.url; }); })));
		for (const toggle of windowToggles) {
			await page.$eval(toggle, (element) => { element.click(); });
			await sleep(SETTLE_MS);
		}
		await page.waitForSelector(`${WINDOW_ENTRY}.active`, { visible: true });
		await page.mouse.move(0, 0);
		await sleep(SETTLE_MS * 2);
		await capture.viewport(page, 'dashboard-window');

		await page.click('header nav a[href="/dashboard"]');
		await sleep(SETTLE_MS);
		const menuItem = await page.$eval(MENU_ITEM, centerOf);
		await page.mouse.move(menuItem.x, menuItem.y);
		await page.waitForSelector('.tooltip.show', { visible: true });
		await sleep(SETTLE_MS);
		await capture.viewport(page, 'menu-collapsed');

		await page.click(MENU_TOGGLE);
		await page.click(`header .navbar .nav .windows > div:last-child ${WINDOW_ENTRY.split(' ').pop()}`);
		await page.click(`${WINDOW_ENTRY}.active .unmaximize-window`);
		await page.click(MENU_TOGGLE);
		await sleep(SETTLE_MS);
		await page.evaluate(({ width, height }) => {
			const item = document.querySelector('u-window[active]');
			const titlebar = item.renderRoot.querySelector('.titlebar').offsetHeight;
			const bounds = item.parentElement;
			item.width = width;
			item.height = height + titlebar;
			item.x = Math.round((bounds.clientWidth - item.width) / 2);
			item.y = Math.round((bounds.clientHeight - item.height) / 2);
		}, traefik.FLOATING_SIZE);
		await page.mouse.move(0, 0);
		await sleep(SETTLE_MS);
		await capture.viewport(page, 'dashboard-window-floating');
		await page.click(MENU_TOGGLE);
		for (let remaining = windowToggles.length; remaining > 0; remaining--) {
			await page.hover(WINDOW_ENTRY);
			await page.click(`${WINDOW_ENTRY} .close-window`);
			await sleep(SETTLE_MS);
		}
		await collapseMenu(page);

		await page.$eval(REORDER_GROUP, (element) => { element.scrollIntoView({ block: 'center' }); });
		await page.click(`${REORDER_GROUP} .order`);
		await page.waitForSelector(`${REORDER_GROUP}.dragging`, { visible: true });
		await page.mouse.move(0, 0);
		await sleep(SETTLE_MS);
		await capture.region(page, [REORDER_GROUP], 'dashboard-reorder', TIGHT_PADDING);

		const from = await page.$eval(`${REORDER_GROUP} .card[data-type="shortcut"]`, centerOf);
		const to = await page.$eval(`${REORDER_GROUP} .col:first-child .card`, centerOf);
		await page.mouse.move(from.x, from.y);
		await page.mouse.down();
		await page.mouse.move(to.x, to.y, { steps: 20 });
		await sleep(SETTLE_MS);
		await page.$eval(`${REORDER_GROUP} .card[data-type="shortcut"]`, showDragImage, to, DRAG_IMAGE_OFFSET);
		await capture.region(page, [REORDER_GROUP], 'dashboard-reorder-drag', TIGHT_PADDING);
		await page.$eval('.drag-image', (element) => { element.remove(); });
		await page.mouse.up();
		await sleep(SETTLE_MS);
		await page.click(`${REORDER_GROUP} .order`);
		await sleep(SETTLE_MS);

		await openMenu(page, '#peer [data-bs-toggle="menu"]', '#peer .menu.show');
		await capture.region(page, [PEER_LIST, '#peer .menu.show'], 'dashboard-nodes', TIGHT_PADDING);
		await closePage(page);

		backend.setState(replication.withNotReplicated(dashboardNode('adopted'), settings.WEATHER_CLOCK));
		const handing = await signedInPage(browser, backend, viewport, users.owner());
		await open(handing, backend.url, '/', '#peer .node');
		await openMenu(handing, '#peer [data-bs-toggle="menu"]', '#peer .menu.show');
		await handing.click('#peer .menu.show [data-action="handover"]');
		await handing.waitForSelector('dialog.dialog[open]:not(.hiding)', { visible: true });
		await handing.mouse.move(0, 0);
		await sleep(SETTLE_MS);
		await capture.region(handing, ['dialog.dialog[open]'], 'dashboard-handover', PADDING);
		await closePage(handing);

		const [holder] = adoptedPeers();
		const standby = networkSystem('univrs', false);
		const takeovers = [
			['dashboard-takeover', { ...replication.withoutHere(dashboardNode('adopted')), system: standby, discovery: holdingPeer('univrs').map((peer) => { return { ...holder, ...peer }; }), externalPeers: [] }],
			['dashboard-takeover-offline', { ...dashboardNode('adopted'), system: { ...standby, virtualIp: { ...standby.virtualIp, lastHolderId: holder.id } }, discovery: [], externalPeers: [] }]
		];
		for (const [name, state] of takeovers) {
			backend.setState(state);
			const taking = await signedInPage(browser, backend, viewport, users.owner());
			await open(taking, backend.url, '/', '#peer .node');
			await openMenu(taking, '#peer [data-bs-toggle="menu"]', '#peer .menu.show');
			await taking.click('#peer .menu.show [data-action="promote"]');
			await taking.waitForSelector('dialog.dialog[open]:not(.hiding)', { visible: true });
			await taking.mouse.move(0, 0);
			await sleep(SETTLE_MS);
			await capture.region(taking, ['dialog.dialog[open]'], name, PADDING);
			await closePage(taking);
		}

		backend.setState({ ...dashboardNode('adopted'), replications: replication.problems(settings.WEATHER_CLOCK) });
		const troubled = await signedInPage(browser, backend, viewport, users.owner());
		await open(troubled, backend.url, '/', REPLICATION_PROBLEMS);
		await openMenu(troubled, REPLICATION_PROBLEMS, '#peer .menu.show');
		await capture.region(troubled, [PEER_LIST, '#peer .menu.show'], 'dashboard-replication-problems', TIGHT_PADDING);
		await closePage(troubled);

		backend.setState(dashboardNode('available'));
		const adopting = await signedInPage(browser, backend, viewport, users.owner());
		await open(adopting, backend.url, '/', '#peer [data-action="adopt"]');
		await capture.region(adopting, [PEER_LIST], 'dashboard-adopt', TIGHT_PADDING);
		await openModal(adopting, `#peer [data-bs-target="${PEER_EXTERNAL}"]`, PEER_EXTERNAL);
		await setValue(adopting, `${PEER_EXTERNAL} .address`, EXTERNAL_ADDRESS);
		await capture.region(adopting, [PEER_EXTERNAL], 'dashboard-external', PADDING);
		await closePage(adopting);

		const toasts = [
			['dashboard-external-waiting', { jobs: [externalWaitingJob()] }],
			['dashboard-external-request', { peerRequests: peerRequests() }],
			['dashboard-external-accepted', { jobs: [requestAcceptedJob()] }],
			['dashboard-external-adopted', { jobs: [externalAdoptedJob()] }],
			['dashboard-external-declined', { jobs: [externalDeclinedJob()] }],
			['dashboard-external-blocking', { jobs: [requestBlockedJob()] }],
			['dashboard-external-blocked', { jobs: [externalBlockedJob()] }]
		];
		for (const [name, overrides] of toasts) {
			backend.setState({ ...dashboardNode('available'), ...overrides });
			const notified = await signedInPage(browser, backend, viewport, users.owner());
			await open(notified, backend.url, '/', TOAST);
			await notified.mouse.move(0, 0);
			await capture.region(notified, [TOAST], name, TIGHT_PADDING);
			await closePage(notified);
		}

		const failing = managedNode(backend);
		backend.setState({
			...failing,
			drives: failing.drives.map((drive) => {
				if (drive.name === WARM_DRIVE) {
					return { ...drive, temperature: WARM_TEMPERATURE };
				}

				return (drive.name === WARNING_DRIVE ? { ...drive, health: WARNING_HEALTH } : drive);
			})
		});
		const drives = await signedInPage(browser, backend, viewport, users.owner());
		await open(drives, backend.url, '/', DRIVES_BADGE);
		await drives.hover(DRIVES_BADGE);
		await drives.waitForSelector('.tooltip.show', { visible: true });
		await sleep(SETTLE_MS);
		await capture.region(drives, [DATA_COLUMN, '.tooltip.show'], 'dashboard-drives', TIGHT_PADDING);
		await closePage(drives);
	},
	ups: async ({ browser, backend, capture, viewport }) => {
		const page = await signedInPage(browser, backend, viewport, users.owner());
		backend.setState({ ...managedNode(backend), ups: upsCharging() });
		await open(page, backend.url, '/', UPS_BADGE);
		await capture.region(page, [UPS_ROW], 'ups-grid', TIGHT_PADDING);

		backend.setState({ ...managedNode(backend), ups: upsOnBattery() });
		await open(page, backend.url, '/', UPS_BADGE);
		await capture.region(page, [UPS_ROW], 'ups-battery', TIGHT_PADDING);

		backend.setState({ ...managedNode(backend), ups: upsMissing() });
		await open(page, backend.url, '/', UPS_BADGE);
		await capture.region(page, [UPS_ROW], 'ups-missing', TIGHT_PADDING);

		backend.setState({ ...managedNode(backend), ups: upsUnreachable() });
		await open(page, backend.url, '/', UPS_FAULT);
		await capture.region(page, [UPS_ROW], 'ups-unreachable', TIGHT_PADDING);

		backend.setState({ ...managedNode(backend), ups: upsFailed() });
		await open(page, backend.url, '/', UPS_FAULT);
		await capture.region(page, [UPS_ROW], 'ups-failed', TIGHT_PADDING);
		await closePage(page);
	},
	terminal: async ({ browser, backend, capture, viewport }) => {
		backend.setState({ ...managedNode(backend), hostTerminal: TERMINAL_OUTPUT });
		const page = await signedInPage(browser, backend, viewport, users.owner());
		await open(page, backend.url, '/', '#peer .node');
		await page.evaluate(() => { localStorage.removeItem('terminal:maximized'); });
		await waitForCharts(page);
		await page.keyboard.down('Control');
		await page.keyboard.press('Backquote');
		await page.keyboard.up('Control');
		await page.waitForFunction(() => { return document.querySelector('.terminal-drawer[open] .xterm-rows')?.textContent.includes('load average'); }, { timeout: 15000 });
		await sleep(SETTLE_MS);
		await capture.viewport(page, 'terminal');

		await page.evaluate(() => { document.querySelector('.terminal-drawer .maximize-terminal').click(); });
		await sleep(SETTLE_MS);
		await capture.viewport(page, 'terminal-maximized');
		await page.evaluate(() => { document.querySelector('.terminal-drawer .restore-terminal').click(); });
		await closePage(page);
	},
	shortcuts: async ({ browser, backend, capture, viewport }) => {
		const list = shortcuts.shortcuts(DOMAINS.univrs);
		const proxied = list.find((shortcut) => { return shortcut.traefik; });
		backend.setState(shortcutsNode(backend));
		const page = await signedInPage(browser, backend, viewport, users.owner());
		await open(page, backend.url, '/shortcuts', SHORTCUTS_PAGE);
		await waitForImages(page, '#shortcuts tbody img');
		await capture.viewport(page, 'shortcuts');

		await openMenu(page, `${shortcutRow(proxied)} [data-bs-toggle="menu"]`, '#shortcuts .menu.show');
		await capture.region(page, ['#shortcuts .search', '#shortcuts table', '#shortcuts .menu.show'], 'shortcuts-menu', PADDING);
		await closePage(page);

		const link = await openShortcutCreate(browser, backend, viewport);
		await setValue(link, '#shortcut-create .title', shortcuts.NEW_LINK.title);
		await setValue(link, '#shortcut-create .category', shortcuts.NEW_LINK.category);
		await setValue(link, '#shortcut-create .url', shortcuts.NEW_LINK.url);
		await link.$eval('#shortcut-create .shortcut-icon-img', (image, src) => { image.src = src; }, shortcuts.iconUrl(shortcuts.NEW_LINK.icon));
		await waitForImages(link, '#shortcut-create .shortcut-icon-img');
		await capture.region(link, ['#shortcut-create'], 'shortcut-create', PADDING);
		await closePage(link);

		const proxy = await openShortcutCreate(browser, backend, viewport);
		await setValue(proxy, '#shortcut-create .title', shortcuts.NEW_PROXY.title);
		await setValue(proxy, '#shortcut-create .category', shortcuts.NEW_PROXY.category);
		await proxy.click('#shortcut-create .shortcut-icon-box');
		await proxy.waitForSelector(`${ICON_POPOVER} .shortcut-icon-search`, { visible: true });
		await setValue(proxy, `${ICON_POPOVER} .shortcut-icon-search`, shortcuts.ICON_SEARCH);
		await waitForImages(proxy, `${ICON_POPOVER} .shortcut-icon-results img`);
		await capture.region(proxy, ['#shortcut-create', ICON_POPOVER], 'shortcut-icon', PADDING);
		await proxy.click(`${ICON_POPOVER} .shortcut-icon-result-item`);
		await proxy.waitForSelector(ICON_POPOVER, { hidden: true });
		await proxy.click('#shortcut-create .use-proxy >>> input');
		await proxy.waitForSelector('#shortcut-create .proxy-container:not(.d-none)', { visible: true });
		await setValue(proxy, '#shortcut-create .subdomain', shortcuts.NEW_PROXY.subdomain);
		await setValue(proxy, '#shortcut-create .backend-url', shortcuts.NEW_PROXY.backendUrl);
		await proxy.click('#shortcut-create .require-auth >>> input');
		await sleep(SETTLE_MS);
		await waitForImages(proxy, '#shortcut-create .shortcut-icon-img');
		await capture.region(proxy, ['#shortcut-create'], 'shortcut-create-proxy', PADDING);
		await closePage(proxy);

		const dashboard = await signedInPage(browser, backend, viewport, users.owner());
		await open(dashboard, backend.url, '/', '#apps-shortcuts .card');
		await waitForImages(dashboard, '#apps-shortcuts img');
		await capture.region(dashboard, ['#apps-shortcuts'], 'shortcuts-dashboard', { ...DASHBOARD_GROUP_PADDING, bottom: 0 });
		await closePage(dashboard);
	},
	'snapshot-rules': async ({ browser, backend, capture, viewport }) => {
		backend.setState(managedNode(backend, { shareList: shares.folders() }));
		const page = await signedInPage(browser, backend, viewport, users.owner());
		await open(page, backend.url, '/snapshot-rules', SNAPSHOT_RULES_PAGE);
		await page.mouse.move(0, 0);
		await sleep(SETTLE_MS);
		await capture.viewport(page, 'snapshot-rules');

		await page.click(snapshotRuleRow(snapshotRules.OFFICE_RULE));
		await page.waitForSelector('#snapshot-rules .details .item', { visible: true });
		await page.mouse.move(0, 0);
		await sleep(SETTLE_MS);
		await capture.viewport(page, 'snapshot-rule-details');
		await page.click('#snapshot-rules .details .compress');
		await page.waitForSelector('#snapshot-rules .details .item', { hidden: true });

		await openMenu(page, `${snapshotRuleRow(snapshotRules.OFFICE_RULE)} [data-bs-toggle="menu"]`, '#snapshot-rules .menu.show');
		await openModal(page, '#snapshot-rules .menu.show a[href="#snapshot-rule-update"]', '#snapshot-rule-update');
		await page.mouse.move(0, 0);
		await sleep(SETTLE_MS);
		await capture.region(page, ['#snapshot-rule-update'], 'snapshot-rule-update', PADDING);
		await closePage(page);
	},
	folders: async ({ browser, backend, capture, viewport }) => {
		const folders = shares.folders();
		const [documents] = folders;
		backend.setState(foldersNode(backend));
		const page = await signedInPage(browser, backend, viewport, users.owner());
		await open(page, backend.url, '/folders', FOLDERS_PAGE);
		await capture.viewport(page, 'folders');

		await openMenu(page, `${folderRow(documents)} [data-bs-toggle="menu"]`, '#folders .menu.show');
		await capture.region(page, ['#folders .search', '#folders table', '#folders .menu.show'], 'folders-menu', PADDING);

		await openModal(page, `${folderRow(documents)} a[href="#folder-update"]`, '#folder-update');
		await capture.region(page, ['#folder-update'], 'folder-edit', PADDING);
		await closePage(page);

		const details = await signedInPage(browser, backend, viewport, users.owner());
		await open(details, backend.url, '/folders', FOLDERS_PAGE);
		await hoverTooltip(details, `${folderRow(documents)} u-badge[tip]`);
		await capture.region(details, ['#folders .search', '#folders table', '.tooltip.show'], 'folders-clients', PADDING);
		await details.mouse.move(0, 0);
		await sleep(SETTLE_MS);

		await followLink(details, `/folders/${documents.name}`, FOLDER_DETAILS);
		await capture.viewport(details, 'folder-details');

		await hoverTooltip(details, `${FOLDER_DETAILS} [data-action="copy-to-clipboard"]`);
		await capture.region(details, [...detailsTab(FOLDER_DETAILS), '.tooltip.show'], 'folders-address', DETAILS_TAB_PADDING);
		await closePage(details);

		const ownPage = await signedInPage(browser, backend, viewport, users.owner());
		await controlClock(ownPage, apps.SNAPSHOT_CLOCK);
		await open(ownPage, backend.url, `/folders/${documents.name}`, FOLDER_DETAILS);
		await ownPage.click(FOLDER_PROTECTION_TAB);
		await ownPage.waitForSelector(FOLDER_PROTECTION_PANE, { visible: true });
		await ownPage.mouse.move(0, 0);
		await sleep(SETTLE_MS);
		await capture.viewport(ownPage, 'folder-snapshots');

		await openMenu(ownPage, `${FOLDER_PROTECTION_PANE} .dropdown [data-bs-toggle="menu"]`, `${FOLDER_PROTECTION_PANE} .menu.show`);
		await capture.region(ownPage, [FOLDER_PROTECTION_PANE, `${FOLDER_PROTECTION_PANE} .menu.show`], 'folder-snapshot-rule', PADDING);
		await ownPage.keyboard.press('Escape');

		await ownPage.click(FOLDER_RECOVERY_TAB);
		await ownPage.waitForSelector('#folders .details .snapshot-timeline', { visible: true });

		await setValue(ownPage, FOLDER_SNAPSHOT_SEARCH, shares.FOLDER_SEARCH_TERM);
		await ownPage.$eval(FOLDER_SNAPSHOT_SEARCH, (element) => { element.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, composed: true })); });
		await ownPage.waitForSelector(FOLDER_SNAPSHOT_RESULTS, { visible: true });
		await sleep(SETTLE_MS);
		const ownResultsOverflow = await ownPage.$eval(FOLDER_SNAPSHOT_RESULTS, (element) => { return element.scrollHeight - element.clientHeight; });
		await ownPage.setViewport({ ...viewport, height: viewport.height + ownResultsOverflow });
		await sleep(SETTLE_MS);
		await capture.region(ownPage, [`${FOLDER_SNAPSHOT_SEARCH_PANE} .card-body:has(.snapshot-search)`, `${FOLDER_SNAPSHOT_RESULTS} .tree-rows`], 'folder-snapshots-search', FLUSH_TOP_PADDING);

		const ownResultsViewport = ownPage.viewport();
		await ownPage.setViewport({ ...viewport, height: BROWSER_HEIGHT });
		await ownPage.$eval(`${FOLDER_SNAPSHOT_RESULTS} .snapshot-browse[data-browse-snapshot="${shares.FOLDER_BROWSE_SNAPSHOT}"][data-browse-focus="${shares.FOLDER_BROWSE_FILE}"]`, (element) => { element.click(); });
		await ownPage.waitForSelector(`${SNAPSHOT_BROWSER}[open] .browse-check:checked`, { visible: true });
		await ownPage.mouse.move(0, 0);
		await sleep(SETTLE_MS);
		await capture.region(ownPage, [SNAPSHOT_BROWSER], 'folder-snapshots-browse', PADDING);
		await ownPage.click(`${SNAPSHOT_BROWSER} .dialog-footer [data-bs-dismiss="dialog"]`);
		await ownPage.waitForSelector(`${SNAPSHOT_BROWSER}[open]`, { hidden: true });
		await ownPage.setViewport(ownResultsViewport);
		await sleep(SETTLE_MS);

		await ownPage.$eval(`${FOLDER_SNAPSHOT_RESULTS} .snapshot-restore[data-path$="${shares.FOLDER_BROWSE_SNAPSHOT}${shares.FOLDER_BROWSE_FILE}"]`, (element) => { element.click(); });
		await ownPage.waitForSelector(`${SNAPSHOT_RESTORE}[open] .restore-folders .bg-subtle-primary`, { visible: true });
		await ownPage.mouse.move(0, 0);
		await sleep(SETTLE_MS);
		await capture.region(ownPage, [SNAPSHOT_RESTORE], 'folder-snapshots-restore', PADDING);
		await closePage(ownPage);

		const rollbackPage = await signedInPage(browser, backend, viewport, users.owner());
		await controlClock(rollbackPage, apps.SNAPSHOT_CLOCK);
		await open(rollbackPage, backend.url, `/folders/${documents.name}`, FOLDER_DETAILS);
		await rollbackPage.click(FOLDER_RECOVERY_TAB);
		await rollbackPage.waitForSelector(FOLDER_ROLLBACK_BUTTON, { visible: true });
		await rollbackPage.click(FOLDER_ROLLBACK_BUTTON);
		await rollbackPage.waitForSelector('dialog.dialog[open]:not(.hiding)', { visible: true });
		await sleep(SETTLE_MS);
		await capture.region(rollbackPage, ['dialog.dialog[open]'], 'folder-rollback-confirm', PADDING);
		await rollbackPage.click('dialog.dialog[open] .dialog-body .check');
		await rollbackPage.click('dialog.dialog[open] .dialog-footer button[data-index="0"]');
		await rollbackPage.waitForSelector('dialog.dialog[open]', { hidden: true });

		backend.broadcast('/job', 'job', shares.rollingBackJob(documents));
		await rollbackPage.waitForSelector('#folders .details .snapshot-points .icon-spin', { visible: true });
		await rollbackPage.mouse.move(0, 0);
		await sleep(SETTLE_MS);
		await capture.viewport(rollbackPage, 'folder-rollback-progress');
		await closePage(rollbackPage);

		const share = folders.find((folder) => { return folder.path.endsWith(shares.NEXTCLOUD_SHARE_ROOT); });
		const sharePage = await signedInPage(browser, backend, viewport, users.owner());
		await controlClock(sharePage, apps.SNAPSHOT_CLOCK);
		await open(sharePage, backend.url, `/folders/${share.name}`, FOLDER_DETAILS);
		await sharePage.click(FOLDER_PROTECTION_TAB);
		await sharePage.waitForSelector(FOLDER_PROTECTION_PANE, { visible: true });
		await sharePage.mouse.move(0, 0);
		await sleep(SETTLE_MS);
		await capture.viewport(sharePage, 'folder-share-snapshots');

		await sharePage.click(FOLDER_RECOVERY_TAB);
		await sharePage.waitForSelector('#folders .details .snapshot-timeline', { visible: true });

		await setValue(sharePage, FOLDER_SNAPSHOT_SEARCH, apps.SNAPSHOT_SEARCH_TERM);
		await sharePage.$eval(FOLDER_SNAPSHOT_SEARCH, (element) => { element.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, composed: true })); });
		await sharePage.waitForSelector(FOLDER_SNAPSHOT_RESULTS, { visible: true });
		await sleep(SETTLE_MS);
		await sharePage.setViewport({ ...viewport, height: BROWSER_HEIGHT });
		await sharePage.$eval(`${FOLDER_SNAPSHOT_RESULTS} .snapshot-browse[data-browse-snapshot="${apps.BROWSE_SNAPSHOT}"][data-browse-focus="${apps.BROWSE_FILE}"]`, (element) => { element.click(); });
		await sharePage.waitForSelector(`${SNAPSHOT_BROWSER}[open] .browse-check:checked`, { visible: true });
		await sharePage.mouse.move(0, 0);
		await sleep(SETTLE_MS);
		await capture.region(sharePage, [SNAPSHOT_BROWSER], 'folder-share-snapshots-browse', PADDING);
		await closePage(sharePage);

		for (const [folder, name] of [[shares.NEW_FOLDER, 'folder-create'], [shares.EXISTING_PATH_FOLDER, 'folder-create-existing']]) {
			const creating = await signedInPage(browser, backend, viewport, users.owner());
			await open(creating, backend.url, '/folders', FOLDERS_PAGE);
			await openModal(creating, '#folders [data-bs-target="#folder-create"]', '#folder-create');
			await creating.waitForSelector(FOLDER_CREATE_READY, { visible: true });
			await fillFolder(creating, folder);
			await capture.region(creating, ['#folder-create'], name, PADDING);
			await closePage(creating);
		}

		const dashboard = await signedInPage(browser, backend, viewport, users.owner());
		await open(dashboard, backend.url, '/', '#shares .folders .card');
		await capture.region(dashboard, ['#shares .folders'], 'folders-dashboard', { ...DASHBOARD_GROUP_PADDING, bottom: 0 });
		await closePage(dashboard);
	},
	'time-capsule': async ({ browser, backend, capture, viewport }) => {
		const backupDisks = shares.backupDisks(settings.WEATHER_CLOCK);
		const [first, second] = backupDisks;
		const [, james] = backupDisks;
		backend.setState(managedNode(backend, { shareList: backupDisks, clientList: shares.clients() }));
		const page = await signedInPage(browser, backend, viewport, users.owner());
		await controlClock(page, settings.WEATHER_CLOCK);
		await open(page, backend.url, '/time-capsule', TIME_CAPSULE_PAGE);
		await capture.viewport(page, 'time-capsule');

		await hoverTooltip(page, `${backupDiskRow(first)} td:nth-child(7) small`);
		await capture.region(page, ['#time-capsule .search', '#time-capsule table', '.tooltip.show'], 'time-capsule-backups', PADDING);
		await page.mouse.move(0, 0);
		await sleep(SETTLE_MS);

		await openMenu(page, `${backupDiskRow(second)} [data-bs-toggle="menu"]`, '#time-capsule .menu.show');
		await capture.region(page, ['#time-capsule .search', '#time-capsule table', '#time-capsule .menu.show'], 'time-capsule-menu', PADDING);

		await openModal(page, `${backupDiskRow(second)} a[href="#backup-disk-update"]`, '#backup-disk-update');
		await capture.region(page, ['#backup-disk-update'], 'backup-disk-edit', PADDING);
		await closePage(page);

		const details = await signedInPage(browser, backend, viewport, users.owner());
		await controlClock(details, settings.WEATHER_CLOCK);
		await open(details, backend.url, `/time-capsule/${james.name}`, BACKUP_DISK_DETAILS);
		await capture.viewport(details, 'backup-disk-details');

		await hoverTooltip(details, `${BACKUP_DISK_DETAILS} [data-action="copy-to-clipboard"]`);
		await capture.region(details, [...detailsTab(BACKUP_DISK_DETAILS), '.tooltip.show'], 'time-capsule-address', DETAILS_TAB_PADDING);
		await details.mouse.move(0, 0);
		await sleep(SETTLE_MS);

		await details.click('#time-capsule .details [data-backup-disk-tab="backups"]');
		await details.waitForSelector('#time-capsule .details [data-backup-disk-tab="backups"].active', { visible: true });
		await sleep(SETTLE_MS);
		await capture.region(details, detailsTab(BACKUP_DISK_DETAILS), 'backup-disk-backups', DETAILS_TAB_PADDING);
		await closePage(details);

		const creating = await signedInPage(browser, backend, viewport, users.owner());
		await open(creating, backend.url, '/time-capsule', TIME_CAPSULE_PAGE);
		await openModal(creating, '#time-capsule [data-bs-target="#backup-disk-create"]', '#backup-disk-create');
		await setValue(creating, '#backup-disk-create .comment', shares.NEW_BACKUP_DISK.comment);
		await setValue(creating, '#backup-disk-create .valid-users', shares.NEW_BACKUP_DISK.user);
		await setValue(creating, '#backup-disk-create .refquota', shares.NEW_BACKUP_DISK.capacity);
		await capture.region(creating, ['#backup-disk-create'], 'backup-disk-create', PADDING);
		await closePage(creating);

		const dashboard = await signedInPage(browser, backend, viewport, users.owner());
		await open(dashboard, backend.url, '/', '#shares .time-capsule .card');
		await capture.region(dashboard, ['#shares .time-capsule'], 'time-capsule-dashboard', DASHBOARD_GROUP_PADDING);
		await closePage(dashboard);
	},
	users: async ({ browser, backend, capture, viewport }) => {
		backend.setState(managedNode(backend));
		const page = await signedInPage(browser, backend, viewport, users.owner());
		await open(page, backend.url, '/users', '#users .container-fluid:not(.d-none)');
		await capture.viewport(page, 'users');

		const administrator = users.otherAdministrator();
		await openModal(page, `#users tr[data-uid="${administrator.uid}"] a[href="#user-sessions"]`, '#user-sessions');
		await capture.region(page, ['#user-sessions'], 'users-sessions', PADDING);
		await closeModal(page, '#user-sessions');

		const regular = users.regularUser();
		await openMenu(page, `#users tr[data-uid="${regular.uid}"] [data-bs-toggle="menu"]`, '#users .menu.show');
		await capture.region(page, ['#users .search', '#users table', '#users .menu.show'], 'users-menu', PADDING);
		await page.keyboard.press('Escape');

		await openModal(page, '#users [data-bs-target="#user-create"]', '#user-create');
		await setValue(page, '#user-create .fullname', users.NEW_USER.fullname);
		await setValue(page, '#user-create .email', users.NEW_USER.email);
		await setValue(page, '#user-create .username', users.NEW_USER.username);
		await setValue(page, '#user-create .password', users.NEW_USER.password);
		await setValue(page, '#user-create .password-check', users.NEW_USER.password);
		await capture.region(page, ['#user-create'], 'user-create', PADDING);
		await closePage(page);
	},
	profile: async ({ browser, backend, capture, viewport }) => {
		backend.setState(managedNode(backend));
		const page = await signedInPage(browser, backend, viewport, users.owner());
		await open(page, backend.url, '/users/profile', '#profile .container-fluid:not(.d-none)');
		await capture.viewport(page, 'profile');
		await capture.region(page, [PROFILE_TWO_FACTOR], 'profile-two-factor', { ...CARD_PADDING, left: 0 });
		await capture.region(page, [PROFILE_SESSIONS], 'profile-sessions', { ...CARD_PADDING, left: 0 });

		await openModal(page, '#profile a[href="#profile-edit"]', '#profile-edit');
		await capture.region(page, ['#profile-edit'], 'profile-edit', PADDING);
		await closeModal(page, '#profile-edit');

		await openModal(page, '#profile a[href="#profile-password"]', '#profile-password');
		await setValue(page, '#profile-password .password', users.NEW_PASSWORD);
		await setValue(page, '#profile-password .password-check', users.NEW_PASSWORD);
		await capture.region(page, ['#profile-password'], 'profile-password', PADDING);
		await closeModal(page, '#profile-password');
		await closePage(page);

		const regular = await signedInPage(browser, backend, viewport, users.regularUser());
		await open(regular, backend.url, '/users/profile', '#profile .container-fluid:not(.d-none)');
		await capture.viewport(regular, 'profile-user');

		await regular.click('#profile .two-factor-switch >>> input');
		await regular.waitForSelector('#profile-two-factor[open]:not(.hiding) .qr[src]', { visible: true });
		await sleep(SETTLE_MS);
		await setValue(regular, '#profile-two-factor .code', users.TWO_FACTOR_CODE);
		await capture.region(regular, ['#profile-two-factor'], 'profile-two-factor-setup', PADDING);

		await regular.click('#profile-two-factor .dialog-footer.scan-step [type="submit"]');
		await regular.waitForSelector('#profile-two-factor .dialog-body.codes-step:not(.d-none)', { visible: true });
		await sleep(SETTLE_MS);
		await capture.region(regular, ['#profile-two-factor'], 'profile-recovery-codes', PADDING);
		await closePage(regular);
	},
	settings: async ({ browser, backend, capture, viewport }) => {
		const smtp = settings.smtp();
		const location = settings.location();
		backend.setState(managedNode(backend));
		const page = await signedInPage(browser, backend, viewport, users.owner());
		await open(page, backend.url, '/settings', SETTINGS_PAGE);
		await capture.fullPage(page, 'settings-empty');
		await capture.region(page, [MEMORY_CACHE_CARD], 'settings-memory-cache', CARD_PADDING);

		await openModal(page, '#settings a[href="#smtp"]', '#smtp');
		await setValue(page, '#smtp .address', smtp.address);
		await setValue(page, '#smtp .port', smtp.port);
		await setValue(page, '#smtp .username', smtp.username);
		await setValue(page, '#smtp .password', smtp.password);
		await setValue(page, '#smtp .sender', smtp.sender);
		await page.$eval('#smtp .recipients', (element, recipients) => { element.tags = recipients; }, smtp.recipients);
		await sleep(SETTLE_MS);
		await capture.region(page, ['#smtp'], 'settings-notifications', PADDING);
		await closeModal(page, '#smtp');

		await openModal(page, '#settings a[href="#location"]', '#location');
		await setValue(page, '#location .latitude', location.latitude);
		await setValue(page, '#location .longitude', location.longitude);
		await capture.region(page, ['#location'], 'settings-location', PADDING);
		await closeModal(page, '#location');

		await openModal(page, '#settings a[href="#fleet"]', '#fleet');
		await capture.region(page, ['#fleet'], 'settings-fleet', PADDING);
		await closeModal(page, '#fleet');

		await page.click('#settings [data-action="reboot"]');
		await page.waitForSelector('dialog.dialog[open]:not(.hiding)', { visible: true });
		await sleep(SETTLE_MS);
		await capture.region(page, ['dialog.dialog[open]'], 'settings-reboot', PADDING);
		await closePage(page);

		backend.setState(managedNode(backend, { smtp, location }));
		const configured = await signedInPage(browser, backend, viewport, users.owner());
		await open(configured, backend.url, '/settings', SETTINGS_PAGE);
		await capture.fullPage(configured, 'settings-configured');
		await closePage(configured);

		backend.setState(managedNode(backend, { domain: 'custom', smtp, location }));
		const custom = await signedInPage(browser, backend, viewport, users.owner());
		await open(custom, backend.url, '/settings', SETTINGS_PAGE);
		await capture.region(custom, [FLEET_CARD], 'settings-fleet-custom', CARD_PADDING);
		await closePage(custom);

		backend.setState(managedNode(backend, { smtp, location, weather: settings.weather() }));
		const dashboard = await signedInPage(browser, backend, viewport, users.owner());
		await controlClock(dashboard, settings.WEATHER_CLOCK);
		await open(dashboard, backend.url, '/', '#weather .card');
		await capture.region(dashboard, ['#weather .card'], 'weather', PADDING);
		await dashboard.click('#weather .card');
		await dashboard.waitForSelector('.weather-forecast-popover', { visible: true });
		await sleep(SETTLE_MS);
		await capture.region(dashboard, ['#weather .card', '.weather-forecast-popover'], 'weather-forecast', PADDING);
		await closePage(dashboard);
	},
	network: async ({ browser, backend, capture, viewport }) => {
		backend.setState(managedNode(backend));
		const page = await signedInPage(browser, backend, viewport, users.owner());
		await open(page, backend.url, '/network', NETWORK_PAGE);
		await capture.fullPage(page, 'network');

		await openModal(page, '#network a[href="#network-identifier"]', '#network-identifier');
		await capture.region(page, ['#network-identifier'], 'network-host', PADDING);
		await closeModal(page, '#network-identifier');

		await openModal(page, '#network a[href="#network-interface"]', '#network-interface');
		await capture.region(page, ['#network-interface'], 'network-interface', PADDING);
		await closeModal(page, '#network-interface');

		await openModal(page, '#network a[href="#trusted-proxy-add"]', '#trusted-proxy-add');
		await setValue(page, '#trusted-proxy-add .address', TRUSTED_PROXY);
		await capture.region(page, ['#trusted-proxy-add'], 'network-proxy-add', PADDING);
		await closePage(page);

		backend.setState(managedNode(backend, { trustedProxies: [TRUSTED_PROXY] }));
		const proxies = await signedInPage(browser, backend, viewport, users.owner());
		await open(proxies, backend.url, '/network', NETWORK_PAGE);
		await openMenu(proxies, `#network .item[data-id="${TRUSTED_PROXY}"] [data-bs-toggle="menu"]`, '#network .menu.show');
		await capture.region(proxies, [networkCard(3), '#network .menu.show'], 'network-proxies', CARD_PADDING);
		await closePage(proxies);

		backend.setState(managedNode(backend, { now: settings.WEATHER_CLOCK, hasBans: true }));
		const firewall = await signedInPage(browser, backend, viewport, users.owner());
		await controlClock(firewall, settings.WEATHER_CLOCK);
		await open(firewall, backend.url, '/network', NETWORK_PAGE);
		await capture.region(firewall, [networkCard(4)], 'network-firewall', CARD_PADDING);
		await hoverTooltip(firewall, BAN_DETAILS);
		await capture.region(firewall, [FIREWALL_BANS, '.tooltip.show'], 'network-firewall-ban', TIGHT_PADDING);
		await closePage(firewall);

		backend.setState(managedNode(backend, { isStandby: true }));
		const standby = await signedInPage(browser, backend, viewport, users.owner());
		await open(standby, backend.url, '/network', NETWORK_PAGE);
		await capture.region(standby, [networkCard(2)], 'network-standby', CARD_PADDING);
		await openModal(standby, '#network a[href="#network-interface"]', '#network-interface');
		await standby.hover('#network-interface .virtual-ip >>> .help-inline');
		await standby.waitForSelector('.tooltip.show', { visible: true });
		await sleep(SETTLE_MS);
		await capture.region(standby, ['#network-interface', '.tooltip.show'], 'network-interface-standby', PADDING);
		await closePage(standby);
	},
	topology: async ({ browser, backend, capture, viewport }) => {
		backend.setState(topologyNode(backend));
		const page = await signedInPage(browser, backend, viewport, users.owner());
		await open(page, backend.url, '/topology', TOPOLOGY_PAGE);
		await waitForImages(page, '#topology .topology-content img');
		await setBranches(page, { proxy: true, shares: false });
		await capture.viewport(page, 'topology');

		await capture.region(page, [topologyBranch('proxy')], 'topology-apps', BRANCH_PADDING);

		await setBranches(page, { shares: true });
		await capture.region(page, [topologyBranch('shares')], 'topology-sharing', BRANCH_PADDING);

		await setBranches(page, { shares: false });
		await page.click('#topology .traffic-switch >>> input');
		await setBranches(page, {});
		await sleep(SETTLE_MS * 3);
		await capture.viewport(page, 'topology-traffic');

		await setBranches(page, { shares: true });
		await sleep(SETTLE_MS * 3);
		await capture.region(page, [topologyBranch('shares')], 'topology-sharing-traffic', BRANCH_PADDING);
		await closePage(page);
	},
	storage: async ({ browser, backend, capture, viewport }) => {
		backend.setState(storageNode(backend));
		const page = await storagePage(browser, backend, viewport);
		await open(page, backend.url, '/storage', STORAGE_PAGE);
		await capture.viewport(page, 'storage');

		await open(page, backend.url, '/storage/messier', STORAGE_POOL);
		await page.click('#storage .details .details-toggle');
		await page.waitForSelector(VDEV_DETAILS, { visible: true });
		await page.mouse.move(0, 0);
		await sleep(SETTLE_MS);
		await capture.fullPage(page, 'storage-pool');
		await closePage(page);

		backend.setState(storageNode(backend, { spareCount: 2 }));
		const expanding = await storagePage(browser, backend, viewport);
		await open(expanding, backend.url, '/storage/messier', STORAGE_POOL);
		await expanding.hover(EXPAND_BUTTON);
		await expanding.waitForSelector('.tooltip.show', { visible: true });
		await sleep(SETTLE_MS);
		await capture.region(expanding, [EXPAND_BUTTON, '.tooltip.show'], 'storage-expand-button', PADDING);
		await openModal(expanding, EXPAND_BUTTON, '#pool-expand');
		await capture.region(expanding, ['#pool-expand'], 'storage-expand', PADDING);
		await closePage(expanding);

		backend.setState(storageNode(backend, { scrub: 'running' }));
		const scrubbing = await storagePage(browser, backend, viewport);
		await open(scrubbing, backend.url, '/storage/messier', STORAGE_POOL);
		await capture.region(scrubbing, [POOL_INTEGRITY], 'storage-scrub', POOL_CARD_PADDING);
		await closePage(scrubbing);

		backend.setState(storageNode(backend, { missingDrive: 'nvme0n1' }));
		const degraded = await storagePage(browser, backend, viewport);
		await open(degraded, backend.url, '/storage', STORAGE_PAGE);
		await capture.region(degraded, ['#storage .search', '#storage table'], 'storage-degraded', CARD_PADDING);
		await open(degraded, backend.url, '/storage/messier', STORAGE_POOL);
		await degraded.click('#storage .details .details-toggle');
		await degraded.waitForSelector(VDEV_DETAILS, { visible: true });
		await degraded.mouse.move(0, 0);
		await sleep(SETTLE_MS);
		await capture.region(degraded, [POOL_TOPOLOGY], 'storage-degraded-topology', POOL_CARD_PADDING);
		await closePage(degraded);

		backend.setState(storageNode(backend, { missingDrive: 'nvme0n1' }));
		const noticing = await storagePage(browser, backend, viewport);
		await open(noticing, backend.url, '/', DRIVES_BADGE);
		await noticing.mouse.move(0, 0);
		await sleep(SETTLE_MS);
		await capture.region(noticing, [MENU_ITEM], 'storage-menu-warning', PADDING);
		await capture.region(noticing, [DATA_COLUMN], 'storage-dashboard-degraded', TIGHT_PADDING);
		await closePage(noticing);

		backend.setState(storageNode(backend, { missingDrive: 'nvme0n1', spareCount: 2 }));
		const replacing = await storagePage(browser, backend, viewport);
		await open(replacing, backend.url, '/storage/messier', STORAGE_POOL);
		await replacing.click('#storage .details [data-pool-tab="topology"]');
		await sleep(SETTLE_MS);
		await openModal(replacing, REPLACE_BUTTON, '#pool-drive-replace');
		await capture.region(replacing, ['#pool-drive-replace'], 'storage-drive-replace', PADDING);
		await closePage(replacing);

		backend.setState(storageNode(backend, { replacedDrive: 'nvme0n1', scrub: 'resilver' }));
		const resilvering = await storagePage(browser, backend, viewport);
		await open(resilvering, backend.url, '/storage/messier', STORAGE_POOL);
		await capture.region(resilvering, [POOL_INTEGRITY], 'storage-resilver', POOL_CARD_PADDING);
		await resilvering.click('#storage .details .details-toggle');
		await resilvering.waitForSelector(VDEV_DETAILS, { visible: true });
		await resilvering.mouse.move(0, 0);
		await sleep(SETTLE_MS);
		await capture.region(resilvering, [POOL_TOPOLOGY], 'storage-resilver-topology', POOL_CARD_PADDING);
		await closePage(resilvering);
	},
	services: async ({ browser, backend, capture, viewport }) => {
		backend.setState({ ...managedNode(backend), services: serviceData.services(), serviceLogs: { [serviceData.LOG_UNIT]: serviceData.LOGS } });
		const page = await signedInPage(browser, backend, viewport, users.owner());
		await open(page, backend.url, '/system-services', SERVICES_PAGE);
		await capture.viewport(page, 'services');

		await page.click('#system-services .filter-type [data-filter-type="service"]');
		await sleep(SETTLE_MS);
		await openMenu(page, `${SERVICES_FILTER} [data-bs-toggle="menu"]`, '#system-services .filter-menu.show');
		await page.click('#system-services .filter-menu [data-filter-key="sub"][data-value="running"]');
		await sleep(SETTLE_MS);
		await capture.region(page, ['#system-services .search', '#system-services .filter-type', SERVICES_FILTER, '#system-services .filter-menu.show'], 'services-filter', PADDING);
		await page.keyboard.press('Escape');
		await sleep(SETTLE_MS);
		await capture.viewport(page, 'services-filtered');
		await openMenu(page, `${SERVICES_FILTER} [data-bs-toggle="menu"]`, '#system-services .filter-menu.show');
		await page.click('#system-services .filter-menu [data-action="reset-filters"]');
		await page.keyboard.press('Escape');
		await page.click('#system-services .filter-type [data-filter-type=""]');
		await sleep(SETTLE_MS);

		const failedRow = '#system-services tbody tr[data-unit="systemd-networkd-wait-online.service"]';
		const maskedRow = '#system-services tbody tr[data-unit="systemd-networkd.service"]';
		await searchServices(page, 'systemd-networkd');
		await page.waitForSelector(failedRow, { visible: true });
		await page.waitForSelector(maskedRow, { visible: true });
		await page.mouse.move(0, 0);
		await sleep(SETTLE_MS);
		await capture.region(page, ['#system-services .search', '#system-services .filter-type', '#system-services thead', failedRow, maskedRow], 'services-problems', PADDING);
		await searchServices(page, '');

		const unitRow = `#system-services tbody tr[data-unit="${serviceData.LOG_UNIT}"]`;
		await openMenu(page, `${unitRow} [data-bs-toggle="menu"]`, '#system-services tbody .menu.show');
		await capture.region(page, [unitRow, '#system-services tbody .menu.show'], 'services-menu', PADDING);
		await page.keyboard.press('Escape');
		await sleep(SETTLE_MS);

		await open(page, backend.url, `/system-services/${serviceData.LOG_UNIT}`, '#system-services .details .item');
		await page.waitForSelector('#system-services .details .logs-container li', { visible: true });
		await page.mouse.move(0, 0);
		await sleep(SETTLE_MS);
		await capture.viewport(page, 'services-details');
		await closePage(page);
	},
	about: async ({ browser, backend, capture, viewport }) => {
		backend.setState(managedNode(backend, { apiVersion: backend.apiVersion }));
		const page = await signedInPage(browser, backend, viewport, users.owner());
		await open(page, backend.url, '/about', '#about .container-fluid:not(.d-none)');
		await capture.viewport(page, 'about');
		await closePage(page);
	},
	updates: async ({ browser, backend, capture, viewport }) => {
		const page = await signedInPage(browser, backend, viewport, users.owner());
		backend.setState({ ...managedNode(backend), updates: [] });
		await open(page, backend.url, '/system-updates', UPDATES_EMPTY);
		await capture.viewport(page, 'updates-none');

		backend.setState({ ...managedNode(backend), updates: [], checkUpdates: true });
		await open(page, backend.url, '/system-updates', UPDATES_EMPTY);
		await capture.region(page, [`${UPDATES_EMPTY} .no-content-image`, `${UPDATES_EMPTY} p`, `${UPDATES_EMPTY} .check-updates`], 'updates-checking', PADDING);

		backend.setState({ ...managedNode(backend), updates: updates.available() });
		await open(page, backend.url, '/system-updates', UPDATES_PAGE);
		await page.click('#system-updates [data-bs-target="#changelog-virgo-api"]');
		await page.waitForSelector('#changelog-virgo-api.show', { visible: true });
		await page.mouse.move(0, 0);
		await sleep(SETTLE_MS);
		await capture.viewport(page, 'updates-available');

		await open(page, backend.url, '/', 'header a[href="/system-updates"] u-badge');
		await capture.region(page, ['header .nav-title:has(+ a[href="/system-updates"])', 'header a[href="/about"]'], 'updates-menu', MENU_PADDING);

		backend.setState({ ...managedNode(backend), updates: updates.available(), update: updates.running() });
		await open(page, backend.url, '/', '#update .steps');
		await capture.viewport(page, 'update-progress');

		backend.setState({ ...managedNode(backend), updates: [], update: updates.finished() });
		await open(page, backend.url, '/', '#update [data-action="complete"]');
		await capture.viewport(page, 'update-finished');

		backend.setState({ ...managedNode(backend), updates: updates.available(), update: updates.failed() });
		await open(page, backend.url, '/', '#update [data-action="complete"]');
		await capture.viewport(page, 'update-failed');
		await closePage(page);

		backend.setState({ ...managedNode(backend), updates: updates.available(), update: updates.running() });
		const regular = await signedInPage(browser, backend, viewport, users.regularUser());
		await open(regular, backend.url, '/', '#maintenance');
		await capture.viewport(regular, 'update-maintenance');
		await closePage(regular);
	}
};

export default {
	name: 'management',
	pages
};
