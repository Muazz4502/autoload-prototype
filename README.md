# famapp · Autoload — Clickable Prototype

A self-contained, clickable HTML prototype of the Autoload feature, built to match famapp's
real design system (Metropolis + Bricolage fonts, `#FAA629` amber, dark theme — all pulled
from the Flutter codebase).

## Run it
Just open `index.html` in any browser (Chrome recommended). No build step, no server needed.

```
open index.html
```

## How to demo
- The **left panel** lists every scene grouped into 3 acts. Click any item to teleport there.
- The **phone is fully interactive** — buttons, keypads, chips, the UPI PIN pad and bottom
  sheets all work. Follow the natural flow by tapping through.
- The **caption under the phone** explains each screen and ties it back to the PRD.
- **↺ Reset** returns to a clean state.
- You can also deep-link: `index.html#review`, `#manage`, `#upireq`, etc.

## The story it tells
1. **Discovery & Setup (Payee — "Riya")**: entry nudges (Home / Add Money / insufficient-balance) →
   intro → choose funder (self / parent / friend) → amount (₹100–5,000) → trigger
   (threshold *or* schedule) → review → WhatsApp share → waiting for approval.
2. **Approval (Payer — "Mom", not a famapp user)**: WhatsApp request → UPI Autopay mandate in her
   *own* UPI app → approve with UPI PIN → mandate active. Includes the mandatory 24h pre-debit notice.
3. **Active & Manage (Payee)**: autoload-live success → an auto-load credit → Manage hub
   (pause / cancel / history) → paused state → resume.

## PRD rules reflected
₹100–5,000 cap · one active mandate (no edit, cancel+recreate) · ₹1 validation debit ·
24h pre-debit · source-agnostic funding · pause keeps mandate valid · cancel notifies payer.

> Note: the PRD is a draft with most setup-screen microcopy unspecified — that copy is original
> UX writing in famapp's tone, not final strings.
