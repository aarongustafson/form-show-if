import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';

it('publishes the complete walkthrough with native form ownership and condition controllers', () => {
	const catalog = JSON.parse(readFileSync('examples/catalog.json', 'utf8'));
	expect(catalog.examples.map(({ id }) => id)).toEqual([
		'show-field-if-another-field-has-any-value',
		'multiple-conditions-or',
		'exact-value-match',
		'radio-other-pattern',
		'checkbox-other-pattern',
		'class-style-guide',
		'enabled-class',
		'disabled-class',
		'both-classes',
		'sibling-label-input',
		'label-with-nested-elements',
		'label-wrapping-input',
		'multiple-fields-one-controller',
		'contact-form-with-conditional-fields',
		'manual-registration',
		'automatic-registration',
	]);
	expect(
		catalog.examples.filter(({ storybook }) => storybook !== false),
	).toHaveLength(14);
	for (const example of catalog.examples) {
		const fragment = document.createElement('template');
		fragment.innerHTML = example.html;
		for (const host of fragment.content.querySelectorAll('form-show-if')) {
			const form = host.closest('form');
			expect(form, example.id).not.toBeNull();
			for (const condition of host
				.getAttribute('conditions')
				.split('||')) {
				const name = condition.split('=')[0];
				expect(
					Array.from(form.elements).some(
						(control) => control.name === name,
					),
					`${example.id}: ${name}`,
				).toBe(true);
			}
			for (const field of host.querySelectorAll('[aria-describedby]')) {
				for (const id of field
					.getAttribute('aria-describedby')
					.split(/\s+/)) {
					expect(
						Array.from(form.querySelectorAll('[id]')).some(
							(node) => node.id === id,
						),
					).toBe(true);
					expect(
						example.sources.map(({ code }) => code).join('\n'),
					).toContain(id);
				}
			}
		}
	}
	const contact = document.createElement('template');
	contact.innerHTML = catalog.examples.find(
		({ id }) => id === 'contact-form-with-conditional-fields',
	).html;
	expect(contact.content.querySelector('[name="name"]').required).toBe(true);
	expect(contact.content.querySelector('[name="message"]').required).toBe(
		true,
	);
	expect(
		contact.content.querySelector('button[type="reset"]'),
	).not.toBeNull();
	for (const id of ['manual-registration', 'automatic-registration'])
		expect(
			catalog.examples.find((example) => example.id === id).storybook,
		).toBe(false);
	const pkg = JSON.parse(readFileSync('package.json', 'utf8'));
	expect(pkg.exports['./examples/catalog.json']).toBe(
		'./examples/catalog.json',
	);
	expect(pkg.files).toContain('examples/catalog.json');
});
