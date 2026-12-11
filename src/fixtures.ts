import type { FixtureResponse, FrameworkTest, SetContentAndScriptTagOptions } from "./types.js";

import { test as playwrightTest } from "@playwright/test";
import fs from 'fs';
import path from 'path';
import { isModuleScript, matchUrlHostToEnv } from "./utils.js";

// Origin that setContentAndScriptTag serves the HTML and an ES module script from
const FIXTURE_ORIGIN = 'https://set-content-and-script-tag.test';

// Make a URL absolute, leaving it as it is when it can't be resolved
function resolveUrl(url: string, baseURL?: string): string {
	try {
		return new URL(url, baseURL).toString();
	} catch {
		return url;
	}
}

// Check if a route.fulfill() reply sets its own content type: directly, in its
// headers (or those of the `response` it copies), or through `json` or `path`
function hasContentType(reply: FixtureResponse): boolean {
	const headers = reply.headers ?? reply.response?.headers() ?? {};

	return Boolean(reply.contentType)
		|| reply.json !== undefined
		|| Boolean(reply.path)
		|| Object.keys(headers).some(header => header.toLowerCase() === 'content-type');
}

/**
 * Test
 *
 * Override the test to check/modify the host before proceeding
 */
export const test = playwrightTest.extend< FrameworkTest >({
	// Allow hosts to be passed through as a parameter in the pag
	hosts: [
		[],
		{ option: true }
	],

	// Build on Playwright's own context, which records video and can be reused
	// between tests, rather than creating a bare one
	context: async ({ context, hosts }, use) => {
		// Routing turns off the HTTP cache, so only intercept when there are hosts to swap
		if (hosts.length) {
			await context.route('**', async (route, request) => {
				// Get the URL we're going to
				const url = request.url(),
					// Run it against the match functions
					matchedHost = matchUrlHostToEnv(hosts, url);

				// If they are different
				if (url !== matchedHost) {
					// Redirect to the matched host. A 307 keeps the method and body, where a
					// browser follows a 302 with a GET, losing a form's POST
					await route.fulfill({
						status: 307,
						headers: {
							'location': matchedHost,
						},
						body: ''
					});

					return;
				}

				// Otherwise continue on our way
				await route.continue();
			});
		}

		await use(context);
	},

	// Record every URL requested through the `request` fixture
	request: async ({ request, baseURL }, use, testInfo) => {
		// get, post, put, patch, delete and head all call fetch
		const fetch = request.fetch.bind(request);

		request.fetch = async (urlOrRequest, options?) => {
			const isString = typeof urlOrRequest === 'string',
				method = (options?.method ?? (isString ? 'GET' : urlOrRequest.method())).toUpperCase(),
				url = resolveUrl(isString ? urlOrRequest : urlOrRequest.url(), baseURL);

			// Add URL as annotation
			testInfo.annotations.push({type: 'request', description: `${method} ${url}`});

			return fetch(urlOrRequest, options);
		};

		await use(request);
	},

	// Overwrite the page
	page: async ({ page, hosts, baseURL }, use, testInfo) => {
		// Create a reference of the original goto
		const goto = page.goto.bind(page);

		// Overwrite the goto function
		page.goto = async (url: string, options?) => {
			// Define URL with correct host
			url = (matchUrlHostToEnv(hosts, url) ?? url);

			// Add URL as annotation, resolved against the baseURL so it can be clicked
			playwrightTest.info().annotations.push({type: 'goto', description: resolveUrl(url, baseURL)});

			// Carry on with the original page.goto
			return goto(url, options);
		}

		/**
		 * Allow quick setting of HTML and JS file
		 * @param content The HTML content
		 * @param scriptPath The path to the JS file, relative to the current working directory
		 * @param options.serve Answers requests to the stand-in origin that aren't for a project file
		 */
		page.setContentAndScriptTag = async (content: string = '', scriptPath: string = '', options: SetContentAndScriptTagOptions = {}) => {
			const { serve } = options,
				isModule = Boolean(scriptPath) && isModuleScript(fs.readFileSync(scriptPath, 'utf8'));

			// A classic script can be inlined into the page, unless other pages are served
			if (!isModule && !serve) {
				await page.setContent(content);

				// Load the JS, if there is any
				if (scriptPath) {
					await page.addScriptTag({
						path: scriptPath,
					});
				}

				return;
			}

			// An ES module (e.g. a Vite build) can import other files (shared chunks) by a
			// relative URL, which can't resolve when inlined, and a script can only fetch
			// the pages `serve` answers from the same origin. Serve the HTML and the files
			// under the current working directory from a stand-in origin instead, and
			// load the script from there
			const relativeScriptPath = path.relative(process.cwd(), path.resolve(scriptPath));

			// Only files under the working directory can be served, as the browser drops a
			// leading `../` from the URL
			if (
				relativeScriptPath === '..'
				|| relativeScriptPath.startsWith(`..${path.sep}`)
				|| path.isAbsolute(relativeScriptPath)
			) {
				throw new Error(`setContentAndScriptTag can only load an ES module, or a script with \`serve\`, from inside ${process.cwd()}: ${scriptPath}`);
			}

			await page.unroute(`${FIXTURE_ORIGIN}/**`);
			await page.route(`${FIXTURE_ORIGIN}/**`, async (route) => {
				const { pathname, search } = new URL(route.request().url());

				// Only the page's own request gets the HTML: a query (e.g. a TYPO3 `?type=`
				// request) or a form posted back to the page goes to `serve`
				if (pathname === '/' && !search && route.request().method() === 'GET') {
					await route.fulfill({
						contentType: 'text/html',
						body: content,
					});

					return;
				}

				let filePath: string | undefined;

				try {
					filePath = path.resolve(process.cwd(), `.${decodeURIComponent(pathname)}`);
				} catch {
					// A malformed escape (e.g. `%E0%A4%A`) can't match a file
				}

				// Only serve files from disk: a folder, or something missing, falls through
				if (filePath && fs.statSync(filePath, { throwIfNoEntry: false })?.isFile()) {
					await route.fulfill({ path: filePath });

					return;
				}

				// Anything else, such as another page of the site, goes to the test's handler.
				// A handler that returns nothing leaves the request to the 404 below
				const reply = await serve?.(route.request());

				if (reply) {
					// Default to HTML only when the reply doesn't set a type itself, as
					// route.fulfill() lets `contentType` replace every other way of setting it
					await route.fulfill({
						...(hasContentType(reply) ? {} : { contentType: 'text/html' }),
						...reply,
					});

					return;
				}

				await route.fulfill({ status: 404 });
			});

			await goto(`${FIXTURE_ORIGIN}/`);

			if (!scriptPath) {
				return;
			}

			await page.addScriptTag({
				// Encoded, so a `#`, `?` or `%` in a folder or file name stays part of the path
				url: `/${relativeScriptPath.split(path.sep).map(encodeURIComponent).join('/')}`,
				...(isModule ? { type: 'module' } : {}),
			});
		}

		// Use the page
		await use(page);

		// Record where the page ended up, to show redirects in the CI reporter. Skip the
		// stand-in origin setContentAndScriptTag uses, as that link goes nowhere
		const finalUrl = page.url();
		if (/^https?:/.test(finalUrl) && !finalUrl.startsWith(`${FIXTURE_ORIGIN}/`)) {
			testInfo.annotations.push({type: 'page-url', description: finalUrl});
		}
	}
});
