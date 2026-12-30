import fs from 'node:fs';
import path from 'node:path';
import * as settings from './settings.mjs';

const CORE_APPS = {
	authelia: { title: 'Authelia', category: 'System', icon: 'authelia.svg', router: 'authelia', host: 'auth', embed: false },
	traefik: { title: 'Traefik', category: 'System', icon: 'traefik-proxy.svg', router: 'dashboard', host: 'traefik', embed: true }
};
const CORE_APP_NAMES = Object.keys(CORE_APPS);

const routerLabel = (router, suffix) => {
	return `traefikHttpRouters${router.charAt(0).toUpperCase()}${router.slice(1)}${suffix}`;
};

const queuedJob = (name) => {
	return { id: `job-${name}`, name: 'app:install', data: { config: { name } }, progress: 0 };
};

const downloadingJob = (name, percent) => {
	return {
		...queuedJob(name),
		progress: {
			state: 'active',
			message: `Downloading ${CORE_APPS[name].title}...`,
			progress: {
				[name]: { text: 'Pulling', layers: { layer: { percentWeighted: percent } } }
			}
		}
	};
};

const installingJob = (name) => {
	return {
		...queuedJob(name),
		progress: { state: 'active', message: `Installing ${CORE_APPS[name].title}...`, progress: {} }
	};
};

const catalogue = (appsDir) => {
	const { templates } = JSON.parse(fs.readFileSync(path.join(appsDir, 'templates.json'), 'utf8'));
	return templates.map((template) => {
		const prefix = template.env?.find((variable) => { return variable.prefix; })?.prefix;
		return {
			name: template.name,
			title: template.title,
			category: template.categories[0],
			icon: path.basename(template.logo),
			router: template.name.replace(/[^a-z0-9]/gi, ''),
			host: (prefix ? prefix.replace(/\.$/, '') : null),
			embed: template.embed ?? null
		};
	});
};

const runningApps = (entries, fqdn) => {
	return {
		configured: entries.map((app, index) => {
			return { id: index + 1, type: 'app', name: app.name, title: app.title, category: app.category, icon: app.icon, canEmbed: app.embed ?? null, dataset: `messier/apps/${app.name}` };
		}),
		containers: entries.map((app) => {
			return {
				id: `container-${app.name}`,
				name: app.name,
				state: 'running',
				labels: {
					comDockerComposeProject: app.name,
					comDockerComposeService: app.name,
					...(app.host ? {
						[routerLabel(app.router, 'Rule')]: `Host(\`${app.host}.${fqdn}\`)`,
						[routerLabel(app.router, 'Entrypoints')]: 'https'
					} : {})
				}
			};
		})
	};
};

const running = (names, fqdn) => {
	return runningApps(names.map((name) => { return { name, ...CORE_APPS[name] }; }), fqdn);
};

const GIB = 1024 ** 3;
const MIB = 1024 ** 2;
const TOTAL_MEMORY = 15.8 * GIB;

const EXAMPLE_APP = 'nextcloud';

const APP_USAGE = {
	traefik: { cpu: 0.42, memory: 48, rx: 1.2, tx: 2.4, data: 0.02, snapshots: 0.01 },
	authelia: { cpu: 0.08, memory: 36, rx: 0.02, tx: 0.03, data: 0.01, snapshots: 0.004 },
	nextcloud: { cpu: 3.6, memory: 1180, rx: 3.1, tx: 8.4, data: 96, snapshots: 12.4 },
	pihole: { cpu: 0.3, memory: 92, rx: 0.4, tx: 0.6, data: 0.2, snapshots: 0.05 },
	'wg-easy': { cpu: 0.1, memory: 40, rx: 0.8, tx: 0.9, data: 0.01, snapshots: 0.002 },
	plausible: { cpu: 0.9, memory: 640, rx: 0.3, tx: 0.2, data: 2.4, snapshots: 0.6 },
	gitea: { cpu: 0.4, memory: 210, rx: 0.2, tx: 0.4, data: 6.2, snapshots: 1.1 },
	'gitea-runner': { cpu: 0.2, memory: 120, rx: 0.1, tx: 0.1, data: 1.5, snapshots: 0.3 },
	mailserver: { cpu: 0.6, memory: 420, rx: 0.3, tx: 0.2, data: 4.8, snapshots: 0.9 },
	wiki: { cpu: 0.5, memory: 310, rx: 0.4, tx: 0.9, data: 1.8, snapshots: 0.4 }
};

const SNAPSHOT_CLOCK = Date.UTC(2026, 8, 29, 17, 40);
const CONTAINER_UPTIME = (((4 * 24 + 6) * 60 + 17) * 60 + 42) * 1000;

