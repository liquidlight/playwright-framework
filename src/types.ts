import type { PlaywrightTestConfig, Page, Request, Route } from '@playwright/test';

// A default "Object" for deep merge
export type PlainObject = Record<string, any>;

// A single Site in a host
export type HostSite = {
	[key: string]: string;
}

// How should the hosts be formatted
export type Hosts = HostSite[];

// What a setContentAndScriptTag `serve` handler replies with: route.fulfill()'s options, HTML by default
export type FixtureResponse = NonNullable<Parameters<Route['fulfill']>[0]>;

// Answers a request to the setContentAndScriptTag stand-in origin that isn't for a project file.
// Returning nothing sends a 404
export type FixtureHandler = (request: Request) => FixtureResponse | void | Promise<FixtureResponse | void>;

export interface SetContentAndScriptTagOptions {
	serve?: FixtureHandler;
}

export interface FrameworkPage extends Page {
	setContentAndScriptTag: (content?: string, path?: string, options?: SetContentAndScriptTagOptions) => Promise<void>;
}

// Define additional parameters
export type FrameworkTest = {
	hosts: Hosts;
	page: FrameworkPage
}

// The first object of the configuration function
export interface ConfigurationOptions {
	// Set hosts
	hosts?: Hosts;
	// Specific devices if different to default
	inputDevices?: string[];
}

// Extend the existing PlaywrightTestConfig
export interface FrameworkTestConfig extends PlaywrightTestConfig {
	use?: PlaywrightTestConfig['use'] & {
		hosts?: Hosts;
	};
}

// The additional configuration for a project
export interface ProjectConfig {
	firstDevice: boolean;
	firstMobile: boolean;
	firstDesktop: boolean;
}
