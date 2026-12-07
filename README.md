# burundangas-web

Static pre-launch site for Burundangas (no build step). Served by Render as a static site, publish path `.`.

- Waitlist form posts to FormSubmit (formsubmit.co) and emails the site owner. The first submission triggers an activation email that must be confirmed once.
- `404.html` is served by Render for unknown paths.

## Redesign (branch `redesign`)
- Three switchable styles (1 = Panamá Snack Box, 2 = Liquid Glass, 3 = classic paper/ink, the design currently on burundangas.com), EN/ES toggle and dark mode. First-time visitors default to style 1.
  Choices are stored in localStorage (`bg-style-v2`, `bg-theme`, `bg-lang`) and applied as `data-style`, `data-theme`, `lang` on `<html>` by an inline head script. Values from the previous `bg-style` key are migrated (old 1→3, 2→1, 3→2) so returning visitors keep the look they chose.
- Strings live in `assets/js/i18n.js` (generated); CSS in `assets/css/base.css` (shared + style 3), `style1.css`, `style2.css`.
- Fonts: Manrope and Unbounded (SIL OFL 1.1, licenses in `assets/fonts/`).
- Style 1 is the default “Panamá Snack Box”: rounded, wavy, with real pantry brands (Maggi, Rimith, Anthony, Café Durán, Café Unido) and pack photos bursting from the boxes. Style 2 is Liquid Glass (warmer, rounder). Style 3 is the classic paper/ink design currently on burundangas.com.
- This branch ships a single `noindex,nofollow` robots meta (preview only; production on `main` keeps `index,follow`). `app.js` also rewrites that meta in place on `*.onrender.com`. `render.yaml` documents `X-Robots-Tag: noindex, nofollow` for the preview service only; apply it in the Render Dashboard if the live response header is missing.
