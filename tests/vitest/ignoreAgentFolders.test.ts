import { describe, test, expect } from 'vitest';
import { agentFolders, ignoreAgentFolders } from '../../src/utils';

describe('ignoreAgentFolders', () => {
	test('should ignore tests in an agent worktree inside the project', () => {
		const ignore = ignoreAgentFolders('/home/user/site');

		expect(ignore.test('/home/user/site/.claude/worktrees/fix/app/read-more.spec.ts')).toBe(true);
		expect(ignore.test('/home/user/site/.gemini/worktrees/fix/app/read-more.spec.ts')).toBe(true);
		expect(ignore.test('/home/user/site/.kilo/worktrees/fix/app/read-more.spec.ts')).toBe(true);
		expect(ignore.test('/home/user/site/.conductor/paris/app/read-more.spec.ts')).toBe(true);
		expect(ignore.test('/home/user/site/.worktrees/fix/app/read-more.spec.ts')).toBe(true);
	});

	test('should ignore an agent folder below the project root', () => {
		expect(ignoreAgentFolders('/home/user/site').test('/home/user/site/app/.claude/skills/example.spec.ts')).toBe(true);
	});

	test('should keep the tests of a project run from inside a worktree', () => {
		const root = '/home/user/site/.claude/worktrees/fix';
		const ignore = ignoreAgentFolders(root);

		expect(ignore.test(`${root}/app/read-more.spec.ts`)).toBe(false);
		expect(ignore.test(`${root}/.claude/worktrees/nested/app/read-more.spec.ts`)).toBe(true);
	});

	test('should keep the project\'s own tests', () => {
		const ignore = ignoreAgentFolders('/home/user/site');

		expect(ignore.test('/home/user/site/app/read-more.spec.ts')).toBe(false);
		expect(ignore.test('/home/user/site/app/.claude-notes/read-more.spec.ts')).toBe(false);
		expect(ignore.test('/home/user/site/app/my.claude/read-more.spec.ts')).toBe(false);
		expect(ignore.test('/home/user/other-site/.claude/worktrees/fix/read-more.spec.ts')).toBe(false);
	});

	test('should not ignore a sibling folder that starts with the project name', () => {
		expect(ignoreAgentFolders('/home/user/site').test('/home/user/site-old/.claude/worktrees/fix/read-more.spec.ts')).toBe(false);
	});

	test('should treat the characters in the root path literally', () => {
		const ignore = ignoreAgentFolders('/home/user/my site (v2)+');

		expect(ignore.test('/home/user/my site (v2)+/.claude/worktrees/fix/read-more.spec.ts')).toBe(true);
		expect(ignore.test('/home/user/my site v2/.claude/worktrees/fix/read-more.spec.ts')).toBe(false);
	});

	test('should match Windows paths', () => {
		const ignore = ignoreAgentFolders('C:\\Sites\\site\\');

		expect(ignore.test('C:\\Sites\\site\\.claude\\worktrees\\fix\\read-more.spec.ts')).toBe(true);
		expect(ignore.test('c:/Sites/site/.claude/worktrees/fix/read-more.spec.ts')).toBe(true);
		expect(ignore.test('C:\\Sites\\site\\app\\read-more.spec.ts')).toBe(false);
	});

	test('should take its own list of folders', () => {
		const ignore = ignoreAgentFolders('/home/user/site', [...agentFolders, '.my-agent']);

		expect(ignore.test('/home/user/site/.my-agent/read-more.spec.ts')).toBe(true);
		expect(ignore.test('/home/user/site/.claude/read-more.spec.ts')).toBe(true);
	});
});
