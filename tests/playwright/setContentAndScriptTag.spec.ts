import fs from 'fs';
import os from 'os';
import path from 'path';
import { test, expect } from '../../src/index';

test('setContentAndScriptTag inlines a classic script', async ({ page }) => {
	await page.setContentAndScriptTag(
		'<p id="target"></p>',
		'tests/playwright/fixtures/classic.js',
	);

	await expect(page.locator('#target')).toHaveText('classic');
});

test('setContentAndScriptTag sets the content without a script', async ({ page }) => {
	await page.setContentAndScriptTag('<p id="target">content</p>');

	await expect(page.locator('#target')).toHaveText('content');
});

test('setContentAndScriptTag loads an ES module that imports another file', async ({ page }) => {
	await page.setContentAndScriptTag(
		'<p id="target"></p>',
		'tests/playwright/fixtures/module/entry.js',
	);

	await expect(page.locator('#target')).toHaveText('module');
});

test('setContentAndScriptTag returns a 404 for a folder or a malformed path', async ({ page }) => {
	await page.setContentAndScriptTag(
		'<p id="target"></p>',
		'tests/playwright/fixtures/module/entry.js',
	);

	const statuses = await page.evaluate(() => Promise.all(
		['/tests/', '/%E0%A4%A', '/missing.js'].map(async (url) => (await fetch(url)).status),
	));

	expect(statuses).toEqual([404, 404, 404]);
});

test('setContentAndScriptTag loads an ES module from a folder with a # ? or % in its name', async ({ page }, testInfo) => {
	const dir = testInfo.outputPath('odd #?% name');

	fs.mkdirSync(dir, { recursive: true });
	fs.copyFileSync('tests/playwright/fixtures/module/entry.js', path.join(dir, 'entry.js'));
	fs.copyFileSync('tests/playwright/fixtures/module/chunk.js', path.join(dir, 'chunk.js'));

	await page.setContentAndScriptTag(
		'<p id="target"></p>',
		path.relative(process.cwd(), path.join(dir, 'entry.js')),
	);

	await expect(page.locator('#target')).toHaveText('module');
});

test('setContentAndScriptTag rejects an ES module outside the working directory', async ({ page }) => {
	const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'set-content-and-script-tag-'));
	const scriptPath = path.join(dir, 'entry.js');

	fs.writeFileSync(scriptPath, "export const label = 'outside';");

	try {
		await expect(page.setContentAndScriptTag('<p id="target"></p>', scriptPath))
			.rejects.toThrow('can only load an ES module');
	} finally {
		fs.rmSync(dir, { recursive: true, force: true });
	}
});

test('setContentAndScriptTag sends requests for other pages to serve', async ({ page }) => {
	await page.setContentAndScriptTag(
		'<p id="target"></p>',
		'tests/playwright/fixtures/module/entry.js',
		{
			serve: request => ({ body: `<h1>${request.method()} ${new URL(request.url()).pathname}</h1>` }),
		},
	);

	await expect(page.locator('#target')).toHaveText('module');

	await page.evaluate(() => {
		window.location.assign('/contact');
	});
	await expect(page.getByRole('heading')).toHaveText('GET /contact');
});

test('setContentAndScriptTag sends a path that is a project folder to serve', async ({ page }) => {
	await page.setContentAndScriptTag(
		'',
		'tests/playwright/fixtures/module/entry.js',
		{
			serve: () => ({ status: 404, body: '<h1>Not a file</h1>' }),
		},
	);

	const response = await page.goto(new URL('/tests', page.url()).toString());

	expect(response?.status()).toBe(404);
	await expect(page.getByRole('heading')).toHaveText('Not a file');
});

test('setContentAndScriptTag only defaults a serve reply to HTML when it sets no type', async ({ page }) => {
	await page.setContentAndScriptTag('', '', {
		serve: (request) => {
			switch (new URL(request.url()).pathname) {
				case '/json':
					return { json: { ok: true } };
				case '/header':
					return { headers: { 'Content-Type': 'text/plain' }, body: 'plain' };
				case '/path':
					return { path: 'package.json' };
				default:
					return { body: '<p>page</p>' };
			}
		},
	});

	const types = await page.evaluate(() => Promise.all(
		['/json', '/header', '/path', '/page'].map(async url => (await fetch(url)).headers.get('content-type')),
	));

	expect(types).toEqual(['application/json', 'text/plain', 'application/json', 'text/html']);
});

test('setContentAndScriptTag sends a query or a POST to the page to serve', async ({ page }) => {
	await page.setContentAndScriptTag('<p id="target">page</p>', '', {
		serve: request => ({ body: `served ${request.method()} ${new URL(request.url()).search}` }),
	});

	await expect(page.locator('#target')).toHaveText('page');

	const bodies = await page.evaluate(() => Promise.all([
		fetch('/?type=1234').then(response => response.text()),
		fetch('/', { method: 'POST', body: 'a=1' }).then(response => response.text()),
	]));

	expect(bodies).toEqual(['served GET ?type=1234', 'served POST ']);
});

test('setContentAndScriptTag sends a 404 when serve returns nothing', async ({ page }) => {
	await page.setContentAndScriptTag('', '', {
		serve: (request) => {
			if (new URL(request.url()).pathname === '/contact') {
				return { body: '<h1>Contact</h1>' };
			}
		},
	});

	const statuses = await page.evaluate(() => Promise.all(
		['/contact', '/other'].map(async url => (await fetch(url)).status),
	));

	expect(statuses).toEqual([200, 404]);
});

test('setContentAndScriptTag serves other pages to a classic script', async ({ page }) => {
	await page.setContentAndScriptTag(
		'<p id="target"></p>',
		'tests/playwright/fixtures/classic.js',
		{
			serve: () => ({ body: '<h1>Contact</h1>' }),
		},
	);

	await expect(page.locator('#target')).toHaveText('classic');

	const html = await page.evaluate(() => fetch('/contact').then(response => response.text()));

	expect(html).toBe('<h1>Contact</h1>');
});
