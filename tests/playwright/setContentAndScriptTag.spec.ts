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

test('setContentAndScriptTag rejects an ES module outside the working directory', async ({ page }) => {
	const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'set-content-and-script-tag-'));
	const scriptPath = path.join(dir, 'entry.js');

	fs.writeFileSync(scriptPath, "export const label = 'outside';");

	try {
		await expect(page.setContentAndScriptTag('<p id="target"></p>', scriptPath))
			.rejects.toThrow('can only load an ES module from inside');
	} finally {
		fs.rmSync(dir, { recursive: true, force: true });
	}
});
