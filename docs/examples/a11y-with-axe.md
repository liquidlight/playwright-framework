---
title: Accessibility with AXE
nav_order: 4
parent: Example Tests
---

# Testing Accessibility with AXE

Detects whether a page or elements are accessible. More information in the [package README](https://www.npmjs.com/package/@axe-core/playwright) or in the [Playwright docs](https://playwright.dev/docs/accessibility-testing).

`@axe-core/playwright` and `axe-html-reporter` are pre-installed.

`assertPageIsAccessible` scans the page, attaches an HTML report to the test and fails if there are any violations:

```ts
import { test, assertPageIsAccessible } from '@liquidlight/playwright-framework';

/**
 * Ensure our base page template is accessible
 */
test('"Tests" page is accessible', async ({ page }, testInfo) => {
	await page.goto('/tests');

	await assertPageIsAccessible(page, testInfo);
});
```

To change what is scanned, run `AxeBuilder` yourself and pass the results in:

```ts
import { test, assertPageIsAccessible } from '@liquidlight/playwright-framework';
import AxeBuilder from '@axe-core/playwright';

test('Main content is accessible', async ({ page }, testInfo) => {
	await page.goto('/tests');

	const results = await new AxeBuilder({ page })
		.include('main')
		.analyze();

	await assertPageIsAccessible(page, testInfo, results);
});
```
