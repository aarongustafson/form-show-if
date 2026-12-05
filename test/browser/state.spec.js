import { test, expect } from '@playwright/test';

test('state fixtures work without loading the demo', async ({ page }) => {
	await page.route('**/demo/**', (route) => route.abort('blockedbyclient'));
	await fixture(page);
	await page.locator('[name=controller]').fill('yes');
	await expect(page.locator('[name=details]')).toBeEnabled();
});

test('refresh releases old native hiding when a new inner wrapper is introduced', async ({
	page,
}) => {
	await fixture(page);
	expect(
		await page.evaluate(() => {
			const host = document.querySelector('form-show-if');
			const wrapper = host.querySelector('.authored');
			const field = host.querySelector('input');
			wrapper.replaceWith(...wrapper.childNodes);
			host.refresh();
			const hiddenOnHost = host.hidden;
			wrapper.append(...host.childNodes);
			host.append(wrapper);
			host.closest('form').querySelector('[name=controller]').value =
				'yes';
			const shown = host.refresh();
			return {
				hiddenOnHost,
				shown,
				hostHidden: host.hidden,
				wrapperHidden: wrapper.hidden,
				disabled: field.disabled,
			};
		}),
	).toEqual({
		hiddenOnHost: true,
		shown: true,
		hostHidden: false,
		wrapperHidden: false,
		disabled: false,
	});
	await expect(page.locator('[name=details]')).toBeVisible();
});

for (const initiallyShown of [false, true]) {
	for (const afterReattach of [false, true]) {
		test(`reconnect cleans replaced ${initiallyShown ? 'enabled' : 'disabled'} classes (${afterReattach ? 'after reattach' : 'detached'})`, async ({
			page,
		}) => {
			await fixture(
				page,
				'enabled-class="old-enabled" disabled-class="old-disabled"',
			);
			if (initiallyShown)
				await page.locator('[name=controller]').fill('yes');
			const host = page.locator('form-show-if');
			await expect(host.locator('.authored')).toHaveClass(
				`authored old-${initiallyShown ? 'enabled' : 'disabled'}`,
			);
			await host.evaluate((host, afterReattach) => {
				const form = host.closest('form');
				host.remove();
				if (afterReattach) form.append(host);
				host.enabledClass = 'new-enabled';
				host.disabledClass = 'new-disabled';
				if (!afterReattach) form.append(host);
			}, afterReattach);
			await expect(host.locator('.authored')).toHaveClass(
				`authored new-${initiallyShown ? 'enabled' : 'disabled'}`,
			);
			await expect(host.locator('input')).toHaveValue('retained');
		});
	}
}

async function fixture(page, attributes = '', wrapperAttributes = '') {
	await page.route('**/state-fixture.html', (route) =>
		route.fulfill({
			contentType: 'text/html',
			body: `<!doctype html><form>
		<label>Controller <input name="controller"></label>
		<form-show-if conditions="controller=yes" ${attributes}>
			<div class="authored" ${wrapperAttributes}><label>Details <input name="details" value="retained"></label></div>
		</form-show-if>
	</form>`,
		}),
	);
	await page.goto('/test/browser/state-fixture.html');
	await page.evaluate(async () => {
		const { defineFormShowIf } = await import(
			new URL('/define.js', location.href).href
		);
		defineFormShowIf();
	});
	await expect(page.locator('[name=details]')).toBeDisabled();
}

test('initial class-controlled visibility preserves authored hidden', async ({
	page,
}) => {
	await fixture(page, 'disabled-class="unavailable"', 'hidden');
	const wrapper = page.locator('.authored');
	await expect(wrapper).toBeHidden();
	await page.locator('[name=controller]').fill('yes');
	await expect(page.locator('[name=details]')).toBeEnabled();
	await expect(wrapper).toBeHidden();
});

test('live classes replace stale tokens and native hiding without losing field state', async ({
	page,
}) => {
	await fixture(page);
	const host = page.locator('form-show-if');
	const wrapper = host.locator('.authored');
	const field = host.locator('input');
	await expect(wrapper).toBeHidden();
	await host.evaluate((host) => {
		window.originalField = host.querySelector('input');
		host.disabledClass = 'unavailable';
	});

	await expect(wrapper).toBeVisible();
	await expect(wrapper).toHaveClass('authored unavailable');
	await expect(field).toBeDisabled();
	expect(
		await page
			.locator('form')
			.evaluate((form) => new FormData(form).has('details')),
	).toBe(false);
	await host.evaluate((host) => {
		host.disabledClass = 'inactive';
		host.enabledClass = 'active';
	});
	await expect(wrapper).toHaveClass('authored inactive');
	await page.locator('[name=controller]').fill('yes');
	await expect(field).toBeEnabled();
	await expect(wrapper).toHaveClass('authored active');
	await field.focus();
	await host.evaluate((host) => {
		host.enabledClass = 'available';
		host.disabledClass = null;
	});
	await expect(wrapper).toHaveClass('authored available');
	await expect(field).toBeFocused();
	await expect(field).toHaveValue('retained');
	expect(
		await field.evaluate((field) => field === window.originalField),
	).toBe(true);
	await page.locator('[name=controller]').fill('');
	await expect(wrapper).toBeHidden();
	await expect(field).toBeDisabled();
	await host.evaluate((host) => {
		host.disabledClass = 'unavailable';
	});
	await expect(wrapper).toBeVisible();
	await host.evaluate((host) => {
		host.disabledClass = null;
	});
	await expect(wrapper).toBeHidden();
});

