import { defineFormShowIf } from '@aarongustafson/form-show-if/define.js';

const registered: boolean = defineFormShowIf();
const host = document.createElement('form-show-if');
const shown: boolean = host.isShown;
const result: boolean = host.refresh();
host.addEventListener('form-show-if:change', (event) => {
	const previous: boolean = event.detail.previousIsShown;
	void previous;
});
void [registered, shown, result];
