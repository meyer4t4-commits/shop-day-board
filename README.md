# Shop Day Board

**Every request an independent shop gets in a day, in one list, with the next step already written.**

Built for the **AWS "Amplify Your Ideas" Hackathon** (`#commercial-potential`).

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

## Deploying to AWS Amplify Gen 2 ($0 Basic Tier)

1. Install the AWS Agent Toolkit Amplify skill (requires Node.js 24+ and AWS CLI v2):
   ```bash
   aws agent-toolkit add-skill --skill-name aws-amplify
   ```
2. Push this repository to a public GitHub repo.
3. In the AWS Amplify Console, connect the repository using the included `amplify.yml` build specification and select the **Amplify Basic ($0)** tier.
4. Amplify deploys both the static Vite frontend (`dist/`) and the Gen 2 backend (`amplify/`) with owner authentication and Amplify Data persistence.

## Sample Data & Privacy

All shop names (`Cedar Street Grooming`), customer names, phone numbers, and messages in this demo are 100% synthetic sample data. Demo mode never transmits real SMS, email, or phone calls.

## License

MIT License — see [LICENSE](./LICENSE).
