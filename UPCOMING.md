>> Feature

- `page.setContentAndScriptTag` can load an ES module that imports other files, such as a Vite entry that shares a chunk (e.g. jQuery) with another entry. It serves the HTML and the project files from a stand-in origin and adds the script as `type="module"`. Classic scripts are still inlined as before
- `page.setContentAndScriptTag` takes a `serve` option, which answers requests for other pages on the stand-in origin (e.g. a modal or form that fetches `/contact`) instead of returning a 404. The `FixtureHandler` and `FixtureResponse` types are exported for it
- `assertPageIsAccessible` and `keSearchReturnsResults` are exported, so they can be imported from the package. `assertPageIsAccessible`'s `results` argument is optional, and its report is attached from memory, so tests running in parallel can't swap reports. The `AxeResults` type is exported for it

>> Fix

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
