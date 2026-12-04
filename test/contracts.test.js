import { readFile } from 'node:fs/promises';
import { expect, it } from 'vitest';
import { parsers } from 'prettier/plugins/markdown';
import { FormShowIfElement } from '../form-show-if.js';

const read = (path) => readFile(new URL(path, import.meta.url), 'utf8');

it('authors permanent Code-first hosts, unique anchors and complete condition dependencies', async () => {
	for (const name of ['index.html', 'esm.html', 'unpkg.html']) {
		const template = document.createElement('template');
		template.innerHTML = await read(`../demo/${name}`);
		const page = template.content;
		expect(
			page.querySelector('#demo-tabs-controls button'),
			name,
		).not.toBeNull();
		const ids = [...page.querySelectorAll('[id]')].map((node) => node.id);
		expect(new Set(ids).size, name).toBe(ids.length);
		for (const pair of page.querySelectorAll('.code-demo-pair')) {
			expect(pair.closest('.demo-section').id, name).not.toBe('');
			const host = pair.querySelector(
				':scope > tabbed-interface[data-demo-tabs]',
			);
			expect(host?.getAttribute('presentation'), name).toBe('linear');
			for (const kind of ['code', 'live']) {
				expect(
					host.querySelector(
						`:scope > [data-demo-tab="${kind}"][hidden]`,
					),
					name,
				).not.toBeNull();
			}
			const shown = document.createElement('template');
			shown.innerHTML = pair.querySelector('code').textContent;
			const liveNames = new Set(
				[...pair.querySelectorAll('.demo [name]')].map((field) =>
					field.getAttribute('name'),
				),
			);
			for (const field of shown.content.querySelectorAll('[name]')) {
				expect(
					liveNames.has(field.getAttribute('name')),
					`${name}: displayed ${field.getAttribute('name')} exists in the live example`,
				).toBe(true);
			}
			const liveHosts = [...pair.querySelectorAll('.demo form-show-if')];
			const shownHosts = [
				...shown.content.querySelectorAll('form-show-if'),
			];
			shownHosts.forEach((element, index) => {
				expect(element.getAttribute('conditions'), name).toBe(
					liveHosts[index].getAttribute('conditions'),
				);
				for (const condition of element
					.getAttribute('conditions')
					.split('||')) {
					const controller = condition.split('=')[0];
					expect(
						[...shown.content.querySelectorAll('[name]')].some(
							(field) =>
								field.getAttribute('name') === controller,
						),
						`${name}: ${controller}`,
					).toBe(true);
				}
			});
		}
	}
});

it('trims block-edge margins inside demo sections', async () => {
	const styles = await read('../demo/demo-shell.css');
	expect(styles).toMatch(
		/\.demo-section(?:,\s*\.api-reference)?\s*\{[^}]*\bmargin-trim:\s*block;/,
	);
});

it('keeps the complete OR example and explanation in a four-column API table', async () => {
	const ast = await parsers.markdown.parse(await read('../README.md'), {});
	const table = ast.children.find((node) => node.type === 'table');
	expect(table).toBeDefined();
	expect(table.children).toHaveLength(4);
	for (const row of table.children) expect(row.children).toHaveLength(4);
	const behavior = table.children[1].children[3];
	expect(behavior.children).toContainEqual(
		expect.objectContaining({
			type: 'inlineCode',
			value: 'email=*||choose=3',
		}),
	);
	expect(
		behavior.children.some(
			(node) =>
				node.type === 'text' &&
				node.value.includes('managed fields are disabled'),
		),
	).toBe(true);
});

it('describes the real reflected attributes and properties', async () => {
	const manifest = JSON.parse(await read('../custom-elements.json'));
	const declaration = manifest.modules.find(
		(module) => module.path === 'form-show-if.js',
	).declarations[0];
	expect(declaration.attributes.map((attribute) => attribute.name)).toEqual(
		FormShowIfElement.observedAttributes,
	);
	const types = await read('../form-show-if.d.ts');
	for (const [attribute, property] of [
		['conditions', 'conditions'],
		['disabled-class', 'disabledClass'],
		['enabled-class', 'enabledClass'],
	]) {
		expect(
			declaration.attributes.find((entry) => entry.name === attribute)
				.fieldName,
		).toBe(property);
		expect(
			declaration.members.find((entry) => entry.name === property).type
				.text,
		).toBe('string | null');
		expect(types).toContain(`get ${property}(): string | null`);
		expect(types).toContain(
			`set ${property}(value: string | null | undefined)`,
		);
	}
	expect(declaration.superclass.name).toBe('HTMLElement');
});

it('distinguishes class-only imports from the auto-registering definition helper', async () => {
	const manifest = JSON.parse(await read('../custom-elements.json'));
	const classModule = manifest.modules.find(
		(module) => module.path === 'form-show-if.js',
	);
	expect(classModule.exports.map((entry) => entry.kind)).not.toContain(
		'custom-element-definition',
	);
	const helper = manifest.modules.find(
		(module) => module.path === 'define.js',
	);
	expect(helper?.exports.map((entry) => entry.name)).toContain(
		'defineFormShowIf',
	);
	expect(
		helper?.exports.find(
			(entry) => entry.kind === 'custom-element-definition',
		)?.name,
	).toBe('form-show-if');
	expect(
		manifest.modules.find((module) => module.path === 'index.js')
			?.exports[0].name,
	).toBe('FormShowIfElement');
});