const SNAPSHOT_HISTORY = [
	['2025-11-19_17:30:01_monthly', 724123648],
	['2025-12-01_00:00:03_monthly', 702652416],
	['2026-01-01_00:00:03_monthly', 3184820224],
	['2026-01-23_09:15:11_yearly', 295600128],
	['2026-02-01_00:00:01_monthly', 200392704],
	['2026-03-01_00:00:13_monthly', 674824192],
	['2026-04-01_00:00:23_monthly', 719937536],
	['2026-05-01_00:00:18_monthly', 757899264],
	['2026-06-01_00:00:17_monthly', 771915776],
	['2026-07-01_00:00:08_monthly', 762806272],
	['2026-08-01_00:00:17_monthly', 2031575040],
	['2026-08-31_00:00:14_daily', 354205696],
	['2026-09-01_00:00:14_monthly', 0],
	['2026-09-01_00:00:14_daily', 0],
	['2026-09-02_00:00:09_daily', 21946368],
	['2026-09-03_00:00:01_daily', 21889024],
	['2026-09-04_00:00:10_daily', 22822912],
	['2026-09-05_00:00:03_daily', 23830528],
	['2026-09-06_00:00:08_daily', 23060480],
	['2026-09-07_00:00:13_daily', 35086336],
	['2026-09-08_00:00:13_daily', 14753792],
	['2026-09-09_00:00:16_daily', 23035904],
	['2026-09-10_00:00:02_daily', 14647296],
	['2026-09-11_00:00:02_daily', 14680064],
	['2026-09-12_00:00:01_daily', 24633344],
	['2026-09-13_00:00:02_daily', 14639104],
	['2026-09-14_00:00:03_daily', 14680064],
	['2026-09-15_00:00:02_daily', 22421504],
	['2026-09-16_00:00:03_daily', 38371328],
	['2026-09-17_00:00:02_daily', 36274176],
	['2026-09-18_00:00:03_daily', 15138816],
	['2026-09-19_00:00:03_daily', 14942208],
	['2026-09-20_00:00:03_daily', 14934016],
	['2026-09-21_00:00:02_daily', 14614528],
	['2026-09-22_00:00:02_daily', 14761984],
	['2026-09-23_00:00:07_daily', 23019520],
	['2026-09-24_00:00:06_daily', 103628800],
	['2026-09-25_00:00:06_daily', 15343616],
	['2026-09-26_00:00:02_daily', 14835712],
	['2026-09-27_00:00:02_daily', 14909440],
	['2026-09-28_00:00:02_daily', 14778368],
	['2026-09-28_06:00:02_hourly', 909312],
	['2026-09-28_07:00:01_hourly', 860160],
	['2026-09-28_08:00:01_hourly', 835584],
	['2026-09-28_09:00:03_hourly', 950272],
	['2026-09-28_10:00:02_hourly', 917504],
	['2026-09-28_11:00:01_hourly', 925696],
	['2026-09-28_12:00:02_hourly', 958464],
	['2026-09-28_13:00:02_hourly', 843776],
	['2026-09-28_14:00:02_hourly', 843776],
	['2026-09-28_15:00:02_hourly', 851968],
	['2026-09-28_16:00:02_hourly', 851968],
	['2026-09-28_17:00:03_hourly', 753664],
	['2026-09-28_18:00:02_hourly', 753664],
	['2026-09-28_19:00:02_hourly', 909312],
	['2026-09-28_20:00:02_hourly', 786432],
	['2026-09-28_21:00:01_hourly', 761856],
	['2026-09-28_22:00:02_hourly', 778240],
	['2026-09-28_23:00:06_hourly', 761856],
	['2026-09-29_00:00:02_daily', 0],
	['2026-09-29_00:00:02_hourly', 0],
	['2026-09-29_01:00:02_hourly', 778240],
	['2026-09-29_02:00:02_hourly', 778240],
	['2026-09-29_03:00:02_hourly', 770048],
	['2026-09-29_04:00:01_hourly', 794624],
	['2026-09-29_05:00:02_hourly', 786432],
	['2026-09-29_06:00:01_hourly', 802816],
	['2026-09-29_07:00:01_hourly', 770048],
	['2026-09-29_08:00:02_hourly', 794624],
	['2026-09-29_09:00:02_hourly', 802816],
	['2026-09-29_10:00:02_hourly', 892928],
	['2026-09-29_11:00:02_hourly', 868352],
	['2026-09-29_12:00:02_hourly', 794624],
	['2026-09-29_13:00:01_hourly', 794624],
	['2026-09-29_14:00:01_hourly', 802816],
	['2026-09-29_15:00:02_hourly', 802816],
	['2026-09-29_16:00:02_hourly', 802816],
	['2026-09-29_17:00:02_hourly', 811008]
];

const APP_LOG = [
	'[migrations] started',
	'[migrations] no migrations found',
	'[custom-init] No custom files found, skipping...',
	'[ls.io-init] done.',
	'nginx: [notice] using the "epoll" event method',
	'nginx: [notice] start worker processes',
	'php-fpm: fpm is running, pid 312',
	'php-fpm: ready to handle connections',
	'notify_push: Listening on 0.0.0.0:7867',
	'cron: Running background jobs',
	'cron: background jobs finished in 2.4s',
	'nginx: "GET /status.php HTTP/1.1" 200 181',
	'nginx: "PROPFIND /remote.php/dav/files/olivia/ HTTP/1.1" 207 1204',
	'nginx: "GET /apps/memories/api/days HTTP/1.1" 200 5873',
	'nginx: "PUT /remote.php/dav/files/james/Documents/report.pdf HTTP/1.1" 201 0'
];

const TERMINAL_PROMPT = 'root@nextcloud:/# ';

const WINDOW_APP = 'Traefik';
const expandVariables = (value) => {
	return String(value ?? '').replace(/\$\{[^}:]*:-([^}]*)\}/g, '$1').replace(/\$\{[^}]*\}/g, '');
};

const templates = (appsDir) => {
	const { templates: list } = JSON.parse(fs.readFileSync(path.join(appsDir, 'templates.json'), 'utf8'));
	return list.map((template) => {
		return { ...template, logo: `assets/img/apps/${path.basename(template.logo)}` };
	});
};

const portsOf = (service) => {
	return (service.ports || []).map((port) => {
		const [mapping, type = 'tcp'] = String(port).split('/');
		const parts = mapping.split(':');
		return { ip: (parts.length === 3 ? expandVariables(parts[0]) : ''), publicPort: Number(parts.at(-2) ?? parts.at(-1)), privatePort: Number(parts.at(-1)), type };
	});
};

