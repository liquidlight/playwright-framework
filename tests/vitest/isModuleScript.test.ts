import { describe, test, expect } from 'vitest';
import { isModuleScript } from '../../src/utils';

describe('isModuleScript', () => {
	test.each([
		['a static import', "import $ from 'jquery';"],
		['a minified Vite import', 'import{$ as e}from"./jquery.module-DLrHveu6.js";e(".x")'],
		['a side-effect import', "import './modules/filters';"],
		['a namespace import', "import * as utils from './utils';"],
		['an import after other code', 'const a = 1;import b from "./b.js";'],
		['a named export', 'export { a };'],
		['an export declaration', 'export const a = 1;'],
		['a default export', 'export default class {}'],
		['a Vite dynamic import using import.meta', 'f(()=>import("./index-B1WJESL8.js"),[],import.meta.url)'],
	])('should detect %s', (_, source) => {
		expect(isModuleScript(source)).toBe(true);
	});

	test.each([
		['an IIFE', '(function() { document.body.className = "js"; })();'],
		['a dynamic import', 'import("./chunk.js").then((m) => m.run());'],
		['a UMD wrapper', '"object"==typeof exports&&"undefined"!=typeof module?module.exports=f():define(f);'],
		['a CommonJS export', ';exports.foo = 1;module.exports = {};'],
		['an identifier starting with import', 'var importer = 1;'],
		['a block comment with a line starting with import', '/*\n import the settings first\n*/\nvar a = 1;'],
		['a block comment with a line starting with export', '/*\n export default options\n*/\nvar a = 1;'],
	])('should not detect %s', (_, source) => {
		expect(isModuleScript(source)).toBe(false);
	});
});
