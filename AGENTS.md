# ArtyGebra agent rules

- Use English for source, comments, technical documentation, and commit messages.
- Keep UI, state, image processing, geometry and export modules separate. Centralize configuration, preserve compatibility and user edits, and avoid exposing private data.
- Preserve the approved frontend stack and scope. Ask before adding optional tooling or expanding scope.
- Preserve mathematical correctness. Document approximation and report verification honestly, including which GeoGebra environments were exercised.
- After each coherent task, verify the functionality, update README.md and TODO.md as relevant, review the diff, and commit using `type(scope): summary`. Allowed types include feat, fix, refactor, perf, docs, style, build, ci, chore and revert.
- Do not make empty commits, push without authorization, or amend or rewrite history without approval.
