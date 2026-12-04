export interface FormShowIfChangeDetail {
	readonly isShown: boolean;
	readonly previousIsShown: boolean;
}

export interface FormShowIfEventMap extends HTMLElementEventMap {
	'form-show-if:change': CustomEvent<FormShowIfChangeDetail>;
}

/** Logical conditional availability, not computed CSS visibility. */
export class FormShowIfElement extends HTMLElement {
	get conditions(): string | null;
	set conditions(value: string | null | undefined);
	get enabledClass(): string | null;
	set enabledClass(value: string | null | undefined);
	get disabledClass(): string | null;
	set disabledClass(value: string | null | undefined);

	/** Last evaluated condition match; initially false and retained while detached. */
	readonly isShown: boolean;
	/**
	 * Rediscover fields/form and recompute synchronously; not visibility or validity.
	 * @throws {DOMException} InvalidStateError if detached; NotFoundError without an eligible field.
	 */
	refresh(): boolean;

	addEventListener<K extends keyof FormShowIfEventMap>(
		type: K,
		listener: (
			this: FormShowIfElement,
			event: FormShowIfEventMap[K],
		) => unknown,
		options?: boolean | AddEventListenerOptions,
	): void;
	addEventListener(
		type: string,
		listener: EventListenerOrEventListenerObject | null,
		options?: boolean | AddEventListenerOptions,
	): void;
	removeEventListener<K extends keyof FormShowIfEventMap>(
		type: K,
		listener: (
			this: FormShowIfElement,
			event: FormShowIfEventMap[K],
		) => unknown,
		options?: boolean | EventListenerOptions,
	): void;
	removeEventListener(
		type: string,
		listener: EventListenerOrEventListenerObject | null,
		options?: boolean | EventListenerOptions,
	): void;
}

declare global {
	interface HTMLElementTagNameMap {
		'form-show-if': FormShowIfElement;
	}
}
