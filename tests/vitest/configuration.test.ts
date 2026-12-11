import { describe, test, expect } from 'vitest';
import configuration from '../../src/configuration';
import { baseConfig } from '../../src/baseConfig';

const hosts = [{ local: 'https://example.ddev.site', production: 'https://www.example.com' }];

describe('configuration', () => {
	test('should pass the hosts to the tests', () => {
		expect(configuration({ hosts }).use.hosts).toEqual(hosts);
	});

	test('should not carry hosts over to a later call without them', () => {
		configuration({ hosts });

		expect(configuration({ inputDevices: ['Desktop Chrome'] }).use.hosts).toBeUndefined();
	});

	test('should ignore agent folders in the project', () => {
		const [ignore] = configuration().testIgnore;

		expect(ignore.test(`${process.cwd()}/.claude/worktrees/fix/app/read-more.spec.ts`)).toBe(true);
		expect(ignore.test(`${process.cwd()}/app/read-more.spec.ts`)).toBe(false);
	});

	test('should add a project\'s own testIgnore to the agent folders', () => {
		const ownIgnore = /legacy/;

		expect(configuration({}, { testIgnore: ownIgnore }).testIgnore).toEqual([expect.any(RegExp), ownIgnore]);
		expect(configuration({}, { testIgnore: ['**/old/**', ownIgnore] }).testIgnore)
			.toEqual([expect.any(RegExp), '**/old/**', ownIgnore]);
	});

	test('should keep a RegExp passed as config', () => {
		const config = configuration({}, { testMatch: /\.e2e\.ts$/, grep: /@smoke/, grepInvert: /@slow/ });

		expect(config.testMatch).toEqual(/\.e2e\.ts$/);
		expect(config.grep).toEqual(/@smoke/);
		expect(config.grepInvert).toEqual(/@slow/);
	});

	test('should leave the shared base config as it is', () => {
		configuration({ hosts, inputDevices: ['Desktop Chrome'] });

		expect(baseConfig.projects).toEqual([]);
		expect(baseConfig.use?.hosts).toBeUndefined();
	});
});
