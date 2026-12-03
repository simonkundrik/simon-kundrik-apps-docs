# Simon Kundrik Apps — Static Legal & Docs Site (GitHub Pages)

Zero-dependency, zero-tracker static HTML/CSS site hosting the Privacy Policies, Support pages, Bonterms EULA cover page, and Security & Trust overview required by Atlassian Marketplace for:
- **CQL Search & Bulk Tools for Confluence**
- **Agile Print Cards for Jira**

## Quick Deploy to GitHub Pages (£0)
1. Create a public GitHub repository (e.g. `simon-kundrik-apps-docs` or `<username>.github.io`).
2. Push the contents of this `docs-site/` directory to the `main` branch:
   ```powershell
   cd C:\Users\swath\.gemini\antigravity\scratch\side-hustle-lab\docs-site
   git init -b main
   git add .
   git commit -m "Initial legal and support docs site"
   gh repo create simon-kundrik-apps-docs --public --source=. --push
   ```
3. Enable GitHub Pages in **Settings → Pages → Build and deployment: Deploy from a branch (`main` / `/ (root)`)**.

## When Your `.co.uk` Domain Is Live (£10 Reinvestment Tier)
1. Replace `support@YOUR-DOMAIN.co.uk` across all `.html` files in `docs-site/` with your Cloudflare Email Routing address (e.g. `support@kundrikapps.co.uk`).
2. Add a `CNAME` file in `docs-site/` containing your custom domain (e.g. `kundrikapps.co.uk`) and point DNS in Cloudflare to GitHub Pages (`A` / `CNAME` records).
3. Paste the live HTTPS URLs into Atlassian Marketplace's **Privacy & Security** and **Details** tabs:
   - Privacy Policy (Confluence): `https://<domain>/cql-search-bulk-tools/privacy.html`
   - Support (Confluence): `https://<domain>/cql-search-bulk-tools/support.html`
   - Privacy Policy (Jira): `https://<domain>/jira-print-cards/privacy.html`
   - Support (Jira): `https://<domain>/jira-print-cards/support.html`
   - EULA: `https://<domain>/legal/eula.html`
   - Security / Trust: `https://<domain>/legal/security.html`
