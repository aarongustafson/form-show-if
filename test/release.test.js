import { execFileSync } from 'node:child_process';
import {
	cpSync,
	mkdtempSync,
	readFileSync,
	rmSync,
	symlinkSync,
	writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { expect, it } from 'vitest';

it('retains publishing and authored version-pin staging', () => {
	const pkg = JSON.parse(readFileSync('package.json', 'utf8'));
	expect(pkg.scripts.version).toBe(
		'node scripts/update-demo-versions.js && npm run examples:build -- --stage && git add examples/esm/registration.html',
	);
	expect(pkg.scripts.postversion).toBe('git push --follow-tags');
	expect(readFileSync('.github/workflows/publish.yml', 'utf8')).toContain(
		'npm publish',
	);
});

it.each(['9.8.7', '10.0.0-rc.1+build.2'])(
	'%s updates authored and generated CDN pins and stages generated outputs',
	(version) => {
		const source = resolve('.');
		const fixture = mkdtempSync(join(tmpdir(), 'form-show-if-version-'));
		try {
			const index = JSON.parse(
				readFileSync('examples/index.json', 'utf8'),
			);
			for (const file of [
				'scripts',
				'examples',
				'demo',
				...index.publicFiles,
			])
				cpSync(join(source, file), join(fixture, file), {
					recursive: true,
				});
			const pkg = JSON.parse(readFileSync('package.json', 'utf8'));
			pkg.version = version;
			writeFileSync(join(fixture, 'package.json'), JSON.stringify(pkg));
			symlinkSync(
				join(source, 'node_modules'),
				join(fixture, 'node_modules'),
				'dir',
			);
			execFileSync('git', ['init', '-q'], { cwd: fixture });
			execFileSync('npm', ['run', 'version', '--ignore-scripts'], {
				cwd: fixture,
				stdio: 'pipe',
			});
			const pin = `form-show-if@${version}/`;
			expect(
				readFileSync(
					join(fixture, 'examples/esm/registration.html'),
					'utf8',
				).split(pin),
			).toHaveLength(2);
			expect(
				readFileSync(join(fixture, 'demo/esm.html'), 'utf8').split(pin),
			).toHaveLength(3);
			const staged = execFileSync(
				'git',
				['diff', '--cached', '--name-only'],
				{ cwd: fixture, encoding: 'utf8' },
			)
				.trim()
				.split('\n');
			for (const file of [
				'demo/index.html',
				'demo/esm.html',
				'demo/unpkg.html',
				'demo/styles.css',
				'demo/example-behaviors.js',
				'examples/catalog.json',
				'examples/esm/registration.html',
			])
				expect(staged).toContain(file);
		} finally {
			rmSync(fixture, { recursive: true, force: true });
		}
	},
);
