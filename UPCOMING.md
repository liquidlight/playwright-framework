>> Feature

- `page.setContentAndScriptTag` can load an ES module that imports other files, such as a Vite entry that shares a chunk (e.g. jQuery) with another entry. It serves the HTML and the project files from a stand-in origin and adds the script as `type="module"`. Classic scripts are still inlined as before
