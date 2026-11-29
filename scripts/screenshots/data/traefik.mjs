import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const IMAGES_DIR = path.join(path.dirname(fileURLToPath(import.meta.url)), 'traefik');
const NARROW_MAX_WIDTH = 1100;
const FLOATING_SIZE = { width: 1006, height: 802 };

const dataUrl = (name) => {
	return `data:image/png;base64,${fs.readFileSync(path.join(IMAGES_DIR, name)).toString('base64')}`;
};

const windowPage = () => {
	return `<!doctype html><html><head><meta charset="utf-8"><style>
		html, body { height: 100%; margin: 0; overflow: hidden; }
		body { background: linear-gradient(to right, #fafafa 16.1%, #e6e6e6 16.1% 16.2%, #f2f2f2 16.2%); }
		img { display: block; width: 100%; height: auto; }
		@media (max-width: ${NARROW_MAX_WIDTH}px) {
			body { background: linear-gradient(to right, #fafafa 6.2%, #e6e6e6 6.2% 6.3%, #f2f2f2 6.3%); }
		}
	</style></head><body><picture><source media="(max-width: ${NARROW_MAX_WIDTH}px)" srcset="${dataUrl('narrow.png')}"><img src="${dataUrl('wide.png')}"></picture></body></html>`;
};

export {
	FLOATING_SIZE,
	windowPage
};
