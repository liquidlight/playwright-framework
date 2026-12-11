import type {
	ConfigurationOptions,
	FrameworkTestConfig,
	Hosts
} from './types.js';

import { baseConfig } from './baseConfig.js';
import {
	defaultDevices,
	deepMerge,
	generateDynamicTestProjects,
	ignoreAgentFolders
} from './utils.js';

export default function(
	options: ConfigurationOptions = {
		// Set hosts if you want
		hosts: [] as Hosts,
		// Specific devices if different to default
		inputDevices: [],
	},

	configOverride: FrameworkTestConfig = {}
): any {
	// Any devices in environment variable?
	const envDevices = process.env.PLAYWRIGHT_DEVICES ?
		process.env.PLAYWRIGHT_DEVICES.split(',').map(d => d.trim()) :
		null;

	const devices = envDevices ??
		(
			options.inputDevices?.length ?
			options.inputDevices :
			defaultDevices
		)
	;

	// Built separately rather than written onto the shared baseConfig, so one call's
	// hosts don't carry over into the next
	const generated: FrameworkTestConfig = {
		projects: generateDynamicTestProjects(devices),
	};

	if (options.hosts && options.hosts.length > 0) {
		generated.use = {
			hosts: options.hosts,
		};
	}

	// Taken out before merging, so it can be added to the agent folders rather than replace them
	const { testIgnore, ...override } = configOverride;

	const config = deepMerge<FrameworkTestConfig>({}, baseConfig, generated, override);

	// Added to, rather than replaced by, a project's own testIgnore
	config.testIgnore = [ignoreAgentFolders(), ...[testIgnore ?? []].flat()];

	return config;
}
