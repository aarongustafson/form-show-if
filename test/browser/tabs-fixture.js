import { readFile } from 'node:fs/promises';
import { expect } from '@playwright/test';

export async function configureDemoTabs(page) {
	await page.addInitScript(() => {
		localStorage.setItem('web-component-demo-tabs', 'off');
	});
	for (const file of ['define.js', 'tabbed-interface.js']) {
		await page.route(
			`https://cdn.jsdelivr.net/npm/@aarongustafson/tabbed-interface@3.2.0/${file}`,
			async (route) =>
				route.fulfill({
					contentType: 'text/javascript',
					body: await readFile(
						new URL(
							`../../node_modules/@aarongustafson/tabbed-interface/${file}`,
							import.meta.url,
						),
						'utf8',
					),
				}),
		);
	}
}

export async function expectLinearDemo(page) {
	await expect(page.locator('#demo-tabs-controls')).toBeVisible();
	await expect(
		page.locator('tabbed-interface[data-demo-tabs]').first(),
	).toHaveAttribute('presentation', 'linear');
}
