# Contributing

<!-- native-attribute-guidance:start f993ea9cba69b3bd285b0896205c9c6c41228cca -->

## Native attribute provenance

Document native attributes only when the component implementation gives them a
specific behavioral role. Do not enumerate every global HTML attribute.
When a documented attribute comes from a native interface, set
`inheritedFrom` to that defining interface. For `lang`, use:

<!-- prettier-ignore -->
```json
"inheritedFrom": {
  "name": "HTMLElement",
  "package": "global:"
}
```

Describe the component-specific effect and, where applicable, precedence,
inheritance or lookup, defaults, invalid values, and update or refresh behavior.
This provenance identifies the API origin; it does not describe DOM inheritance
of language or direction.

Keep component APIs, rich configuration properties, source/JSDoc comments,
README documentation, and manifest descriptions in sync. Translation-object
configuration remains a component API; document `lang` only when runtime code
actually consults it. Keep plural selection, dictionary selection, and automatic
translation distinct rather than treating every language feature as one behavior.

Apply the same provenance rule to other native attributes that affect behavior,
using the correct defining interface. Review class-member provenance separately
when a component overrides an inherited accessor. Keep manifests framework-neutral.

When manifest metadata changes, add or update a focused contract test covering
the relevant attribute or member. Verify that source/JSDoc behavior and the
manifest agree; do not rely on a generated inventory or broad snapshot to replace
the focused regression.

<!-- native-attribute-guidance:end -->

## CI while drafting

Draft pull requests run lint, unit tests, and declared type checks on Node.js 24.
Marking a pull request ready for review runs the full supported Node.js matrix,
coverage, and browser checks. Later pushes to a ready pull request, pushes to
`main`, and manual CI runs also receive full verification.

Lint runs once in the Node.js matrix. Node.js 22 runs the unit suite with coverage
instead of running it twice. Superseded PR runs are cancelled, including when a
pull request returns to draft; publication and deployment are unchanged. Skipped
draft checks do not establish browser or release readiness. Wait for full checks
on the final revision before merging.

Non-PR CI runs use a unique group for each run. GitHub can replace pending runs
in a shared group even when cancellation of running jobs is disabled.

Only first attempts share a pull-request concurrency group. Retried runs use
their own run ID so an older draft retry cannot cancel newer full verification.
Matrix fail-fast is disabled so a failing Node version cannot cancel the other
versions or suppress the only lint run.