test('disconnect cancels deferred reset and reconnect uses the current form', async ({
	page,
}) => {
	await fixture(page);
	await page.locator('[name=controller]').fill('yes');
	await expect(page.locator('[name=details]')).toBeEnabled();
	expect(
		await page.evaluate(async () => {
			const host = document.querySelector('form-show-if');
			const field = host.querySelector('input');
			const oldForm = host.closest('form');
			let checks = 0;
			const check = host.__checkIfShouldShow;
			host.__checkIfShouldShow = function () {
				checks++;
				return check.call(this);
			};
			oldForm.reset();
			host.remove();
			await new Promise(requestAnimationFrame);
			const disconnectedChecks = checks;
			const form = document.createElement('form');
			form.innerHTML = '<input name="controller">';
			document.body.append(form);
			form.append(host);
			await new Promise(requestAnimationFrame);
			oldForm.querySelector('input').value = 'yes';
			oldForm.dispatchEvent(new Event('input', { bubbles: true }));
			return {
				disconnectedChecks,
				disabled: field.disabled,
				sameField: field === host.querySelector('input'),
				value: field.value,
			};
		}),
	).toEqual({
		disconnectedChecks: 0,
		disabled: true,
		sameField: true,
		value: 'retained',
	});
});

for (const early of [false, true]) {
	for (const listenerFirst of [false, true]) {
		test(`refresh during ${early ? 'early' : 'settled'} native reset preserves deferred evaluation (${listenerFirst ? 'listener first' : 'component first'})`, async ({
			page,
		}) => {
			await fixture(page);
			expect(
				await page.evaluate(
					async ({ early, listenerFirst }) => {
						const form = document.createElement('form');
						form.innerHTML = `<input name="controller"><form-show-if conditions="controller=yes"><label>Details <input name="details" value="default"></label></form-show-if>`;
						const host = form.querySelector('form-show-if');
						const controller =
							form.querySelector('[name=controller]');
						const events = [];
						const refresh = () => host.refresh();
						if (listenerFirst)
							form.addEventListener('reset', refresh);
						document.body.append(form);
						if (!listenerFirst)
							form.addEventListener('reset', refresh);
						if (!early) await new Promise(requestAnimationFrame);
						host.addEventListener('form-show-if:change', (event) =>
							events.push(event.detail),
						);
						controller.value = 'yes';
						if (!early)
							controller.dispatchEvent(
								new Event('input', { bubbles: true }),
							);
						form.reset();
						await new Promise(requestAnimationFrame);
						const field = host.querySelector('input');
						return {
							shown: host.isShown,
							disabled: field.disabled,
							hidden: host.hidden,
							value: field.value,
							submitted: new FormData(form).has('details'),
							events,
						};
					},
					{ early, listenerFirst },
				),
			).toEqual({
				shown: false,
				disabled: true,
				hidden: true,
				value: 'default',
				submitted: false,
				events: early
					? [{ isShown: false, previousIsShown: true }]
					: [
							{ isShown: true, previousIsShown: false },
							{ isShown: false, previousIsShown: true },
						],
			});
		});
	}
}

test('logical state and committed events remain distinct from authored CSS visibility', async ({
	page,
}) => {
	await fixture(page, 'disabled-class="unavailable"');
	const host = page.locator('form-show-if');
	await expect(host.locator('.authored')).toBeVisible();
	expect(await host.evaluate((host) => host.isShown)).toBe(false);
	await host.evaluate((host) => {
		window.changes = [];
		host.addEventListener('form-show-if:change', (event) => {
			window.changes.push({
				detail: event.detail,
				disabled: host.querySelector('input').disabled,
				classes: host.querySelector('.authored').className,
				submitted: new FormData(host.closest('form')).has('details'),
			});
		});
		host.closest('form').querySelector('[name=controller]').value = 'yes';
		host.refresh();
		host.refresh();
	});
	expect(await page.evaluate(() => window.changes)).toEqual([
		{
			detail: { isShown: true, previousIsShown: false },
			disabled: false,
			classes: 'authored',
			submitted: true,
		},
	]);
});
