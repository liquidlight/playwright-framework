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

	test('should leave the shared base config as it is', () => {
		configuration({ hosts, inputDevices: ['Desktop Chrome'] });

		expect(baseConfig.projects).toEqual([]);
		expect(baseConfig.use?.hosts).toBeUndefined();
	});
});