const mountsOf = (service) => {
	return (service.volumes || [])
		.filter((volume) => { return typeof volume === 'string'; })
		.map(expandVariables)
		.filter((volume) => { return volume.startsWith('/'); })
		.map((volume) => {
			const [source, destination, mode] = volume.split(':');
			return { type: 'bind', source, destination, rw: mode !== 'ro' };
		});
};

const networksOf = (service, appIndex, serviceIndex) => {
	const names = (Array.isArray(service.networks) ? service.networks : Object.keys(service.networks || { default: {} }));
	return Object.fromEntries(names.map((name) => {
		const isShared = (name === 'virgo' || name === 'default');
		const address = (isShared ? `172.30.10.${10 + appIndex * 8 + serviceIndex}` : `172.31.${appIndex}.${serviceIndex + 2}`);
		return [name, { ipAddress: address, gateway: (isShared ? '172.30.0.1' : '') }];
	}));
};

const labelsOf = (service) => {
	return (Array.isArray(service.labels) ? service.labels : Object.entries(service.labels || {}).map(([key, value]) => { return `${key}=${value}`; }));
};

const serviceHasRoute = (service) => {
	return labelsOf(service).some((label) => { return label.startsWith('traefik.http.routers.') && label.includes('.rule='); });
};

const middlewaresOf = (service) => {
	const labels = labelsOf(service);
	const rule = labels.find((entry) => { return entry.startsWith('traefik.http.routers.') && entry.includes('.rule=Host('); });
	const router = (rule ? rule.slice(0, rule.indexOf('.rule=')) : null);
	const label = (router ? labels.find((entry) => { return entry.startsWith(`${router}.middlewares=`); }) : null);
	return (label ? label.slice(label.indexOf('=') + 1) : null);
};

const servicePortOf = (service) => {
	const label = labelsOf(service).find((entry) => { return entry.startsWith('traefik.http.services.') && entry.includes('.loadbalancer.server.port='); });
	return (label ? label.slice(label.indexOf('=') + 1) : null);
};

const SNAPSHOT_RETENTION = { frequently: 0, hourly: 36, daily: 30, weekly: 0, monthly: 60, yearly: 5 };

const isOneShot = (service) => {
	return String(service.restart) === 'no';
};

const templateFor = (catalogueTemplates, name) => {
	const exact = catalogueTemplates.find((entry) => { return entry.name === name; });
	if (exact) {
		return { template: exact, title: exact.title };
	}

	const template = catalogueTemplates.find((entry) => { return entry.multiple === true && name.startsWith(`${entry.name}-`); });
	return { template, title: `${template.title} (${name.slice(template.name.length + 1)})` };
};

const editableEnv = (template, domain) => {
	const fields = (template.env || []).filter((field) => { return field.name.toLowerCase() === 'domain' || (field.editable === true && field.type !== 'password'); });
	if (!fields.some((field) => { return field.editable === true; })) {
		return {};
	}

	return {
		env: Object.fromEntries(fields.map((field) => {
			if (field.name.toLowerCase() === 'domain') {
				return [field.name, domain];
			}

			if (field.type === 'radio' || field.type === 'select') {
				return [field.name, String((field.select.find((option) => { return option.default; }) ?? field.select[0]).value)];
			}

			return [field.name, String(field.default ?? '')];
		}))
	};
};

const installed = ({ appsDir, parseYaml, fqdn, domainName, names = CORE_APP_NAMES, updatable = null }) => {
	const catalogueTemplates = templates(appsDir);
	const configured = [];
	const containers = [];
	const appsResourceMetrics = [];
	names.forEach((name, appIndex) => {
		const { template, title } = templateFor(catalogueTemplates, name);
		const compose = parseYaml(path.join(appsDir, template.repository.stackfile));
		const prefix = template.env?.find((variable) => { return variable.prefix; })?.prefix;
		const host = (prefix ? `${prefix}${(Object.hasOwn(CORE_APPS, name) ? fqdn : domainName)}` : null);
		const usage = (APP_USAGE[name] ?? APP_USAGE[template.name]);
		const services = Object.entries(compose.services).filter(([, service]) => { return !isOneShot(service); });
		const appDomain = ((Object.hasOwn(CORE_APPS, name) || String(template.scope).toLowerCase() === 'node') ? fqdn : domainName);
		configured.push({ id: appIndex + 1, type: 'app', name, title, category: template.categories[0], icon: path.basename(template.logo), canEmbed: template.embed ?? null, canBeRemoved: !Object.hasOwn(CORE_APPS, name), dataset: `messier/apps/${name}`, snapshotPolicy: { mode: 'enabled', retention: SNAPSHOT_RETENTION, rule: 'production' }, ...(Object.hasOwn(CORE_APPS, name) ? {} : editableEnv(template, appDomain)) });
		const routed = services.find(([, service]) => { return serviceHasRoute(service); })?.[0];
		const containerMetrics = services.map(([serviceName, service], serviceIndex) => {
			const id = `${name}-${serviceName}`;
			const share = (serviceName === routed || services.length === 1 ? 0.7 : 0.3 / Math.max(services.length - 1, 1));
			containers.push({
				id,
				names: [`/${name}-${serviceName}-1`],
				image: expandVariables(service.image),
				state: 'running',
				startedAt: new Date(settings.WEATHER_CLOCK - CONTAINER_UPTIME).toISOString(),
				labels: {
					comDockerComposeProject: name,
					comDockerComposeService: serviceName,
					...((host && serviceName === routed) ? {
						[routerLabel(name.replace(/[^a-z0-9]/gi, ''), 'Rule')]: `Host(\`${host}\`)`,
						[routerLabel(name.replace(/[^a-z0-9]/gi, ''), 'Entrypoints')]: 'https',
						...(middlewaresOf(service) ? { [routerLabel(name.replace(/[^a-z0-9]/gi, ''), 'Middlewares')]: middlewaresOf(service) } : {}),
						...(servicePortOf(service) ? { [`traefikHttpServices${routerLabel(name.replace(/[^a-z0-9]/gi, ''), '').slice('traefikHttpRouters'.length)}LoadbalancerServerPort`]: servicePortOf(service) } : {})
					} : {})
				},
				mounts: mountsOf(service),
				hostConfig: { networkMode: service.network_mode ?? 'bridge' },
				networkSettings: { networks: (service.network_mode === 'host' ? { host: { ipAddress: '' } } : networksOf(service, appIndex, serviceIndex)) },
				ports: portsOf(service)
			});
			return {
				id,
				cpu: { percent: usage.cpu * share },
				memory: { usage: usage.memory * MIB * share, percent: usage.memory * MIB * share / TOTAL_MEMORY * 100 },
				network: { rx: usage.rx * MIB * share, tx: usage.tx * MIB * share }
			};
		});
		appsResourceMetrics.push({
			name,
			cpu: { percent: usage.cpu },
			memory: { usage: usage.memory * MIB, percent: usage.memory * MIB / TOTAL_MEMORY * 100 },
			network: { rx: usage.rx * MIB, tx: usage.tx * MIB },
			storage: { dataset: usage.data * GIB, snapshots: usage.snapshots * GIB },
			containers: containerMetrics
		});
	});
	const updated = containers.find((container) => { return container.labels.comDockerComposeProject === updatable; });
	return {
		configured,
		containers,
		appsResourceMetrics,
		imageUpdates: (updated ? [{ containerId: updated.id, app: updatable, service: updated.labels.comDockerComposeService }] : []),
		templates: catalogueTemplates
	};
};

