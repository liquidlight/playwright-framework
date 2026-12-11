import { describe, test, expect, vi } from 'vitest';
import { devices } from '../../src/index';
import { generateDynamicTestProjects, convertDeviceToPlaywrightProject } from '../../src/utils'; // Adjust path

describe('convertDeviceToPlaywrightProject', () => {
	test('should correctly convert a mobile device to a Playwright project', () => {
		const result = convertDeviceToPlaywrightProject('iPhone 12', {
			firstDevice: true,
			firstMobile: true,
			firstDesktop: false,
		});

		expect(result).toMatchObject({
			name: 'iPhone 12',
			use: devices['iPhone 12'],
			testMatch: [
				/(?:^|[\\/])[^.\\/]+\.(test|unit|spec)\.[cm]?[jt]sx?$/,
				/(?:^|[\\/])[^.\\/]+\.(mobile\.(test|unit|spec))\.[cm]?[jt]sx?$/
			]
		});
	});

	test('should correctly convert a desktop device to a Playwright project', () => {
		const result = convertDeviceToPlaywrightProject('Desktop Chrome', {
			firstDevice: false,
			firstMobile: false,
			firstDesktop: true,
		});

		expect(result).toMatchObject({
			name: 'Desktop Chrome',
			use: devices['Desktop Chrome'],
			testMatch: [
				/(?:^|[\\/])[^.\\/]+\.(test)\.[cm]?[jt]sx?$/,
				/(?:^|[\\/])[^.\\/]+\.(desktop\.(test|unit|spec))\.[cm]?[jt]sx?$/
			]
		});
	});

	test('should match test files by name wherever they are', () => {
		const [testMatch] = convertDeviceToPlaywrightProject('Desktop Chrome', {
			firstDevice: true,
			firstMobile: false,
			firstDesktop: true,
		}).testMatch as RegExp[];

		expect(testMatch.test('/home/user/.claude/worktrees/site/app/read-more.spec.ts')).toBe(true);
		expect(testMatch.test('C:\\Sites\\.config\\read-more.spec.ts')).toBe(true);
		expect(testMatch.test('read-more.spec.ts')).toBe(true);
		expect(testMatch.test('/home/user/site/read-more.unit.spec.ts')).toBe(false);
		expect(testMatch.test('/home/user/site/read-more.ts')).toBe(false);
	});

	test('should add the device and environment for the HTML report', () => {
		// npm_config_env takes priority, so clear it
		vi.stubEnv('npm_config_env', '');
		vi.stubEnv('PLAYWRIGHT_ENV', 'staging');

		try {
			expect(convertDeviceToPlaywrightProject('Desktop Chrome').metadata).toEqual({
				device: 'Desktop Chrome',
				env: 'staging',
			});
		} finally {
			vi.unstubAllEnvs();
		}
	});

	test('should throw an error for an unknown device', () => {
		expect(() => convertDeviceToPlaywrightProject('Unknown Device')).toThrow(
			'Device configuration not found: Unknown Device'
		);
	});
});

describe('generateDynamicTestProjects', () => {
	test('should correctly generate Playwright projects for given devices', () => {
		const projects = ['iPhone 12', 'Pixel 5', 'Desktop Chrome', 'Desktop Firefox'];
		const result = generateDynamicTestProjects(projects);

		expect(result).toHaveLength(4);

		// First device should be 'iPhone 12'
		expect(result[0]).toMatchObject({
			name: 'iPhone 12',
			use: devices['iPhone 12'],
			testMatch: expect.arrayContaining([
				/(?:^|[\\/])[^.\\/]+\.(test|unit|spec)\.[cm]?[jt]sx?$/,
				/(?:^|[\\/])[^.\\/]+\.(mobile\.(test|unit|spec))\.[cm]?[jt]sx?$/
			])
		});

		// First desktop should be 'Desktop Chrome'
		expect(result.find(p => p.name === 'Desktop Chrome')).toMatchObject({
			name: 'Desktop Chrome',
			use: devices['Desktop Chrome'],
			testMatch: expect.arrayContaining([
				/(?:^|[\\/])[^.\\/]+\.(test)\.[cm]?[jt]sx?$/,
				/(?:^|[\\/])[^.\\/]+\.(desktop\.(test|unit|spec))\.[cm]?[jt]sx?$/
			])
		});
	});

	test('should handle an empty list of projects', () => {
		const result = generateDynamicTestProjects([]);
		expect(result).toEqual([]);
	});
});
