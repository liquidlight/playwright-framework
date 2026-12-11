import type { FrameworkTestConfig } from './types.js';

import { execSync } from 'child_process';
import { fileURLToPath } from 'url';
import { dirname } from 'path';
import { existsSync } from 'fs';

// Get the directory containing the compiled output.
// The CJS build already has __dirname available for free. The ESM build
// does not, and `import.meta.url` can't be used here because this same
// source is also compiled to CommonJS, where a literal `import.meta`
// token is a syntax error. Instead, derive the file location from the
// raw V8 call sites. The formatted `stack` string can't be used, as
// source-map-support (installed by Playwright) rewrites it to point at
// the TypeScript source, which is not published.
function getPackageDir(): string {
	if (typeof __dirname !== 'undefined') {
		return __dirname;
	}

	const originalPrepareStackTrace = Error.prepareStackTrace;
	let fileName: string | undefined;

	try {
		Error.prepareStackTrace = (_, callSites) => callSites;
		const callSites = new Error().stack as unknown as NodeJS.CallSite[];
		fileName = callSites[0]?.getFileName() ?? undefined;
	} finally {
		Error.prepareStackTrace = originalPrepareStackTrace;
	}

	if (!fileName) {
		throw new Error('@liquidlight/playwright-framework: unable to resolve package directory in ESM context');
	}

	return dirname(fileName.startsWith('file://') ? fileURLToPath(fileName) : fileName);
}

const packageDir = getPackageDir();

// The CI reporter, compiled to .js in dist, or the TypeScript source when running from src
const ciReporter = [packageDir + '/reporters/ci.js', packageDir + '/reporters/ci.ts']
	.find(path => existsSync(path)) ?? packageDir + '/reporters/ci.js';

export const baseConfig: FrameworkTestConfig = {
	// Projects
	projects: [],

	/* Run tests in files in parallel */
	fullyParallel: true,
	/* Fail the build on CI if you accidentally left test.only in the source code. */
	forbidOnly: !!process.env.CI,

	quiet: !!process.env.CI,
	/* Retry on CI only */
	retries: process.env.CI ? 2 : 0,
	/* Opt out of parallel tests on CI. */
	workers: process.env.CI ? 1 : undefined,

	/* Shared settings for all the projects below. See https://playwright.dev/docs/api/class-testoptions. */
	use: {
		/* Collect trace when retrying the failed test. See https://playwright.dev/docs/trace-viewer */
		trace: 'on-first-retry',
		screenshot: 'only-on-failure'
	},

	/* Add custom css for screenshots */
	expect: {
		toHaveScreenshot: {
			stylePath: packageDir + '/screenshot.css'
		},
	},

	/* Reporter to use. See https://playwright.dev/docs/test-reporters */
	reporter: (
		process.env.CI ?
			[
				[ciReporter],
				[
					'junit',
					{
						outputFile: './playwright-report/playwright-report.xml'
					}
				]
			] :
			[
				[
					'list',
					{
						printSteps: true
					}
				],
				[
					'monocart-reporter',
					{
						name: 'Playwright Report',
						outputFile: './test-results/report.html',
						customFieldsInComments: true,
						mermaid: {
							scriptSrc: 'https://cdn.jsdelivr.net/npm/mermaid@latest/dist/mermaid.min.js',
							// mermaid config: https://mermaid.js.org/config/schema-docs/config.html
							config: {
								startOnLoad: false
							}
						},

						tags: {
							vr: {
								style: {
									background: '#6e178f'
								},
								description: '"Visual Regression (VR)" is a technology that allows you to test the visual appearance of a web page'
							},
							snapshot: {
								style: {
									background: '#ff8f00'
								},
								description: 'Snapshots are tests which require saving of an initial state of a web page'
							},
						},

						columns: (defaultColumns: any) => {
							// add `device` column after `duration` column
							const index = defaultColumns.findIndex((column: any) => column.id === 'duration');
							defaultColumns.splice(
								index,
								0,
								{
									id: 'label',
									name: 'Label',
									width: 150,
									formatter: (v: string) => v ?? ''
								},
								{
									id: 'env',
									name: 'Environment',
									width: 150,
									formatter: (v?: string) => (v ? v.charAt(0).toUpperCase() + v.slice(1) : '')
								},
								{
									id: 'device',
									name: 'Device',
									width: 150,
									formatter: (v: string) => v ?? ''
								}
							);
							defaultColumns.push({
								id: 'description',
								name: 'Description',
								markdown: true,
								searchable: true
							});
						},

						visitor: (data: any, pwData: any) => {
							// add `device` for project data
							if (data.type === 'suite' && data.suiteType === 'project') {
								data.label = data.metadata && data.metadata.label;
								data.env = data.metadata && data.metadata.env;
								data.device = data.metadata && data.metadata.device;
								return;
							}

							// add `device` for case data
							if (data.type === 'case') {
								let parent = pwData.parent;
								while (parent) {
									if (parent.project) {
										const project = parent.project();
										if (project.metadata) {
											data.label = project.metadata.label;
											data.env = project.metadata.env;
											data.device = project.metadata.device;
										}
										break;
									}
									parent = parent.parent;
								}
							}

						},

						onEnd: async (reportData: any, helper: any) => {
							const hasFailed = helper.find((item: any) => item.type === 'case' && item.caseType === 'failed');
							if (hasFailed) {
								console.log('There are some of the tests failed, open report ...');
								// Quoted, so a path with a space in it stays one argument
								execSync(`npx monocart show-report ${JSON.stringify(reportData.htmlPath)}`);
							}
						}
					}
				]
			]
	)
}
