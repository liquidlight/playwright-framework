import type { Page, TestInfo } from '@playwright/test';

import AxeBuilder from '@axe-core/playwright';
import { expect } from '@playwright/test';
import { createHtmlReport } from 'axe-html-reporter';

// What AxeBuilder.analyze() resolves to
export type AxeResults = Awaited<ReturnType<AxeBuilder['analyze']>>;

/**
 * Test the accessibility of a page, generate a HTML report and attach
 *
 * @param page - The Page object for the test
 * @param testInfo - The testInfo object
 * @param results - AxeBuilder Results if tested outside the method
 *
 * @returns void
 */
export async function assertPageIsAccessible(page: Page, testInfo: TestInfo, results?: AxeResults) {
	// Generate results if not passed in
	results ??= await new AxeBuilder({ page }).analyze();

	// Attach the HTML report from memory, so tests running in parallel can't
	// overwrite each other's report file
	await testInfo.attach('accessibility-scan-results', {
		body: createHtmlReport({
			results,
			options: {
				doNotCreateReportFile: true,
			},
		}),
		contentType: 'text/html',
	});

	expect(results.violations).toEqual([]);
}
