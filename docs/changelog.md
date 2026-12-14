---
title: Changelog
nav_order: 99
---

# Changelog

## 2.5.0

**14th December 2026**

#### Feature

- Skip tests inside the folders AI coding agents keep in a project (`.claude`, `.gemini`, `.kilo`, `.conductor` and `.worktrees`), which can hold full copies of it as git worktrees. Tests run from inside one of those worktrees are still found. A `testIgnore` passed to `configuration()` is added to this rather than replacing it, and `agentFolders` and `ignoreAgentFolders` are exported to change the list

#### Fix

- A regular expression passed as config to `configuration()`, such as `testMatch`, `grep` or `testIgnore`, is kept rather than being emptied into `{}`. Other objects that aren't plain, such as a `URL`, are also passed through as they are

## 2.4.0

**11th December 2026**

#### Feature

- `page.setContentAndScriptTag` can load an ES module that imports other files, such as a Vite entry that shares a chunk (e.g. jQuery) with another entry. It serves the HTML and the project files from a stand-in origin and adds the script as `type="module"`. Classic scripts are still inlined as before
- `page.setContentAndScriptTag` takes a `serve` option, which answers requests for other pages on the stand-in origin (e.g. a modal or form that fetches `/contact`) instead of returning a 404. The `FixtureHandler` and `FixtureResponse` types are exported for it
- `assertPageIsAccessible` and `keSearchReturnsResults` are exported, so they can be imported from the package. `assertPageIsAccessible`'s `results` argument is optional, and its report is attached from memory, so tests running in parallel can't swap reports. The `AxeResults` type is exported for it

#### Fix

- Find test files inside a folder whose name has a dot in it, such as `.claude/worktrees/`. The dynamic `testMatch` patterns are checked against the whole path, and only allowed dots in the file name
- `page.setContentAndScriptTag` can be called without a script, to set the page's HTML on its own. It used to throw, as Playwright needs a script to add
- Video recording (the `video` option) works in framework tests. The `context` fixture now builds on Playwright's own instead of creating a bare one
- Requests are only intercepted when `hosts` are set, as routing turns off the HTTP cache
- A request redirected to another environment's host keeps its method and body. The redirect is a `307` rather than a `302`, which browsers follow with a `GET`, losing a form's `POST`
- `typo3site` returns the production host for a site with no `baseVariants`, rather than throwing
- `configuration()` no longer writes to the shared `baseConfig`, so hosts from one call don't carry over into the next
- The Device and Environment columns of the local HTML report are filled in
- The local HTML report opens when its path has a space in it
- `page.setContentAndScriptTag`: a `serve` handler that returns nothing sends a 404, and a script whose folder or file name has a `#`, `?` or `%` in it loads
- Fix the accessibility example in the docs, which used an undeclared `results`

## 2.3.0

**23rd November 2026**

#### Feature

- Add a CI reporter that prints one line per test and one error per failed test, summarising retries that failed the same way, replacing the `dot` reporter in CI
- Show the URLs a failed test visited or requested (`page.goto` and the `request` fixture), including where the page ended up after a redirect
- List screenshots, traces and visual comparison images (expected, actual and diff) under each failure
- Link screenshots and traces to the job artifacts, and visual comparison baselines to the repository, and fold the output of retries that failed differently into collapsible sections when running in GitLab CI

#### Dependencies

- Bump `glob` to v14
- Bump `addressable` in /docs

## 2.2.1

**28th September 2026**

#### Fix

- Resolve `screenshot.css` from the compiled `dist` folder when source maps rewrite stack traces (e.g. under Playwright)

## 2.2.0

**17th September 2026**

#### Feature

- Add `viteAsset` function to resolve Vite manifest entries

#### Dependencies

- Bump `json` in /docs
- Bump `concurrent-ruby`

## 2.1.2

**16th July 2026**

#### Fix

- Resolve path resolution for CSS file when using Common JS

## 2.1.1

**9th July 2025**

#### Feature

- Add custom CSS when taking screenshots

#### Fix

- Add annotation to `playwrightTest`, not our new `test` for report
- Correct `FrameworkPage.setContentAndScriptTag` type signature to match its implementation (`(content?: string, path?: string) => Promise<void>`, not `() => void`)

#### Dependencies

- Update several dependencies (non-breaking)

## 2.1.0

**8th May 2025**

#### Feature

- Expose more `utils` methods for project use
- Add `setContentAndScriptTag` method for quick content & JS setting
- Update CI reporter output

## 2.0.0

**21st February 2025**

#### Feature

- Complete re-write of functionality (see [upgrading docs](./upgrading.md) for details)
- Added dynamic host switching - swaps the base domain depending on environment
- Refined dynamic test - added `.mobile` and `.desktop` prefixes to target
- Moved away from projects per folder and only have device projects
- Refined `typo3` function
- Removed `testbed`

## 1.1.0

**3rd October 2024**

#### Refactor

- Move `testbed` to be an export of the main file

#### Fix

- Include the `dist` files in the NPM package

## 1.0.1

**3rd October 2024**

#### Dependencies

- Release version 1.0.1. 1.0.0 was accidentally released in December 2023 and NPM won't let you republish

## 1.0.0

**3rd October 2024**

#### Feat

- Initial release
