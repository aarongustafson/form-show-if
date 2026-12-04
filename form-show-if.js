export class FormShowIfElement extends HTMLElement {
	static get observedAttributes() {
		return ['conditions', 'disabled-class', 'enabled-class'];
	}

	constructor() {
		super();
		this.__$wrapper = null;
		this.__$field = null;
		this.__$form = null;
		this.__$fields = [];
		this.__conditions = [];
		this.__fieldCache = Object.create(null);
		this.__is_shown = null;
		this.__disabledClass = null;
		this.__enabledClass = null;
		this.__appliedClassWrapper = null;
		this.__appliedClassTokens = [];
		this.__nativeHiddenWrapper = null;
		this.__boundCheckIfShouldShow = null;
		this.__boundHandleReset = null;
		this.__rafId = null;
		this.__resetRafId = null;
	}

	attributeChangedCallback(name, oldValue, newValue) {
		if (oldValue === newValue) {
			return;
		}
		switch (name) {
			case 'conditions':
				this.__conditions = newValue ? newValue.split('||') : [];
				this.__fieldCache = Object.create(null);
				if (this.isConnected && this.__$field) {
					this.__checkIfShouldShow();
				}
				break;
			case 'disabled-class':
				this.__disabledClass = newValue || null;
				if (this.isConnected && this.__$wrapper) {
					this.__toggleClasses();
				}
				break;
			case 'enabled-class':
				this.__enabledClass = newValue || null;
				if (this.isConnected && this.__$wrapper) {
					this.__toggleClasses();
				}
				break;
		}
	}

	get conditions() {
		return this.getAttribute('conditions');
	}
	set conditions(value) {
		if (value === null || value === undefined) {
			this.removeAttribute('conditions');
		} else {
			this.setAttribute('conditions', value);
		}
	}

	get disabledClass() {
		return this.getAttribute('disabled-class');
	}
	set disabledClass(value) {
		if (value === null || value === undefined) {
			this.removeAttribute('disabled-class');
		} else {
			this.setAttribute('disabled-class', value);
		}
	}

	get enabledClass() {
		return this.getAttribute('enabled-class');
	}
	set enabledClass(value) {
		if (value === null || value === undefined) {
			this.removeAttribute('enabled-class');
		} else {
			this.setAttribute('enabled-class', value);
		}
	}

	__upgradeProperty(prop) {
		if (Object.prototype.hasOwnProperty.call(this, prop)) {
			const value = this[prop];
			delete this[prop];
			this[prop] = value;
		}
	}

	connectedCallback() {
		this.__upgradeProperty('conditions');
		this.__upgradeProperty('disabledClass');
		this.__upgradeProperty('enabledClass');
		// Ensures Light DOM is available - use rAF for better performance
		this.__rafId = requestAnimationFrame(() => {
			this.__rafId = null;
			this.__$wrapper = this;
			this.__$field = this.querySelector(
				'input:not([type=submit],[type=reset],[type=image],[type=button]),select,textarea',
			);
			this.__$form = this.closest('form') || document.body;
			this.__$fields = this.__$field ? [this.__$field] : [];
			if (!this.__$field) {
				return;
			}

			// Parse conditions once and cache
			const conditionsAttr = this.conditions;
			this.__conditions = conditionsAttr
				? conditionsAttr.split('||')
				: [];

			this.__is_shown = null;
			this.__disabledClass = this.disabledClass;
			this.__enabledClass = this.enabledClass;
			this.__fieldCache = Object.create(null);

			// Cache bound methods to avoid creating new functions on each call
			this.__boundCheckIfShouldShow = this.__checkIfShouldShow.bind(this);
			this.__boundHandleReset = this.__handleReset.bind(this);

			this.__init();
		});
	}

	disconnectedCallback() {
		// Clean up event listeners to prevent memory leaks
		if (this.__resetRafId !== null) {
			cancelAnimationFrame(this.__resetRafId);
			this.__resetRafId = null;
		}
		if (this.__rafId !== null) {
			cancelAnimationFrame(this.__rafId);
			this.__rafId = null;
		}
		if (
			this.__$form &&
			this.__boundCheckIfShouldShow &&
			this.__boundHandleReset
		) {
			// Only remove reset listener if we're attached to an actual form
			if (this.__$form.tagName === 'FORM') {
				this.__$form.removeEventListener(
					'reset',
					this.__boundHandleReset,
					false,
				);
			}
			this.__$form.removeEventListener(
				'change',
				this.__boundCheckIfShouldShow,
				false,
			);
			this.__$form.removeEventListener(
				'input',
				this.__boundCheckIfShouldShow,
				false,
			);
		}
		this.__$fields = [];
		this.__$field = null;
		this.__$form = null;
		this.__$wrapper = null;
		this.__fieldCache = Object.create(null);
	}

	__addObservers() {
		// Only add reset listener if we're attached to an actual form
		if (this.__$form?.tagName === 'FORM') {
			this.__$form.addEventListener(
				'reset',
				this.__boundHandleReset,
				false,
			);
		}
		if (this.__$form) {
			this.__$form.addEventListener(
				'change',
				this.__boundCheckIfShouldShow,
				false,
			);
			this.__$form.addEventListener(
				'input',
				this.__boundCheckIfShouldShow,
				false,
			);
		}
	}

	__handleReset() {
		if (this.__resetRafId !== null) {
			return;
		}
		this.__resetRafId = requestAnimationFrame(() => {
			this.__resetRafId = null;
			this.__checkIfShouldShow();
		});
	}

	__determineWrapper() {
		let $wrapper = this.__$field.parentElement;
		while ($wrapper.querySelector('label') === null) {
			if ($wrapper === this) {
				break;
			}
			$wrapper = $wrapper.parentElement;
		}
		this.__$wrapper = $wrapper;
	}

	__gatherSiblingFields() {
		if (!this.__$field?.name) {
			return;
		}
		const $fields = this.querySelectorAll(`[name="${this.__$field.name}"]`);
		if ($fields.length > 1) {
			this.__$fields = Array.from($fields);
		}
	}

	// Wrapper `class` Management
	__toggleEnabledClass() {
		if (!this.__enabledClass || !this.__$wrapper) {
			return;
		}
		if (this.__is_shown) {
			this.__$wrapper.classList.add(this.__enabledClass);
		} else {
			this.__$wrapper.classList.remove(this.__enabledClass);
		}
	}
	__toggleDisabledClass() {
		if (!this.__disabledClass || !this.__$wrapper) {
			return;
		}
		if (!this.__is_shown) {
			this.__$wrapper.classList.add(this.__disabledClass);
		} else {
			this.__$wrapper.classList.remove(this.__disabledClass);
		}
	}
	__toggleClasses() {
		const tokens = [this.__enabledClass, this.__disabledClass].filter(
			Boolean,
		);
		for (const token of this.__appliedClassTokens) {
			if (
				this.__appliedClassWrapper !== this.__$wrapper ||
				!tokens.includes(token)
			) {
				this.__appliedClassWrapper.classList.remove(token);
			}
		}
		this.__toggleEnabledClass();
		this.__toggleDisabledClass();
		if (this.__$wrapper) {
			if (!this.__disabledClass) {
				this.__$wrapper.hidden = !this.__is_shown;
				this.__nativeHiddenWrapper = this.__is_shown
					? null
					: this.__$wrapper;
			} else if (this.__nativeHiddenWrapper === this.__$wrapper) {
				this.__$wrapper.hidden = false;
				this.__nativeHiddenWrapper = null;
			}
		}
		this.__appliedClassWrapper = this.__$wrapper;
		this.__appliedClassTokens = tokens;
	}

	// Show / Hide Logic
	__showField() {
		// Early return if already shown
		if (this.__is_shown === true) {
			return;
		}
		this.__is_shown = true;
		// Wrapper changes
		this.__toggleClasses();
		// Enable field submission
		this.__$fields.forEach(($field) => {
			$field.disabled = false;
		});
	}
	__hideField() {
		// Early return if already hidden
		if (this.__is_shown === false) {
			return;
		}
		this.__is_shown = false;
		// Wrapper changes
		this.__toggleClasses();
		// Disable field submission
		this.__$fields.forEach(($field) => {
			$field.disabled = true;
		});
	}

	__checkIfShouldShow() {
		if (!this.__$form) {
			return;
		}
		let should_show = false;
		// Use cached conditions array directly
		for (let i = 0; i < this.__conditions.length; i++) {
			const condition = this.__conditions[i];
			const [name, value] = condition.split('=');

			const $field = this.__getConditionField(name);
			if (!$field) {
				continue;
			}

			const current_value = FormShowIfElement.__getCurrentValue($field);
			if (FormShowIfElement.__valuesMatch(value, current_value)) {
				should_show = true;
				break;
			}
		}

		// Early returns in show/hide methods prevent redundant work
		if (should_show) {
			this.__showField();
		} else {
			this.__hideField();
		}
	}

	__init() {
		this.__determineWrapper();
		this.__gatherSiblingFields();
		this.__addObservers();
		this.__checkIfShouldShow();
	}

	__getConditionField(name) {
		if (this.__fieldCache[name]) {
			return this.__fieldCache[name];
		}
		let $field = null;
		if (
			this.__$form &&
			'elements' in this.__$form &&
			this.__$form.elements
		) {
			const candidate = this.__$form.elements[name];
			if (candidate) {
				$field = candidate;
			}
		}
		if (!$field && this.__$form) {
			const nodeList = this.__$form.querySelectorAll(`[name="${name}"]`);
			if (nodeList.length > 0) {
				$field = nodeList;
			}
		}
		if ($field) {
			this.__fieldCache[name] = $field;
		}
		return $field;
	}

	static __getCurrentValue($field) {
		// Handle NodeList from querySelectorAll (non-form context)
		if ($field instanceof NodeList) {
			// Check if it's a checkbox or radio group
			if ($field[0] && $field[0].type === 'checkbox') {
				const value = [];
				for (let i = 0; i < $field.length; i++) {
					if ($field[i].checked) {
						value.push($field[i].value);
					}
				}
				return value;
			}
			// For radio buttons, find the checked one
			if ($field[0] && $field[0].type === 'radio') {
				for (let i = 0; i < $field.length; i++) {
					if ($field[i].checked) {
						return $field[i].value;
					}
				}
				return '';
			}
			// For other types, just use the first element
			return $field[0] ? $field[0].value : '';
		}

		// Single checkbox
		if ($field.type === 'checkbox' && !$field.length) {
			// Only return the value if the checkbox is actually checked
			if ($field.checked) {
				// Return the value, defaulting to "on" if not explicitly set
				return $field.value || 'on';
			}
			return '';
		}

		// Checkbox array (multiple checkboxes with same name) from form.elements
		if ($field.length && $field[0].type && $field[0].type == 'checkbox') {
			const value = [];
			for (let i = 0; i < $field.length; i++) {
				if ($field[i].checked) {
					value.push($field[i].value);
				}
			}
			return value;
		}

		// Radio buttons and other inputs
		return $field.value;
	}

	static __valuesMatch(condition_value, current_value) {
		let match = false;

		// precise match
		if (condition_value == current_value) {
			match = true;
		} else if (condition_value == '*' && current_value != '') {
			// Anything
			match = true;
		} else if (
			current_value instanceof Array &&
			current_value.includes(condition_value)
		) {
			// Checkboxes
			match = true;
		}

		return match;
	}
}
