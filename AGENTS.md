# Project notes

- **Database.** Do not add or edit `drizzle/` migrations or generated files.
- **Generated files.** Do not edit a file whose header says it is automatically generated.
- **Secrets.** Do not put secret values in the repo.


- Category field definitions live in the database and listing values in ads.attributes; shared validation and rendering keep editing and details consistent.
- Group legacy conversation histories by peer without deleting threads; conversation creation reuses the peer's thread and the database resolves message recipients.
- Contact submissions are stored without external email delivery and read through Super Admin RLS in the contact inbox.
- Public seller pages load the public seller view and active listings through a public server function with a publishable RLS client for safe SSR; never expose private profile contact fields or fabricate reviews, followers, or activity.
- Listing and seller contact actions share SellerContact, while ListingGallery owns image viewing and zoom so contact and media behavior stay consistent.

## Linting

The `lint` script runs ESLint, then Oxlint with the strict rule set in
`tools/oxlint/strict.ts`, which `oxlint.config.ts` loads. Run it after
changing code and fix each finding in the code: do not disable a rule, add an
ignore, or add a cast to make it pass. The set is stricter than a usual React
setup: no `as` casts, `any` or `console`; named imports, not `import * as`;
return types on exports; braces on every `if`; explicit conditions
(`value !== null`, not `value`). Some rules read types, so fix type errors
first. `oxlint.config.ts` turns off the rules the starter files and
`src/components/ui/` break as shipped: add nothing to those lists. Oxlint
skips the files Lovable Cloud and Lovable Auth generate under
`src/integrations/`. Both tools skip companion apps (`expo/`, `mobile/`, `desktop/`) and agent tooling folders. The script reports ESLint errors only;
formatting is a warning, which `bunx eslint .` shows and `bunx eslint --fix .`
applies. Oxlint runs only after ESLint passes. When Lovable reports a `lint`
build error, that is this script failing after your last edit. The rules
belong to this project, so change one only when the user asks for a different
standard. Only Oxlint loads `tools/oxlint/`, `@cloudflare/oxlint-config`,
`@oxlint/plugins` and `oxlint-tsgolint`, so keep them even when a tool reports
them unused.