const CUSTOM_TITLE = 'wiki';
const CUSTOM_APP = `custom-${CUSTOM_TITLE}`;
const CUSTOM_ICON = 'bookstack';

const customAppConfig = (domainName) => {
	return {
		name: CUSTOM_TITLE,
		services: [
			{
				name: 'web',
				image: 'lscr.io/linuxserver/bookstack:latest',
				network: 'both',
				domain: `${CUSTOM_TITLE}.${domainName}`,
				port: '80',
				isPrivate: false,
				isRedirectingWww: false,
				restart: 'unless-stopped',
				ports: [],
				volumes: [{ source: 'config', target: '/config', isReadOnly: false }],
				variables: [
					{ name: 'APP_URL', value: `https://${CUSTOM_TITLE}.${domainName}` },
					{ name: 'DB_HOST', value: 'db' },
					{ name: 'DB_DATABASE', value: 'bookstack' }
				]
			},
			{
				name: 'db',
				image: 'lscr.io/linuxserver/mariadb:latest',
				network: 'internal',
				domain: '',
				port: '',
				isPrivate: false,
				isRedirectingWww: false,
				restart: 'unless-stopped',
				ports: [],
				volumes: [{ source: 'db', target: '/config', isReadOnly: false }],
				variables: [{ name: 'MYSQL_DATABASE', value: 'bookstack' }]
			}
		]
	};
};

const customApp = ({ domainName, appIndex }) => {
	const config = customAppConfig(domainName);
	const usage = APP_USAGE[CUSTOM_TITLE];
	const containers = config.services.map((service, serviceIndex) => {
		const router = `customWiki${service.name.charAt(0).toUpperCase()}${service.name.slice(1)}`;
		return {
			id: `${CUSTOM_APP}-${service.name}`,
			names: [`/${CUSTOM_APP}-${service.name}-1`],
			image: service.image,
			state: 'running',
			startedAt: new Date(settings.WEATHER_CLOCK - CONTAINER_UPTIME).toISOString(),
			labels: {
				comDockerComposeProject: CUSTOM_APP,
				comDockerComposeService: service.name,
				...(service.domain ? {
					[routerLabel(router, 'Rule')]: `Host(\`${service.domain}\`)`,
					[routerLabel(router, 'Entrypoints')]: 'https',
					[routerLabel(router, 'Middlewares')]: 'secure-headers@file'
				} : {})
			},
			mounts: service.volumes.map((volume) => { return { type: 'bind', source: `/messier/apps/${CUSTOM_APP}/${volume.source}`, destination: volume.target, rw: !volume.isReadOnly }; }),
			hostConfig: { networkMode: 'bridge' },
			networkSettings: { networks: networksOf({ networks: [...(service.network !== 'public' ? ['internal'] : []), ...(service.network !== 'internal' ? ['virgo'] : [])] }, appIndex, serviceIndex) },
			ports: []
		};
	});
	return {
		configured: { id: appIndex + 1, type: 'app', name: CUSTOM_APP, title: CUSTOM_TITLE, category: 'Custom', icon: null, canEmbed: null, canBeRemoved: true, dataset: `messier/apps/${CUSTOM_APP}`, snapshotPolicy: { mode: 'enabled', retention: SNAPSHOT_RETENTION, rule: 'production' }, custom: { ...config, name: CUSTOM_APP } },
		containers,
		metrics: {
			name: CUSTOM_APP,
			cpu: { percent: usage.cpu },
			memory: { usage: usage.memory * MIB, percent: usage.memory * MIB / TOTAL_MEMORY * 100 },
			network: { rx: usage.rx * MIB, tx: usage.tx * MIB },
			storage: { dataset: usage.data * GIB, snapshots: usage.snapshots * GIB },
			containers: containers.map((container, index) => {
				const share = (index === 0 ? 0.7 : 0.3);
				return { id: container.id, cpu: { percent: usage.cpu * share }, memory: { usage: usage.memory * MIB * share, percent: usage.memory * MIB * share / TOTAL_MEMORY * 100 }, network: { rx: usage.rx * MIB * share, tx: usage.tx * MIB * share } };
			})
		}
	};
};

