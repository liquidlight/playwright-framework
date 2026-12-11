---
title: "`setContentAndScriptTag` function"
nav_order: 7
parent: Customisation
---

# `setContentAndScriptTag` function

`page.setContentAndScriptTag(content, path)` sets the page's HTML and loads a JavaScript file into it, so a module can be tested against a small piece of markup.

```ts
await page.setContentAndScriptTag(
	`
		<a class="contentModal" href="/contact">Contact us</a>
	`,
	viteAsset('app/sites/site_package/Resources/Private/JavaScript/core.js'),
);
```

A classic script is inlined into the page. An ES module (e.g. a [Vite build](./viteAsset)) is loaded from a stand-in origin that serves your HTML at `/` and the project's files by their path, so its imports resolve.

## Serving other pages

When the code under test fetches or links to other pages of the site, pass a `serve` handler as the third argument. It is called with the Playwright `Request` for anything on the stand-in origin that isn't a project file, and returns the [`route.fulfill()` options](https://playwright.dev/docs/api/class-route#route-fulfill) to reply with. The content type defaults to `text/html`, unless the reply sets one with `contentType`, a `content-type` header, `json` (`application/json`) or `path` (from the file extension).

```ts
import { test, expect, viteAsset } from '@liquidlight/playwright-framework';
import type { FixtureHandler } from '@liquidlight/playwright-framework';

const serve: FixtureHandler = request => request.method() === 'POST' ?
	{ body: '<p class="result">Message sent</p>' } :
	{ body: '<form action="/contact" method="post">...</form>' };

await page.setContentAndScriptTag(html, viteAsset('...'), { serve });
```

- Without `serve`, or when `serve` returns nothing, those requests get an empty 404.
- Only a `GET` of `/` with no query gets your HTML. A request to `/` with a query (e.g. a TYPO3 `?type=` request) or a form posted back to the page goes to `serve`.
- A path that matches a file in the project (e.g. `/package.json`) is served from disk, not passed to `serve`.
- Passing `serve` loads a classic script from the stand-in origin too, so it can fetch the other pages.
- An ES module, or a script loaded with `serve`, must be inside the current working directory, or `setContentAndScriptTag` throws an error, as only project files are served.
