import { describe, test, expect, vi, beforeEach } from 'vitest';
import fs from 'fs';
import typo3site from '../../src/typo3site';

// Mock `fs.readFileSync`
vi.mock('node:fs');

beforeEach(() => {
	vi.resetAllMocks();
});

describe('typo3site', () => {
	test('should add a host for each base variant', () => {
		(fs.readFileSync as vi.Mock).mockReturnValue([
			'base: https://www.example.com/',
			'baseVariants:',
			'  - base: https://example.ddev.site/',
			'    condition: \'applicationContext == "Development/Local"\'',
			'  - base: https://staging.example.com/',
			'    condition: \'applicationContext == "Production/Staging"\'',
		].join('\n'));

		expect(typo3site('site')).toEqual({
			production: 'https://www.example.com/',
			local: 'https://example.ddev.site/',
			staging: 'https://staging.example.com/',
		});
		expect(fs.readFileSync).toHaveBeenCalledWith('./config/sites/site/config.yaml', 'utf8');
	});

	test('should return only production for a site without base variants', () => {
		(fs.readFileSync as vi.Mock).mockReturnValue('base: https://www.example.com/');

		expect(typo3site('site')).toEqual({
			production: 'https://www.example.com/',
		});
	});
});
