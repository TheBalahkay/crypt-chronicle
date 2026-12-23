# Research notes

## Findings

- World Anvil: free tier can't use Secrets; players need free WA accounts as subscribers (reddit r/WorldAnvil, worldanvil.com codex/subscribers)
- Kanka free (Kobold): unlimited entries/campaigns; private entries (admin only), posts/articles w/ visibility (All/Admins/Only me/Members), per-entry role+user permissions, players can create & then edit their own entries (docs.kanka.io permissions, visibility, secrets). Free limits: 10 members, 3 base roles, 3 MiB uploads, ads, no Markdown/CSV importer (kanka.io/pricing; blog.kanka.io 2022). API free 30 req/min (app.kanka.io/api-docs troubleshooting)
- LegendKeeper: has GM-only secret blocks but creating projects needs Pro $7.50-9/mo; players free
- Notion free: 10 guests, no inline secrets
- Relay (Obsidian multiplayer): free hosted = 3 shared folders, 3 members each; self-host free; players need Obsidian
- Quartz: ExplicitPublish (publish: true opt-in), draft: true, ignorePatterns, publishAssets: referenced (quartz.jzhao.xyz/features/private-pages). OFM strips %%comments%% (local quartz v4.5.2 ofm.ts:132). EncryptedPages plugin = Quartz v5 only, client-side AES password per page
- Cloudflare Zero Trust free: 50 users; Access One-time PIN email login, no account needed (developers.cloudflare.com one-time-pin; cloudflare.com/plans/sase-zero-trust). Worker gets user email via Cf-Access-Authenticated-User-Email / ctx.access
- Sveltia/Decap CMS: all backends need a Git host account; Netlify Identity/Git Gateway deprecated; Sveltia's no-account mode is roadmap only (github sveltia discussions/450)
