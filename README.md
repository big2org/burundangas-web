# burundangas-web

Static pre-launch site for Burundangas (no build step). Served by Render as a static site, publish path `.`.

- Waitlist form posts to FormSubmit (formsubmit.co) and emails the site owner. The first submission triggers an activation email that must be confirmed once.
- `404.html` is served by Render for unknown paths.

## Redesign (branch `redesign`)
- Three switchable styles (1 = paper/ink original, 2 = candy mola pop, 3 = liquid glass), EN/ES toggle and dark mode.
  Choices are stored in localStorage (`bg-style`, `bg-theme`, `bg-lang`) and applied as `data-style`, `data-theme`, `lang` on `<html>` by an inline head script.
- Strings live in `assets/js/i18n.js` (generated); CSS in `assets/css/base.css`, `style2.css`, `style3.css`.
- Fonts: Manrope and Unbounded (SIL OFL 1.1, licenses in `assets/fonts/`).
- On `*.onrender.com` hosts a `noindex,nofollow` robots meta is injected, so previews stay out of search.
