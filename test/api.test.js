import { afterEach, expect, it } from 'vitest';
import { waitFor, fireEvent } from '@testing-library/dom';
import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';

afterEach(() => {
	document.body.replaceChildren();
});

it('refresh releases component-owned ancestor hiding when the managed wrapper changes', async () => {
	const host = fixture();
	await waitFor(() => expect(host.hidden).toBe(true));
	const label = host.querySelector('label');
	const field = host.querySelector('input');
	const wrapper = document.createElement('div');
	host.append(wrapper);
	wrapper.append(label);
	expect(host.refresh()).toBe(false);
	expect(host.hidden).toBe(false);
	expect(wrapper.hidden).toBe(true);
	document.querySelector('[name=controller]').value = 'yes';
	expect(host.refresh()).toBe(true);
	expect(wrapper.hidden).toBe(false);
	expect(field.disabled).toBe(false);
	expect(host.querySelector('input')).toBe(field);
});

function fixture(value = '') {
	document.body.innerHTML = `<form><input name="controller" value="${value}">
		<form-show-if conditions="controller=yes"><label>Details <input name="details" value="retained"></label></form-show-if></form>`;
	return document.querySelector('form-show-if');
}

it('provides synchronous silent setup and explicit detached/missing-field errors', () => {
	const detached = document.createElement('form-show-if');
	expect(detached.isShown).toBe(false);
	expect(() => detached.refresh()).toThrow(
		expect.objectContaining({ name: 'InvalidStateError' }),
	);
	const host = fixture('yes');
	const events = [];
	host.addEventListener('form-show-if:change', (event) => events.push(event));
	expect(host.refresh()).toBe(true);
	expect(host.isShown).toBe(true);
	expect(host.querySelector('input').disabled).toBe(false);
	expect(events).toHaveLength(0);
	host.remove();
	expect(host.isShown).toBe(true);
	document.body.append(detached);
	expect(() => detached.refresh()).toThrow(
		expect.objectContaining({ name: 'NotFoundError' }),
	);
});

it('emits committed logical changes only, with private values excluded', async () => {
	const host = fixture();
	await waitFor(() =>
		expect(host.querySelector('input').disabled).toBe(true),
	);
	const events = [];
	document.body.addEventListener(
		'form-show-if:change',
		(event) => {
			events.push({
				detail: event.detail,
				bubbles: event.bubbles,
				composed: event.composed,
				cancelable: event.cancelable,
				disabled: host.querySelector('input').disabled,
				hidden: host.hidden,
				shown: host.isShown,
			});
		},
		{ once: true },
	);
	document.querySelector('[name=controller]').value = 'yes';
	expect(host.refresh()).toBe(true);
	host.refresh();
	expect(events).toEqual([
		{
			detail: { isShown: true, previousIsShown: false },
			bubbles: true,
			composed: true,
			cancelable: false,
			disabled: false,
			hidden: false,
			shown: true,
		},
	]);
});

it('refresh rediscovers replacement controllers and fields without replacing authored nodes', async () => {
	const host = fixture();
	await waitFor(() =>
		expect(host.querySelector('input').disabled).toBe(true),
	);
	const replacement = document.createElement('input');
	replacement.name = 'controller';
	replacement.value = 'yes';
	document.querySelector('[name=controller]').replaceWith(replacement);
	const field = host.querySelector('input');
	expect(host.refresh()).toBe(true);
	expect(host.querySelector('input')).toBe(field);
	expect(field.value).toBe('retained');
	const next = document.createElement('textarea');
	next.name = 'details';
	field.replaceWith(next);
	expect(host.refresh()).toBe(true);
	expect(next.disabled).toBe(false);
});

it('condition edits and native input emit actual changes while reconnect stays silent', async () => {
	const host = fixture();
	await waitFor(() =>
		expect(host.querySelector('input').disabled).toBe(true),
	);
	const events = [];
	host.addEventListener('form-show-if:change', (event) =>
		events.push(event.detail),
	);
	const controller = document.querySelector('[name=controller]');
	controller.value = 'yes';
	fireEvent.input(controller);
	fireEvent.change(controller);
	host.conditions = 'controller=no';
	expect(events).toEqual([
		{ isShown: true, previousIsShown: false },
		{ isShown: false, previousIsShown: true },
	]);
	host.remove();
	controller.value = 'no';
	document.querySelector('form').append(host);
	await waitFor(() =>
		expect(host.querySelector('input').disabled).toBe(false),
	);
	expect(host.isShown).toBe(true);
	expect(events).toHaveLength(2);
});

it('describes the state, command, event and registration typing in published contracts', async () => {
	const manifest = JSON.parse(
		await readFile(resolve('custom-elements.json'), 'utf8'),
	);
	const declaration = manifest.modules[0].declarations[0];
	expect(
		declaration.members.find((member) => member.name === 'isShown'),
	).toMatchObject({ readonly: true, type: { text: 'boolean' } });
	expect(
		declaration.members.find((member) => member.name === 'refresh'),
	).toMatchObject({ kind: 'method', return: { type: { text: 'boolean' } } });
	expect(declaration.events[0]).toMatchObject({
		name: 'form-show-if:change',
		type: { text: 'CustomEvent<FormShowIfChangeDetail>' },
	});
	const pkg = JSON.parse(await readFile(resolve('package.json'), 'utf8'));
	expect(pkg.exports['./define.js'].types).toBe('./define.d.ts');
	expect(pkg.files).toContain('define.d.ts');
});
