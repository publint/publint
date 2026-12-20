---
'publint': patch
---

Only treat `github.com` and `gitlab.com` hosts as GitHub/GitLab when checking the `repository` field, so lookalike hosts such as `notgithub.com` no longer trigger the shorthand or deprecated `git://` suggestions. Host matching is now case-insensitive.