const appSnapshots = (name = EXAMPLE_APP) => {
	const dataset = `messier/apps/${name}`;
	return Object.fromEntries(SNAPSHOT_HISTORY.map(([stamp, used]) => {
		const snapshotName = `autosnap_${stamp}`;
		const fullName = `${dataset}@${snapshotName}`;
		return [fullName, { name: fullName, dataset, snapshotName, pool: 'messier', properties: { used: { value: used } } }];
	}));
};

const ROLLBACK_APP = 'gitea';
const ROLLBACK_POINT = '2026-09-27_08:12:40';
const ROLLBACK_SNAPSHOT = `update_${ROLLBACK_POINT}`;
const ROLLBACK_IMAGES = {
	server: { image: 'docker.gitea.com/gitea:1.24.5', digest: 'sha256:5f1c8b0d3e6a92f47c1d0b8e4a7f3c29d6e8b1a0f4c7e2d9b3a6f5e8c1d4b7a0' },
	db: { image: 'postgres:17-alpine', digest: 'sha256:a3e9c7d1f5b2846e0c9a1d7f3b5e8c2a4d6f0b9e7c1a3d5f8b2e4c6a9d0f1b3e' }
};

const rollbackSnapshots = (name = ROLLBACK_APP) => {
	const dataset = `messier/apps/${name}`;
	const fullName = `${dataset}@${ROLLBACK_SNAPSHOT}`;
	return {
		...appSnapshots(name),
		[fullName]: { name: fullName, dataset, snapshotName: ROLLBACK_SNAPSHOT, pool: 'messier', properties: { used: { value: 48234496 }, 'univrs:images': { value: JSON.stringify(ROLLBACK_IMAGES) } } }
	};
};

const SNAPSHOT_SEARCH_TERM = 'budget';

const SNAPSHOT_SEARCH_RESULTS = [
	{ path: '/data/olivia/files/Documents/Budget 2025.xlsx', type: 'file', deleted: true, lastSeenSnap: 'autosnap_2026-09-24_00:00:06_daily', versions: [['2025-12-01_00:00:03_monthly', 'added', 48213], ['2026-01-01_00:00:03_monthly', 'modified', 51877]] },
	{ path: '/data/olivia/files/Documents/Budget 2026.xlsx', type: 'file', deleted: false, versions: [['2026-01-01_00:00:03_monthly', 'added', 18342], ['2026-08-01_00:00:17_monthly', 'modified', 44109], ['2026-09-16_00:00:03_daily', 'modified', 46230], ['2026-09-28_17:00:03_hourly', 'modified', 47918]] },
	{ path: '/data/olivia/files/Documents/Budget drafts', type: 'dir', deleted: false, versions: [['2026-03-01_00:00:13_monthly', 'added']] },
	{ path: '/data/olivia/files/Documents/Budget drafts/Budget 2027 draft.xlsx', type: 'file', deleted: false, versions: [['2026-09-16_00:00:03_daily', 'added', 12480], ['2026-09-28_17:00:03_hourly', 'modified', 15236]] },
	{ path: '/data/james/files/Shared/Finance/Q3 budget review.pdf', type: 'file', deleted: false, versions: [['2026-09-07_00:00:13_daily', 'added', 1843200]] }
];

const snapshotSearch = (name = EXAMPLE_APP) => {
	const dataset = `messier/apps/${name}`;
	const mountpoint = `/${dataset}`;
	return SNAPSHOT_SEARCH_RESULTS.map((result) => {
		return {
			...result,
			dataset,
			mountpoint,
			versions: result.versions.map(([stamp, change, size]) => {
				const snapshot = `autosnap_${stamp}`;
				return { snapshot, change, size, snapshotPath: `${mountpoint}/.zfs/snapshot/${snapshot}${result.path}` };
			})
		};
	});
};

const RESTORE_FILE = '/data/olivia/files/Documents/Budget 2026.xlsx';
const RESTORE_SNAPSHOT = 'autosnap_2026-08-01_00:00:17_monthly';
const RESTORE_FOLDER = '/data/olivia/files/Documents';
const RESTORE_NEW_FOLDER = 'Restored';

const RESTORE_TREE = {
	'': ['/data/james/files', '/data/olivia/files'],
	'/data/olivia/files': ['Documents', 'Photos', 'Projects'],
	'/data/olivia/files/Documents': ['Budget drafts', 'Invoices', 'Taxes']
};

const restoreFolders = () => {
	return Object.fromEntries(Object.entries(RESTORE_TREE).map(([parent, children]) => {
		return [parent, children.map((child) => {
			return (parent ? { name: child, path: `${parent}/${child}` } : { name: child.split('/')[2], path: child });
		})];
	}));
};

const BROWSE_SNAPSHOT = 'autosnap_2026-08-01_00:00:17_monthly';
const BROWSE_FOLDER = '/data/olivia/files/Documents';
const BROWSE_FILE = `${BROWSE_FOLDER}/Budget 2026.xlsx`;
const BROWSE_SUBFOLDER = `${BROWSE_FOLDER}/Invoices`;
const BROWSE_PICKS = [`${BROWSE_FOLDER}/Budget 2025.xlsx`, `${BROWSE_FOLDER}/Travel plan.docx`];
const BROWSE_EXCEPTION = `${BROWSE_SUBFOLDER}/Invoice 2026-003.pdf`;

