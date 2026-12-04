import {
	FormShowIfElement,
	type FormShowIfChangeDetail,
} from '@aarongustafson/form-show-if';

const host = new FormShowIfElement();
const shown: boolean = host.isShown;
const refreshed: boolean = host.refresh();
host.conditions = undefined;
host.disabledClass = null;
host.enabledClass = undefined;
// @ts-expect-error Derived state is read-only.
host.isShown = true;
host.addEventListener('form-show-if:change', function (event) {
	const component: FormShowIfElement = this;
	const detail: FormShowIfChangeDetail = event.detail;
	const previous: boolean = detail.previousIsShown;
	// @ts-expect-error Entered values are private.
	event.detail.value;
	void [component, previous];
});
host.addEventListener('click', (event) => {
	const x: number = event.clientX;
	void x;
});
const listener = (event: CustomEvent<FormShowIfChangeDetail>) => {
	const state: boolean = event.detail.isShown;
	void state;
};
host.addEventListener('form-show-if:change', listener);
host.removeEventListener('form-show-if:change', listener);
host.addEventListener('other', null);
void [shown, refreshed];
