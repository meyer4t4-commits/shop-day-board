# Shop Day Board: Turning Scattered Shop Requests Into One Phone-First Queue on AWS Amplify

**Category:** `#commercial-potential`  
**Topic:** `#aws-amplify`  
**Live App:** https://shop-day-board.amplify.app  
**GitHub Repository:** https://github.com/meyer4t4-commits/shop-day-board  
**Demo Video:** https://vimeo.com/1257477971  
**License:** MIT (OSI-approved)

---

## The Problem: Independent Shop Owners Don't Sit at a Desk

If you run an independent barbershop, tailoring studio, or neighborhood repair shop, your hands are full all day. Customers are sitting in your chair or standing at the counter. Meanwhile, new business arrives from four different places at once: a missed phone call with a 30-second voicemail, an SMS asking if a stylist is free after 2:30 PM, a website contact form, and a walk-in booking request.

Because there is no receptionist sitting in front of a desktop CRM, those requests live in separate inboxes and sticky notes beside the register. By the time the owner sweeps up at 6:30 PM, a customer who asked for a 3:00 PM slot at noon has already booked somewhere else.

**Shop Day Board** was built for that exact person: the owner of an independent local shop who needs to answer every request in under ten seconds from their phone between appointments.

## What Shop Day Board Does

Shop Day Board brings every incoming request into a single queue sorted by how long the customer has been waiting:

1. **Today Queue:** Incoming booking requests, SMS threads, call-back notes, and website form submissions sit in one unified list with clear wait-time badges.
2. **Pre-Written Next Step:** Opening any request shows the customer's message history alongside open chair slots for the day. Tapping an open slot automatically drafts a concise, friendly reply with the exact time, chair, and staff member — ready to edit or confirm with one tap.
3. **Live Revenue & Chair Utilization:** Booking a slot immediately updates the shop's daily revenue progress bar, chair utilization percentage, and per-chair schedule grid.
4. **Shift Handoff Notes:** Morning, afternoon, and closing staff leave tagged notes (supplies, timing flex, equipment heads-up) right beside the schedule.
5. **Public "Request a Time" Form:** Judges and customers can submit a new sample request directly from the Customer Form tab and watch it land at the top of the owner's Today Queue immediately.

To keep the public demo safe and transparent, every customer, phone number, and shop detail (`Cedar Street Grooming`) is clearly labeled synthetic sample data, and demo mode never sends real SMS messages or phone calls.

## Architecture on AWS Amplify Gen 2

Shop Day Board is structured cleanly for **AWS Amplify Gen 2**:

- **Frontend:** React 19 + TypeScript + Vite static single-page app deployed via `amplify.yml` on AWS Amplify Hosting.
- **Backend (`amplify/`):**
  - `amplify/auth/resource.ts`: Email-based owner authentication so each shop owner signs into their own workspace.
  - `amplify/data/resource.ts`: Typed Amplify Data models for `ShopRequest`, `TimeSlot`, `ShiftNote`, and `ActivityEvent`. Row-level authorization rules ensure owners only read and update their own shop data, while public guests are granted `create`-only access on `ShopRequest` to power the customer booking form.
- **Zero-Cost Reply Helper:** Instead of paying per-token API fees to draft simple appointment replies, the reply generator combines deterministic templates with live open-slot data. Replies are instant, predictable, and free.
- **Local Demo Fallback:** When run locally without cloud credentials, the persistence service falls back cleanly to `localStorage` with one-click sample data reset so anyone cloning the repo can test the full workflow in seconds.

## Built with the AWS Agent Toolkit Amplify Skill

Following the hackathon requirement, the AWS Amplify skill from the AWS Agent Toolkit was installed with the official command from the AWS docs:

```bash
aws agent-toolkit add-skill --skill-name aws-amplify
```

```text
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

The install cost $0. The full log is committed in the repo at `docs/agent-toolkit-proof.txt`. The skill was installed on December 22, 2026, after the first commit (`d8c057a`), so it was not part of the initial build. I then read the installed `aws-amplify` v3 skill and applied it in commit [`f40e262`](https://github.com/meyer4t4-commits/shop-day-board/commit/f40e262) to refine and harden the app:

- **Security headers.** The skill's "Web surface" guidance says to set security headers such as CSP, HSTS, and X-Frame-Options. I added `customHttp.yml` at the repo root, which Amplify Hosting applies on deploy. It sets a Content-Security-Policy that only allows this origin plus the Google Fonts stylesheet and font hosts, blocks framing with `frame-ancestors 'none'` and `X-Frame-Options: DENY`, and adds `Referrer-Policy`, `Permissions-Policy`, and `X-Content-Type-Options`. The policy allows inline styles because the React UI uses inline style attributes.
- **Data authorization modes.** The skill's Gen 2 data guide says API key authorization is only for models that use `allow.publicApiKey()`, and that owner rules should default to `userPool`. No model in Shop Day Board uses an API key, so I removed the unused `apiKeyAuthorizationMode` setting and kept `userPool` as the default. I also noted in the schema that guest creates from the public request form are authorized through the identity pool.
- **Hosting check.** The skill says a Vite app's build output directory must be `dist`, which `amplify.yml` already uses, so no change was needed there.

These changes cost nothing on the Amplify Free tier, and the test suite still passes 5/5.

## The "Aha" Moment

The biggest turning point during the build was realizing how much friction disappears when **slot selection drives the reply text**. In an early draft, the chair schedule and the reply box were separate tabs — which meant the owner still had to remember which chair was open at 2:45 PM and type it out on a phone keyboard. Wiring the open-slot chips directly into the reply composer turned a 60-second typing chore into two taps: tap `2:45 PM · Chair 2`, tap `Book Selected Slot`. That single interaction is what makes a phone-first board actually usable between customers.

## Tip That Helped Most

Defining authorization boundaries directly in `amplify/data/resource.ts` — specifically pairing `allow.owner()` with `allow.guest().to(["create"])` on `ShopRequest` — eliminated the need to write a custom API Gateway endpoint or separate Lambda just to accept public customer inquiries. Pairing that schema with the AWS Agent Toolkit Amplify skill keeps local testing and cloud deployment aligned from day one.

## What I Learned & What I Would Do Differently

Keeping the state transitions pure and unit-tested (`boardStore.ts` + Vitest) made it effortless to keep the KPI cards, chair schedule, and request queue in lockstep without UI drift. If I expand this beyond the hackathon, I would add optional SMS carrier webhooks (opt-in per shop) and a printed end-of-day closeout sheet for shops that still reconcile cash drawers on paper.

## Running Cost Breakdown ($0/Month on Amplify Basic)

Shop Day Board is designed from the ground up to stay inside the **$0 AWS Amplify Basic tier**:

| Component | Service / Tier | Monthly Cost |
|---|---|---|
| Static Frontend Hosting & CDN | AWS Amplify Hosting (Basic Tier) | **$0.00** |
| Owner Auth & Data API | AWS Amplify Gen 2 Auth + Data (Free Tier limits) | **$0.00** |
| Reply Drafting Engine | Deterministic template + slot logic (no LLM API calls) | **$0.00** |
| Demo Notifications | Simulated local log (no SMS/voice carrier fees) | **$0.00** |
| **Total Operating Cost** | | **$0.00 / month** |

Verified live on AWS Amplify Hosting (`us-east-2`, Free/Basic tier, zero paid add-ons) at https://shop-day-board.amplify.app.
