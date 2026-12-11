---
title: "`viteAsset` function"
nav_order: 5
parent: Customisation
---

# `viteAsset` function

The framework comes with a `viteAsset` function to resolve a Vite manifest entry to its built, hashed asset path, saving you from manually reading and parsing `manifest.json` in every test.

## Example

```ts
import { viteAsset } from '@liquidlight/playwright-framework';

await page.setContentAndScriptTag(
	`
		...
	`,
	viteAsset('app/sites/site_package/Resources/Private/JavaScript/core.js')
);
```

Vite builds ES modules, and an entry often imports a shared chunk (e.g. jQuery, when two entries use it). `setContentAndScriptTag` spots a script with `import`/`export` statements and, instead of inlining it, serves your HTML and the project files from a stand-in origin and loads the script as `type="module"`, so those imports resolve. Classic (non-module) scripts are inlined as before.

Only files inside the current working directory can be served this way, so an ES module outside it (e.g. a `basePath` that starts with `../`) throws an error. Run your tests from a directory that contains the built assets.

## More details

By default, `viteAsset` reads the manifest from `html/_assets/vite/.vite/manifest.json` (relative to `process.cwd()`) and returns the built asset path prefixed with `html/_assets/vite/`.

If your project builds Vite assets to a different location, pass a second argument to override the base path:

```ts
viteAsset('app/sites/site_package/Resources/Private/JavaScript/core.js', 'dist/vite');
```

This looks for the manifest at `dist/vite/.vite/manifest.json` and returns paths prefixed with `dist/vite/`.

An error is thrown if the requested entry isn't found in the manifest.
