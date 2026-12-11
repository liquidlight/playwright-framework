import type { AddressInfo } from 'net';

import http from 'http';
import { test as base, expect } from '../../src/index';

// Playwright doesn't route the request a redirect leads to, so a real local
// server stands in for the host that production is swapped to
const test = base.extend<{ localUrl: string }>({
	localUrl: async ({}, use) => {
		const server = http.createServer((request, response) => {
			let body = '';

			request.on('data', chunk => body += chunk);
			request.on('end', () => {
				response.writeHead(200, { 'content-type': 'text/html' });
				response.end(`<p id="result">${request.method} ${body}</p>`);
			});
		});

		await new Promise<void>(resolve => server.listen(0, '127.0.0.1', resolve));
		await use(`http://127.0.0.1:${(server.address() as AddressInfo).port}`);
		await new Promise(resolve => server.close(resolve));
	},

	hosts: async ({ localUrl }, use) => {
		await use([{ local: localUrl, production: 'https://example.com' }]);
	},
});

test('a form posted to a swapped host keeps its method and body', async ({ page, localUrl }) => {
	process.env.PLAYWRIGHT_ENV = 'local';

	await page.setContent(`
		<form method="post" action="https://example.com/contact">
			<input name="name" value="test">
			<button>Send</button>
		</form>
	`);
	await page.getByRole('button', { name: 'Send' }).click();

	await expect(page).toHaveURL(`${localUrl}/contact`);
	await expect(page.locator('#result')).toHaveText('POST name=test');
});
