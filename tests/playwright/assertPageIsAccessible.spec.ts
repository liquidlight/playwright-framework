import { test, expect, assertPageIsAccessible } from '../../src/index';

test('assertPageIsAccessible attaches the report for an accessible page', async ({ page }, testInfo) => {
	await page.setContent('<html lang="en"><head><title>Page</title></head><body><main><h1>Page</h1></main></body></html>');

	await assertPageIsAccessible(page, testInfo);

	const report = testInfo.attachments.find(attachment => attachment.name === 'accessibility-scan-results');

	expect(report?.contentType).toBe('text/html');
	expect(report?.body?.toString()).toContain('<html');
});

test('assertPageIsAccessible fails for a page with violations', async ({ page }, testInfo) => {
	await page.setContent('<html lang="en"><head><title>Page</title></head><body><main><img src="a.png"></main></body></html>');

	await expect(assertPageIsAccessible(page, testInfo)).rejects.toThrow('image-alt');
});
