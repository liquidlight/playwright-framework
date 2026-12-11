>> Feature

- Skip tests inside the folders AI coding agents keep in a project (`.claude`, `.gemini`, `.kilo`, `.conductor` and `.worktrees`), which can hold full copies of it as git worktrees. Tests run from inside one of those worktrees are still found. A `testIgnore` passed to `configuration()` is added to this rather than replacing it, and `agentFolders` and `ignoreAgentFolders` are exported to change the list

>> Fix

- A regular expression passed as config to `configuration()`, such as `testMatch`, `grep` or `testIgnore`, is kept rather than being emptied into `{}`. Other objects that aren't plain, such as a `URL`, are also passed through as they are
