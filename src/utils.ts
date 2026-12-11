import type { Project } from '@playwright/test';
import type {
	PlainObject,
	ProjectConfig
} from './types.js';
import { devices } from '@playwright/test';
import fs from 'fs';
import path from 'path';
import vm from 'vm';

/**
 * Consts
 */

// What default devices should we test on
export const defaultDevices: string[] = ['Desktop Edge', 'Desktop Safari', 'iPhone 15'];

// Folders AI coding agents keep inside a project, which can hold full copies of it as git
// worktrees (with their own tests and node_modules): Claude Code, Gemini CLI and Kilo Code
// keep them in `worktrees/` in their own folder, older Conductor versions in `.conductor/`,
// and `.worktrees/` is a common place to put them by hand
export const agentFolders: string[] = ['.claude', '.conductor', '.gemini', '.kilo', '.worktrees'];

// Get the current environment
export const getEnv = () =>
	process.env.npm_config_env ||
	process.env.PLAYWRIGHT_ENV ||
	process.env.ENV ||
	'local'
;

export const normalizeUrl = (url: string) => url.endsWith('/') ? url.slice(0, -1) : url;

/**
 * Functions
 */
export function generateDynamicTestProjects(projects: string[]): Project[]
{
	const firstMobile: string | undefined = projects.find(name => devices[name] ? devices[name].isMobile : undefined);
	const firstDesktop: string | undefined = projects.find(name => devices[name] ? !devices[name].isMobile : undefined);

	return projects.map((device, index) => convertDeviceToPlaywrightProject(
		device,
		{
			firstDevice: (index === 0),
			firstMobile: (device === firstMobile),
			firstDesktop: (device === firstDesktop),
		}
	));
}

// Convert a single device name to a Playwright project
export function convertDeviceToPlaywrightProject(title: string = '', config?: ProjectConfig): Project {
	const deviceConfig = devices[title];

	if (!deviceConfig) {
		throw new Error(`Device configuration not found: ${title}`);
	}

	// Create an item for the device
	const firstDeviceTest = '|unit|spec',
		item: any = {
			name: title,
			use: deviceConfig,
			testMatch: [],
			// Shown in the Device and Environment columns of the local HTML report
			metadata: {
				device: title,
				env: getEnv(),
			},
		};

	// If the first device, match filename.unit.ts & filename.spec.ts
	item.testMatch.push('test' + (config?.firstDevice ? firstDeviceTest : ''));

	// If the device is mobile, add `filename.mobile.test.ts
	item.testMatch.push(
			deviceConfig.isMobile ?
			'mobile\\.(test' + (config?.firstMobile ? firstDeviceTest : '') + ')'
			: ''
	);

	// If the device is mobile, add `filename.mobile.test.ts
	item.testMatch.push(
			!deviceConfig.isMobile ?
			'desktop\\.(test' + (config?.firstDesktop ? firstDeviceTest : '') + ')'
			: ''
	);

	item.testMatch = item.testMatch
		.filter((match: string) => match)
		// Matched against the whole path, so only the file name is held to the pattern
		.map((match: string) => new RegExp(`(?:^|[\\\\/])[^.\\\\/]+\\.(${match})\\.[cm]?[jt]sx?$`));

	// Return the item
	return item;
}

// A `testIgnore` pattern for the agent folders inside `root`. Playwright checks it against the
// whole path, so it is tied to the root: a plain `**/.claude/**` would also skip every test
// when Playwright is run from inside a worktree, as its own path has `.claude/` in it
export function ignoreAgentFolders(root: string = process.cwd(), folders: string[] = agentFolders): RegExp {
	const escape = (value: string) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
	const rootPattern = root
		.split(/[\\/]+/)
		.filter((segment, index) => segment || index === 0)
		.map(escape)
		.join('[\\\\/]');

	return new RegExp(`^${rootPattern}[\\\\/](?:.*[\\\\/])?(?:${folders.map(escape).join('|')})[\\\\/]`, 'i');
}

// Swap a host based on environment
export function matchUrlHostToEnv(hosts: any, path: string): string {
	// Is the path a valid URL
	if (!URL.canParse(path)) {
		return path;
	}

	// Parse the URL
	const url = new URL(path);

	// Get the new origin
	const base = matchHostnameToEnv(hosts, normalizeUrl(url.origin));

	// Reconstruct the URL with the new base
	return normalizeUrl(base) + url.pathname + url.search + url.hash;
}

// Swap the host based on environment
export function matchHostnameToEnv(hosts: any[], origin: string): string {
	// Get the current environment
	const env = getEnv();

	// Loop through hosts
	for (const host of hosts) {
		// Get all the URLs from the host
		const urls = new Set<string>(Object.values(host).map(url => normalizeUrl(url as string)));
		// Is our origin in that set?
		if (urls.has(origin)) {
			// Find the matching key without looping through all entries
			for (const key in host) {
				if (normalizeUrl(host[key]) === origin) {
					return key === env ? origin : host[env] || origin;
				}
			}
		}
	}
	return origin;
}

// Allow deep merging of objects
export function deepMerge<T extends PlainObject>(target: T, ...sources: PlainObject[]): T {
	if (!sources.length) return target;
	const source = sources.shift() as PlainObject;

	if (isObject(target) && isObject(source)) {
		for (const key in source) {
			if (isObject(source[key])) {
				// Start afresh if there is nothing to merge into, such as a string or RegExp
				if (!isObject(target[key])) Object.assign(target, { [key]: {} });
				deepMerge(target[key] as PlainObject, source[key] as PlainObject);
			} else {
				Object.assign(target, { [key]: source[key] });
			}
		}
	}

	return deepMerge(target, ...sources);
}

// Detect if a variable is a plain object, so a RegExp, array or class instance is
// copied over whole rather than merged key by key (which empties a RegExp into `{}`)
export function isObject(item: any): item is PlainObject {
	if (!item || typeof item !== 'object') {
		return false;
	}

	const prototype = Object.getPrototypeOf(item);

	return prototype === Object.prototype || prototype === null;
}

// Detect if a script is an ES module, by looking for a static import or export
// statement, or `import.meta` (which Vite uses to load chunks dynamically)
export function isModuleScript(source: string): boolean {
	// Anything that compiles as a classic script is one, whatever its comments say
	try {
		new vm.Script(source);

		return false;
	} catch (error) {
		if (!(error instanceof SyntaxError)) {
			throw error;
		}
	}

	return /(^|[;}\n])\s*(import\s*["'{*]|import\s+[\w$]|export\s*[{*]|export\s+(default|const|let|var|function|class|async)\b)/.test(source)
		|| /\bimport\.meta\b/.test(source);
}

// Resolve a Vite manifest entry to its built asset path
export function viteAsset(entry: string, basePath: string = 'html/_assets/vite'): string {
	const manifestPath = path.resolve(process.cwd(), `${basePath}/.vite/manifest.json`);
	const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));

	if (!manifest[entry]) {
		throw new Error(`viteAsset: no entry found in manifest for "${entry}"`);
	}

	return `${basePath}/${manifest[entry].file}`;
}