const browseFolder = (parent, name, change = {}) => {
	return { name, path: `${parent}/${name}`, states: [], currentPath: null, changesInside: 0, changeGroups: [], ...change };
};

const browseFile = (parent, name, size, change = {}) => {
	return { name, path: `${parent}/${name}`, size, modifiedAt: '2026-07-28T14:12:00.000Z', states: [], currentPath: null, ...change };
};

const browseListings = () => {
	const home = '/data/olivia/files';
	const inside = (groups) => {
		return { changesInside: groups.reduce((total, group) => { return total + group.count; }, 0), changeGroups: groups };
	};
	const listing = (folders, files) => {
		return { status: 'succeeded', isIndexed: true, isDeleted: false, movedTo: null, folders, files };
	};
	return {
		'': listing([browseFolder('/data/james', 'files', { name: 'james' }), browseFolder('/data/olivia', 'files', { name: 'olivia' })], []),
		[home]: listing([
			browseFolder(home, 'Documents', inside([{ states: ['deleted'], count: 3 }, { states: ['modified'], count: 2 }, { states: ['moved'], count: 1 }, { states: ['renamed'], count: 1 }])),
			browseFolder(home, 'Photos', inside([{ states: ['deleted'], count: 14 }])),
			browseFolder(home, 'Projects')
		], [
			browseFile(home, 'Notes.md', 2140, { states: ['modified'] }),
			browseFile(home, 'Readme.md', 206)
		]),
		[BROWSE_FOLDER]: listing([
			browseFolder(BROWSE_FOLDER, 'Budget drafts', inside([{ states: ['deleted'], count: 1 }, { states: ['modified'], count: 1 }])),
			browseFolder(BROWSE_FOLDER, 'Invoices'),
			browseFolder(BROWSE_FOLDER, 'Taxes', { states: ['renamed'], currentPath: `${BROWSE_FOLDER}/Taxes 2026` })
		], [
			browseFile(BROWSE_FOLDER, 'Budget 2025.xlsx', 51877, { states: ['deleted'] }),
			browseFile(BROWSE_FOLDER, 'Budget 2026.xlsx', 44109, { states: ['modified'] }),
			browseFile(BROWSE_FOLDER, 'Contract.pdf', 284672, { states: ['moved'], currentPath: `${home}/Projects/Contract.pdf` }),
			browseFile(BROWSE_FOLDER, 'Meeting notes.docx', 31744),
			browseFile(BROWSE_FOLDER, 'Travel plan.docx', 18230, { states: ['deleted'] })
		]),
		[BROWSE_SUBFOLDER]: listing([], [
			browseFile(BROWSE_SUBFOLDER, 'Invoice 2026-001.pdf', 91204),
			browseFile(BROWSE_SUBFOLDER, 'Invoice 2026-002.pdf', 88310),
			browseFile(BROWSE_SUBFOLDER, 'Invoice 2026-003.pdf', 90112),
			browseFile(BROWSE_SUBFOLDER, 'Invoice 2026-004.pdf', 93577)
		])
	};
};

const restoreInspection = () => {
	return {
		status: 'succeeded',
		name: RESTORE_FILE.split('/').pop(),
		source: { size: 44109, modifiedAt: '2026-07-28T14:12:00.000Z' },
		existing: { size: 47918, modifiedAt: '2026-09-28T16:41:00.000Z' }
	};
};

const installingJobFor = (name = EXAMPLE_APP) => {
	return { id: `job-install-${name}`, name: 'app:install', opts: {}, data: { config: { name } }, progress: { state: 'active', message: 'Downloading...', progress: {} } };
};

const updateJob = (progress, name = EXAMPLE_APP) => {
	return { id: `job-update-${name}`, name: 'app:update', opts: {}, data: { config: { name } }, progress };
};

const updatingJob = (title, name = EXAMPLE_APP) => {
	return updateJob({
		state: 'active',
		message: `Downloading ${title}...`,
		progress: {
			[name]: { text: 'Pulling', layers: { first: { percentWeighted: 74 }, second: { percentWeighted: 41 } } },
			db: { text: 'Pulled', layers: {} },
			redis: { text: 'Pulled', layers: {} }
		}
	}, name);
};

const rollingBackJob = (title, name = ROLLBACK_APP) => {
	return { id: `job-rollback-${name}`, name: 'app:rollback', opts: {}, data: { config: { name, snapshot: ROLLBACK_SNAPSHOT } }, progress: { state: 'active', message: `Rolling back ${title} data and settings...`, progress: {} } };
};

const updatedJob = (title, name = EXAMPLE_APP) => {
	return updateJob({ state: 'completed', message: `${title} updated.`, progress: {} }, name);
};

const nextcloudAccounts = (now) => {
	const hour = 60 * 60 * 1000;
	return {
		defaultLimit: 50 * GIB,
		users: [
			{ id: 'olivia', displayName: 'Olivia Bennett', email: 'olivia@example.com', enabled: true, groups: ['admin', 'office'], isDefaultLimit: true, limit: 50 * GIB, used: 18.4 * GIB, lastSeen: now - 2 * hour },
			{ id: 'james', displayName: 'James Carter', email: 'james@example.com', enabled: true, groups: ['office'], isDefaultLimit: false, limit: 100 * GIB, used: 71.2 * GIB, lastSeen: now - 26 * hour },
			{ id: 'office', displayName: 'Office', email: 'office@example.com', enabled: true, groups: ['office'], isDefaultLimit: false, limit: null, used: 6.3 * GIB, lastSeen: now - 5 * 24 * hour },
			{ id: 'lucas', displayName: 'Lucas Meyer', email: null, enabled: false, groups: [], isDefaultLimit: true, limit: 50 * GIB, used: 0.2 * GIB, lastSeen: null }
		],
		groups: [
			{ id: 'admin', displayName: 'admin', users: ['olivia'] },
			{ id: 'office', displayName: 'Office', users: ['olivia', 'james', 'office'] }
		]
	};
};

