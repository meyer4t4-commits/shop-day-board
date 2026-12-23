# Shop Day Board

**Every request an independent shop gets in a day, in one list, with the next step already written.**

Built for the **AWS "Amplify Your Ideas" Hackathon**. Category tag: `#commercial-potential` · Topic tag: `#aws-amplify`

## Submission Links

| Item | Link |
|---|---|
| Live App (AWS Amplify Hosting) | https://shop-day-board.amplify.app |
| Public GitHub Repo | https://github.com/meyer4t4-commits/shop-day-board |
| License | MIT (OSI-approved) — see [LICENSE](./LICENSE) |
| Demo Video | **Demo Video:** `[PUBLIC_YOUTUBE_VIDEO_URL]` |
| Category / Topic | `#commercial-potential` · `#aws-amplify` |

## What It Solves

Independent shop owners (barbershops, detailers, tailors, neighborhood studios) spend their workday with customers in front of them. While they work, booking requests, SMS inquiries, web form messages, and missed-call notes pile up across multiple channels. By evening, half of those leads have gone cold.

Shop Day Board puts every incoming request in one phone-first queue sorted by wait time, pre-fills a context-aware reply paired with open chair/bay slots, tracks daily revenue and utilization, and captures shift handoff notes — all at **$0/month** on the AWS Amplify Basic tier.

## Features

- **Today Queue**: Unified queue for Booking, SMS, Call-back, and Web Form requests sorted by urgency (`Needs Reply` first by longest wait time).
- **One-Tap Suggested Replies & Slot Picker**: Deterministic template + open-slot reply helper ($0 inference cost). Clicking any open chair slot automatically updates the draft reply.
- **Simulated SMS / Call Log Preview**: Clean thread view showing customer messages, voicemail notes, and outbound demo replies (no real SMS/calls are sent in demo mode).
- **Daily Revenue & Chair Utilization Tracker**: Live KPI cards and per-chair schedule columns that update immediately as slots are booked.
- **Shift Handoff Notes**: Persistent shift notes tagged by `HEADS_UP`, `SUPPLIES`, or `TIMING` with one-click resolve toggles.
- **Public "Request a Time" Form**: Customer-facing form tab so anyone testing the app can submit a new request and watch it appear at the top of the owner's board.
- **Amplify Gen 2 Ready + Local Demo Fallback**: Ships with complete `amplify/backend.ts`, `amplify/auth/resource.ts`, and `amplify/data/resource.ts` (owner-scoped row-level security + guest `create` on `ShopRequest`), plus a seamless `localStorage` demo store when running locally without AWS credentials.

## Quick Start (Local, $0)

```bash
npm install
npm test
npm run dev
```

Build for production:

```bash
npm run build
npm run preview
```

## AWS Agent Toolkit + AWS Amplify Skill (Install Proof)

### Installed

The official install command (AWS docs, "Deploy with AI coding agents" and "Agent Toolkit for AWS" CLI guide) is:

```bash
aws agent-toolkit add-skill --skill-name aws-amplify
```

It was run on December 22, 2026 at $0 cost with AWS CLI 2.44.7 (the Agent Toolkit needs 2.35.0+) and Node.js 24.24.0. Output:

```text
$ aws agent-toolkit add-skill --skill-name aws-amplify
  Installed aws-amplify (v3) to Cursor — ~/.cursor/skills.

$ aws agent-toolkit list-installed-skills
{
    "skills": [
        {
            "agent": "Cursor",
            "name": "aws-amplify",
            "path": "~/.cursor/skills/aws-amplify/SKILL.md"
        }
    ]
}
```

The toolkit installs skills globally into the detected coding agent's config folder, not per project. The full command log, including the catalog lookup, the skill version (`v3`), the installed file count, and a checksum, is in [docs/agent-toolkit-proof.txt](./docs/agent-toolkit-proof.txt).

### Used to refine and harden the app: commit `f40e262`

The skill was installed after the first commit (`d8c057a`), so it was not part of the initial build. It was then read and applied in commit [`f40e262`](https://github.com/meyer4t4-commits/shop-day-board/commit/f40e262) (December 22, 2026), which made these changes from the `aws-amplify` v3 skill:

- **Security headers (`customHttp.yml`).** SKILL.md, "Security Considerations" > "Web surface", says to set security headers (CSP, HSTS, X-Frame-Options) for the app. Added a root `customHttp.yml`, which Amplify Hosting applies on deploy, with a Content-Security-Policy limited to this origin plus the Google Fonts CSS and font hosts, `frame-ancestors 'none'`, `X-Frame-Options: DENY`, `Referrer-Policy`, `Permissions-Policy`, and `X-Content-Type-Options: nosniff`. `style-src` allows `'unsafe-inline'` because the React UI uses inline style attributes. These headers go live on the next Amplify Hosting deploy of `main`.
- **Data authorization modes (`amplify/data/resource.ts`).** `gen2-data-schema.md` says the API key mode is only for models that use `allow.publicApiKey()`, and that owner rules take a `userPool` default. No model here uses `allow.publicApiKey()`, so the unused `apiKeyAuthorizationMode` block was removed and `userPool` stays the default. A comment records the skill's note that `allow.guest()` calls (the public request form) use the `identityPool` mode.
- **Checked, no change needed:** `gen2-hosting.md` says a Vite app's `baseDirectory` must be `dist`, and `amplify.yml` already uses `dist`. The deep-link `spa_fallback` setting in `core-routes.md` is a Gen 3 `amplify.jsonc` option, and this app has no client-side routes, so it was not added.

All changes are $0 on the Amplify Free/Basic tier. `npm test` passes 5/5 and `npm run build` succeeds.

## Deploying to AWS Amplify ($0 Basic Tier)

1. Install the AWS Agent Toolkit Amplify skill as shown above.
2. Push this repository to a public GitHub repo.
3. In the AWS Amplify Console, connect the repository using the included `amplify.yml` build specification and select the **Amplify Basic ($0)** tier.
4. Amplify builds the Vite frontend (`dist/`) with `amplify.yml` and hosts it on the global Amplify CDN. The repo also ships the Amplify Gen 2 backend definitions in `amplify/` (`backend.ts`, `auth/resource.ts`, `data/resource.ts`).

Live deployment: https://shop-day-board.amplify.app

## Sample Data & Privacy

All shop names (`Cedar Street Grooming`), customer names, phone numbers, and messages in this demo are 100% synthetic sample data. Demo mode never transmits real SMS, email, or phone calls.

## License

MIT License (OSI-approved) — see [LICENSE](./LICENSE).
