<!--
Fill in every section. A PR with no issue reference fails the check.
See CONTRIBUTING.md for the full rules.
-->

## Issue

<!-- Required when an issue exists. Example: Closes #12 -->
<!-- If the work genuinely has no issue: No issue: <reason> -->

Closes #

## What changed

<!-- One short paragraph. What changed and why. Do not list every file. -->

## Verification

<!-- Paste real output, do not just write "ran it". -->

```
$ rm -rf .next && pnpm build
…
$ npx tsc --noEmit
…
```

- [ ] Ran `rm -rf .next && pnpm build`
- [ ] Ran `npx tsc --noEmit`
- [ ] Screenshots at 1440 light + dark, 390 light, and `/vi` (if the UI changed)
- [ ] Every shell command in the content was actually run, output pasted above (content PRs)
- [ ] Vietnamese and English share one key set (if the dictionaries changed)

## Not done / risks

<!-- What is still open, or "None". Do not leave blank. -->

## Contributor checklist

- [ ] The PR only touches files owned by the issue (see "Files you may touch" in the issue)
- [ ] Did not change pricing, security claims, legal text, brand colours, or the publishing entity
- [ ] If a public route moved: a 308 redirect was added in `src/proxy.ts`