const MAIL_APP = 'mailserver';
const MAIL_DOMAIN = 'example.com';
const DKIM_RECORD = 'v=DKIM1; k=rsa; p=MIIBIjANBgkqhkiG9w0BAQEFAAOCAQ8AMIIBCgKCAQEAu3Rk8vN2yQe5Lx1mPz7cW4hJ0aT9bF6sK2dG8nR1vXqYpE5oU3iL7wC4zM9tB0jH6eA2kS8fD1gN5rV3xQ7yP4lT9uO0iW6cE2bZ1mK8nJ5hG3aF7dS9qR4tY0vX2wU6pL1oI8kM3jH5gB7cN9zE0rT4yQ6sA2dF8hW1vK3mP5nL7xJ9bG0cR2tY4uI6oE8aS1dF3gH5jK7lZ9xC0vB2nM4qW6eR8tY1uI3oP5aS7dF9gH0jK2lZ4xC6vB8nM1qW3eR5tY7uI9oP0aS2dF4gH6jK8lZ1xC3vB5nM7qW9eR0tY2uI4oP6aS8dF1gH3jK5lZ7xC9vB0nM2qW4eR6tY8uI1oP3aS5dF7gH9jQIDAQAB';

const mailDnsRecords = (domain, dkimRecord) => {
	const mailHost = `mail.${MAIL_DOMAIN}`;
	return [
		{ type: 'MX', name: domain, value: mailHost },
		{ type: 'TXT', name: domain, value: 'v=spf1 mx -all' },
		...(dkimRecord ? [{ type: 'TXT', name: `dms._domainkey.${domain}`, value: dkimRecord }] : []),
		{ type: 'TXT', name: `_dmarc.${domain}`, value: 'v=DMARC1; p=quarantine' },
		{ type: 'SRV', name: `_imaps._tcp.${domain}`, value: `0 1 993 ${mailHost}` },
		{ type: 'SRV', name: `_submissions._tcp.${domain}`, value: `0 1 465 ${mailHost}` },
		{ type: 'SRV', name: `_autodiscover._tcp.${domain}`, value: `0 1 443 autodiscover.${MAIL_DOMAIN}` },
		{ type: 'TXT', name: domain, value: `mailconf=https://autoconfig.${MAIL_DOMAIN}/mail/config-v1.1.xml` },
		...(domain === MAIL_DOMAIN ? [
			{ type: 'A', name: mailHost, value: null },
			{ type: 'A', name: `autoconfig.${MAIL_DOMAIN}`, value: null },
			{ type: 'A', name: `autodiscover.${MAIL_DOMAIN}`, value: null },
			{ type: 'PTR', name: null, value: mailHost }
		] : [])
	];
};

const mailDomain = (name, { hasDkim, accounts = 0, aliases = 0 }) => {
	return { name, dkim: (hasDkim ? { selector: 'dms' } : null), records: mailDnsRecords(name, (hasDkim ? DKIM_RECORD : null)), accounts, aliases };
};

const mailDnsChecks = () => {
	return {
		[MAIL_DOMAIN]: mailDnsRecords(MAIL_DOMAIN, DKIM_RECORD).map((record) => {
			if (record.value?.startsWith('v=DMARC1')) {
				return { ...record, status: 'different', found: ['v=DMARC1; p=none'] };
			}

			return { ...record, status: (record.name?.startsWith('_submissions') ? 'missing' : 'valid') };
		})
	};
};

const mailserver = () => {
	return {
		defaultDomain: MAIL_DOMAIN,
		defaultLimit: 32212 * 1024 * 1024,
		domains: [
			mailDomain(MAIL_DOMAIN, { hasDkim: true, accounts: 3, aliases: 3 }),
			mailDomain('example.org', { hasDkim: false, accounts: 1 })
		],
		accounts: [
			{ email: 'contact@example.org', quota: null, limit: 30 * GIB, used: 0.4 * GIB },
			{ email: 'james@example.com', quota: null, limit: 30 * GIB, used: 1.8 * GIB },
			{ email: 'office@example.com', quota: 20 * GIB, limit: 20 * GIB, used: 14.6 * GIB },
			{ email: 'olivia@example.com', quota: 10 * GIB, limit: 10 * GIB, used: 6.2 * GIB }
		],
		aliases: [
			{ address: 'billing@example.com', recipients: ['office@example.com'] },
			{ address: 'hello@example.com', recipients: ['olivia@example.com', 'james@example.com'] },
			{ address: 'support@example.com', recipients: ['helpdesk@example.net'] }
		],
		bans: [
			{ ip: '185.220.101.34', jails: ['postfix-sasl'], since: Date.UTC(2026, 8, 29, 16, 12), until: Date.UTC(2026, 9, 6, 16, 12) },
			{ ip: '45.148.10.92', jails: ['custom'], since: Date.UTC(2026, 8, 27, 9, 30), until: null }
		]
	};
};

const DAY_MS = 24 * 60 * 60 * 1000;

