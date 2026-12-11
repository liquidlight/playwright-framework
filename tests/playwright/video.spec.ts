import { test, expect } from '../../src/index';

// Forces a new worker, so it can't share a file with other tests
test.use({ video: 'on' });

test('the context records video', async ({ page }) => {
	expect(page.video()).not.toBeNull();
});
