import { test, expect } from '@playwright/test';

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
	await page.goto('/demo/index.html');
	await page.setContent(`<form>
		<label>Controller <input name="controller"></label>
		<form-show-if conditions="controller=yes" ${attributes}>
			<div class="authored" ${wrapperAttributes}><label>Details <input name="details" value="retained"></label></div>
		</form-show-if>
	</form>`);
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