const traefik = (fqdn, now = settings.WEATHER_CLOCK) => {
	const clusterDomain = fqdn.split('.').slice(1).join('.');
	return {
		bans: [
			{
				ip: '203.0.113.77',
				scenarios: ['crowdsecurity/http-sensitive-files'],
				since: Date.UTC(2026, 5, 15, 10, 5),
				until: Date.UTC(2026, 5, 15, 14, 5),
				country: 'NL',
				network: { name: 'Example Hosting B.V.', number: 64500, range: '203.0.113.0/24' },
				requests: 46,
				methods: ['GET'],
				statuses: [403, 404],
				paths: ['/.env', '/.git/config', '/backup.zip'],
				userAgents: ['Mozilla/5.0 (compatible; scanner/2.1)'],
				targets: [{ type: 'node' }]
			},
			{
				ip: '198.51.100.17',
				scenarios: ['crowdsecurity/http-probing', 'crowdsecurity/http-cve-probing'],
				since: Date.UTC(2026, 5, 15, 9, 40),
				until: Date.UTC(2026, 5, 15, 13, 40),
				country: 'US',
				network: { name: 'Example Cloud Inc.', number: 64511, range: '198.51.100.0/24' },
				requests: 112,
				methods: ['GET', 'POST'],
				statuses: [400, 404],
				paths: ['/cgi-bin/luci', '/vendor/phpunit/phpunit/src/Util/PHP/eval-stdin.php'],
				cves: ['CVE-2017-9841'],
				userAgents: ['python-requests/2.32.3'],
				targets: [{ type: 'app', name: 'authelia' }, { type: 'node' }]
			}
		],
		certificates: [
			{ domains: [fqdn], resolver: 'ledns', issuer: "Let's Encrypt R12", issuedAt: now - 38 * DAY_MS, expiresAt: now + 52 * DAY_MS, usedBy: [{ type: 'node' }] },
			{ domains: [`auth.${fqdn}`], resolver: 'le', issuer: "Let's Encrypt R13", issuedAt: now - 21 * DAY_MS, expiresAt: now + 69 * DAY_MS, usedBy: [{ type: 'app', name: 'authelia' }] },
			{ domains: [`photos.${clusterDomain}`], resolver: 'le', issuer: "Let's Encrypt R12", issuedAt: now - 80 * DAY_MS, expiresAt: now + 10 * DAY_MS, usedBy: [] }
		],
		waiting: []
	};
};

const nextcloudAppUpdates = () => {
	return [
		{ id: 'calendar', version: '5.0.7', currentVersion: '5.0.6', changelog: '### Bug Fixes\n\n* **attachments:** share picked files by their real path\n* **editor:** keep the time zone when an event is moved\n* **l10n:** update translations' },
		{ id: 'contacts', version: '7.0.5', currentVersion: '7.0.4', changelog: '### Fixed\n\n* Birthdays of contacts without a year are shown again' },
		{ id: 'richdocuments', version: '8.6.4', currentVersion: '8.6.3', changelog: null }
	];
};

const containerLogs = (now, name = EXAMPLE_APP) => {
	const id = `${name}-${name}`;
	const start = now - APP_LOG.length * 7000;
	return {
		[id]: APP_LOG.map((line, index) => { return `${new Date(start + index * 7000).toISOString().replace('Z', '123456Z')} ${line}`; })
	};
};

const containerTerminal = (name = EXAMPLE_APP) => {
	return { [`${name}-${name}`]: `${TERMINAL_PROMPT}occ status\r\n  - installed: true\r\n  - version: 31.0.8.1\r\n  - versionstring: 31.0.8\r\n  - edition: \r\n  - maintenance: false\r\n  - needsDbUpgrade: false\r\n${TERMINAL_PROMPT}` };
};

const certificateReason = (fqdn, status, acmeError) => {
	if (status === 'issued') {
		return null;
	}

	if (status === 'unresolved') {
		return `${fqdn} does not resolve yet. DNS may still be propagating, or the record was not created.`;
	}

	const cause = (acmeError
		? `Let's Encrypt could not issue a certificate for ${fqdn}: ${acmeError}.`
		: `Let's Encrypt has not issued a certificate for ${fqdn} yet.`);
	if (fqdn.toLowerCase().endsWith('.univrs.cloud')) {
		return `${cause} The check runs through fleet: make sure this node can reach fleet and that the router does not intercept DNS on port 53.`;
	}

	return `${cause} Let's Encrypt has to reach this node on TCP 80: make sure port 80 is forwarded to this node, that the A record points to your public IP, and that the connection is not behind CGNAT.`;
};

const certificate = (fqdn, status, acmeError = null) => {
	return {
		fqdn,
		status,
		reason: certificateReason(fqdn, status, acmeError),
		canSkip: !fqdn.toLowerCase().endsWith('.univrs.cloud')
	};
};

export {
	CORE_APP_NAMES,
	queuedJob,
	downloadingJob,
	installingJob,
	catalogue,
	running,
	runningApps,
	EXAMPLE_APP,
	installed,
	CUSTOM_APP,
	CUSTOM_ICON,
	customAppConfig,
	customApp,
	WINDOW_APP,
	appSnapshots,
	nextcloudAppUpdates,
	nextcloudAccounts,
	MAIL_APP,
	mailDomain,
	mailDnsChecks,
	mailserver,
	traefik,
	ROLLBACK_APP,
	ROLLBACK_POINT,
	rollbackSnapshots,
	rollingBackJob,
	SNAPSHOT_CLOCK,
	SNAPSHOT_SEARCH_TERM,
	snapshotSearch,
	RESTORE_FILE,
	RESTORE_SNAPSHOT,
	RESTORE_FOLDER,
	RESTORE_NEW_FOLDER,
	restoreFolders,
	restoreInspection,
	BROWSE_SNAPSHOT,
	BROWSE_FOLDER,
	BROWSE_FILE,
	BROWSE_SUBFOLDER,
	BROWSE_PICKS,
	BROWSE_EXCEPTION,
	browseListings,
	installingJobFor,
	updatingJob,
	updatedJob,
	containerLogs,
	containerTerminal,
	certificate
};
