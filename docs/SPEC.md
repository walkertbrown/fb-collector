# FB Collector — Product & Technical Specification

**Version:** 0.4 (June 2025)  
**Repository:** https://github.com/walkertbrown/fb-collector  
**Status:** v1 feature-complete; exploring v2 token economy

---

## 1. Summary

FB Collector is a collector community platform — comics-first, expandable to all collectibles — that replaces the fragmented Facebook-group + off-platform-payment workflow with a single home for community discussion, marketplace advertising, waffles (donation-based giveaways), auctions, direct sales, and private messaging.

**Core insight:** The pain is not rolling random numbers. It is trust, organization, permanence, and Facebook slowly pushing this activity off-platform. The product gives collectors a dedicated place that mirrors how groups already work, without forcing on-platform payments in v1.

**Positioning:** The community alternative to eBay for collectors — built for how Facebook groups operate today.

---

## 2. Goals & Non-Goals

### Goals (v1 — complete)

- Verified member profiles with social links and off-platform payment handles
- Community board that doubles as marketplace advertising
- Three transaction types: waffles, auctions, direct sales — all free to host
- All money movement off-platform (Venmo, PayPal, Cash App)
- Manual admin verification before full platform access
- Lightweight reputation tooling (flags, payment windows)
- Verifiable waffle draws with AMOE support
- Admin content moderation (posts and listings)
- Private direct messages with image support
- Hidden reserve price with top-bidder matching offer
- Category filtering: Comics, Toys, Trading Cards, Sports Cards
- Realtime auction bids and DM threads

### Non-Goals (v1)

- On-platform payments or escrow
- Token economy or host fees (deferred to v2)
- Automated fraud detection or chargebacks
- Native mobile apps
- Full eBay-style search, shipping labels, or buyer protection programs

---

## 3. Core Principles

| Principle | Implication |
|-----------|-------------|
| **Trust is the product** | Social-linked profiles, manual verification, public flags |
| **Off-platform payments** | Platform displays handles; hosts and buyers settle payment themselves |
| **Donation language for waffles** | Never "buy a spot" — use donation/thank-you framing |
| **Board = community + ads** | Listing promos live in the same feed as discussion, like Facebook groups |
| **Free to host in v1** | No platform fee until v2 tokens |
| **Verifiable fairness** | Waffle draws use published seed/hash so results can be audited |
| **Comics-first, category-agnostic** | Schema supports grades, certs, signatures; not limited to comics |
| **Reserve price is private** | Reserve never shown to bidders — top bidder offered chance to match after close |

---

## 4. User Roles

| Role | Description |
|------|-------------|
| **Visitor** | Browse public content without posting |
| **Member (unverified)** | Signed up; completing onboarding or awaiting admin review |
| **Verified member** | Admin-approved; full platform access |
| **Host** | Verified member running a waffle or auction |
| **Seller** | Verified member with an active direct sale |
| **Admin** | Approve/reject members; moderate posts and listings; identified by `ADMIN_EMAILS` env or `is_admin` flag |

---

## 5. Scope: v1 vs v2

### v1 (complete)

| Area | Status |
|------|--------|
| Auth (email/password) | ✅ |
| Profiles + verification | ✅ |
| Community board | ✅ |
| Admin post moderation | ✅ |
| Admin listing moderation | ✅ |
| Rejection emails + 30-day cooldown | ✅ |
| Waffles | ✅ |
| Auctions (multi-lot, realtime bids) | ✅ |
| Hidden reserve + matching offer | ✅ |
| Direct sales | ✅ |
| Category filtering | ✅ |
| Direct messages with images | ✅ |
| Flagging / reputation | ✅ |
| Image uploads | ✅ |
| Explore feed | ✅ |

### v2 (planned — under discussion)

| Area | Notes |
|------|-------|
| Token economy | Under active discussion |
| Purchased tokens | ~$1 each |
| Auction host fees | Token required to host |
| Thank-you tokens | Earned from community participation |
| Token wallet | Balance, queue, accept/gift mechanics |
| Donation pool | Platform-level token economics |

**Note:** `auctions.host_fee_paid` exists in schema and defaults to `true` in v1 as a forward-compatible hook.

---

## 6. Feature Specifications

### 6.1 Authentication

**Routes:** `/signup`, `/login`, `/auth/callback`

- Email + password signup (minimum 8 characters)
- Session managed via Supabase SSR cookies + middleware
- Sign-out clears session and returns to home

**Post-login routing:**

| Profile state | Redirect |
|---------------|----------|
| Missing socials or incomplete/rejected (outside cooldown) | `/onboarding` |
| Rejected within 30-day cooldown | `/onboarding` (shows cooldown notice) |
| Pending admin review | `/pending` |
| Approved | `/profile/[username]` or `/` |

---

### 6.2 Onboarding & Member Verification

**Routes:** `/onboarding`, `/pending`, `/admin/verifications`

**Onboarding fields:**

| Field | Required | Notes |
|-------|----------|-------|
| Username | Yes | 3–30 chars, `[a-zA-Z0-9_]` |
| Display name | No | |
| Bio | No | |
| Facebook handle | One of FB/IG | |
| Instagram handle | One of FB/IG | |
| Venmo / PayPal / Cash App | No | Shown on public profile and listings |
| Referred by | No | Helps admin prioritize |

**Verification workflow:**

```
signup → onboarding (submit) → pending → admin approve/reject
                                              ↓
                                    approved → welcome email → full access
                                    rejected → rejection email + reason
                                             → 30-day cooldown before reapply
```

**Rejection cooldown:**
- `profiles.rejected_at` timestamp set on rejection
- `completeProfile` action blocks resubmission within 30 days
- Onboarding shows exact reapply date during cooldown

**Admin pages:**
- `/admin/verifications` — member approval queue
- `/admin/posts` — board post moderation
- `/admin/listings` — listing moderation (auctions, sales, waffles)

**Admin emails:** Sent for approval and rejection via Gmail SMTP.

---

### 6.3 Profiles

**Routes:** `/profile/[username]`, `/settings`

**Public profile displays:** Username, display name, bio, social handles, payment handles, public flags, "Send message" button (for other logged-in members).

**Access gate:** `isVerifiedMember()` = `verification_status === 'approved'` AND at least one social handle present.

---

### 6.4 Community Board

**Routes:** `/board`, `/board/new`, `/board/[id]`

**Post types:** Discussion, Wants/ISO, Showcase, For Sale, Auction, Waffle

**Moderation:** Admins can pause (author-fixable + reactivatable) or remove (permanent). Paused posts show amber notice to author only; removed posts return 404. Authors can reactivate their own paused posts after fixing the issue.

**Board linking:** Listing detail pages have "Post to board" buttons that pre-populate the post type and linked listing ID.

---

### 6.5 Waffles

**Routes:** `/waffles`, `/waffles/new`, `/waffles/[id]`

**Concept:** Donation-based giveaway with numbered spots and verifiable draw.

**Language:** Always "donation" / "thank-you" — never "purchase."

**Categories:** Comics, Toys, Trading Cards, Sports Cards (optional on create).

**Moderation:** Admins can pause or remove. Paused shows amber notice to host only; host can reactivate after fixing.

**Statuses:**
- Waffle: `draft` | `open` | `closed` | `drawn` | `cancelled`
- Spot: `available` | `claimed` | `pending_payment` | `paid` | `amoe`

---

### 6.6 Auctions

**Routes:** `/auctions`, `/auctions/new`, `/auctions/[id]`, `/auctions/[id]/lots/new`

**Concept:** Multi-lot auction events with independent lot bidding.

**Close types:**
| Type | Behavior |
|------|----------|
| Hard | Ends at `ends_at` |
| Auto-extend | Bid in last N minutes extends end by M minutes |

**Reserve price (hidden):**
- Set per lot; never shown to bidders
- When host closes a lot with bids below reserve → status becomes `reserve_not_met`
- `reserve_offer_bidder_id` is set to the top bidder
- Top bidder sees a private offer to match reserve price and win the lot
- Bidder can accept (lot → `sold` at reserve price) or decline (lot → `unsold`)
- Host sees "offer pending" notice; no reserve amount disclosed

**Realtime:** Supabase Realtime subscription on `auction_lots` — bids and status changes propagate immediately to all viewers.

**Categories:** Comics, Toys, Trading Cards, Sports Cards (optional on create).

**Moderation:** Admins can pause or remove. Hosts can reactivate paused auctions.

**Bid retraction:** Not supported. Users who want to resolve a bid dispute should contact the auction host via DMs.

**Statuses:**
- Auction: `draft` | `scheduled` | `live` | `ended` | `cancelled`
- Lot: `pending` | `live` | `sold` | `unsold` | `cancelled` | `reserve_not_met`

---

### 6.7 Direct Sales

**Routes:** `/sales`, `/sales/new`, `/sales/[id]`

**Concept:** Fixed-price listings. First verified member to claim wins.

**Categories:** Comics, Toys, Trading Cards, Sports Cards (optional on create).

**Moderation:** Admins can pause or remove. Sellers can reactivate paused listings.

**Statuses:** `active` | `pending_payment` | `sold` | `cancelled`

---

### 6.8 Direct Messages

**Routes:** `/messages`, `/messages/[userId]`

**Access:** Verified members only. Available to all verified members (enforced by middleware; unverified users can't reach the app).

**Features:**
- Text messages and image attachments (uploaded to `dm-images` bucket)
- Realtime delivery via Supabase Realtime (`postgres_changes` INSERT on `messages` table)
- Unread count badge in site nav (per-page server fetch)
- Mark-as-read on thread open (server-side + realtime callback)
- Optimistic message send (shows immediately, rolls back on error)
- "Send message" button on every member profile

**RLS:**
- Sender and recipient can read their own messages
- Only sender can insert
- Only recipient can update (`read_at`)

**Storage:** `dm-images` public bucket; user-scoped upload path `{user_id}/{timestamp}-{filename}`

---

### 6.9 Reputation & Flagging

**Routes:** `/flags/new`, `/flags/[id]`

**Purpose:** Lightweight trust layer for off-platform payment disputes.

**Statuses:** `active` | `disputed` | `resolved` | `dismissed`

**Visibility:** Flags publicly viewable on member profiles.

---

### 6.10 Explore

**Route:** `/explore`

Unified discovery feed: recent board posts, open waffles, live auctions, active sales.

---

### 6.11 Admin Moderation

**Routes:** `/admin/verifications`, `/admin/posts`, `/admin/listings`

**Post moderation (`/admin/posts`):**
- List all board posts
- Pause (with reason shown to author) or Remove (permanent 404)
- Reactivate paused posts

**Listing moderation (`/admin/listings`):**
- Lists all auctions, sales, and waffles combined (most recent first)
- Pause (host-fixable, shows reason to host only) or Remove (permanent 404)
- Reactivate paused listings
- All writes via service role client (bypasses RLS)

**Moderation columns on `board_posts`, `auctions`, `sales`, `waffles`:**
- `moderation_status`: `active` | `paused` | `removed`
- `moderation_reason`: shown to the content owner
- `moderated_at`, `moderated_by`

---

## 7. Data Model

### Tables

| Table | Purpose |
|-------|---------|
| `profiles` | User identity, socials, payment handles, verification, rejection cooldown |
| `board_posts` | Community feed + listing promos; moderation fields |
| `messages` | Direct messages between members |
| `waffles` | Giveaway events; moderation fields; category |
| `waffle_spots` | Numbered spots per waffle |
| `auctions` | Multi-lot auction events; moderation fields; category |
| `auction_lots` | Items in an auction; reserve price; reserve_offer_bidder_id |
| `auction_bids` | Bid history per lot |
| `sales` | Fixed-price listings; moderation fields; category |
| `flags` | Reputation flags on transactions |

### Key columns added since initial schema

| Table | Column | Purpose |
|-------|--------|---------|
| `profiles` | `rejected_at` | Rejection timestamp for 30-day cooldown |
| `board_posts` | `moderation_status`, `moderation_reason`, `moderated_at`, `moderated_by` | Admin moderation |
| `auctions` | same moderation columns | Admin moderation |
| `auctions` | `category` | Category filter |
| `auction_lots` | `reserve_offer_bidder_id` | Reserve matching offer recipient |
| `sales` | same moderation columns + `category` | Admin moderation + category filter |
| `waffles` | same moderation columns + `category` | Admin moderation + category filter |
| `messages` | full table | Direct messaging |

### Enum values

- `auction_lot_status`: `pending` | `live` | `sold` | `unsold` | `cancelled` | `reserve_not_met`

### Storage buckets

| Bucket | Access | Path |
|--------|--------|------|
| `listing-images` | Public read; user-scoped write | `{user_id}/{timestamp}-{filename}` |
| `dm-images` | Public read; user-scoped write | `{user_id}/{timestamp}-{filename}` |

### Migrations

| File | Contents |
|------|----------|
| `20250618163000_initial_schema.sql` | Core tables, RLS, functions |
| `20250618170000_member_verification.sql` | Verification flow |
| `20250618180000_moderation_and_rejection.sql` | `rejected_at`, board post moderation, realtime on auction_lots |
| `20250618190000_listing_moderation.sql` | Moderation columns on auctions/sales/waffles |
| `20250618200000_dms_reserve_categories.sql` | Messages table, dm-images bucket, `reserve_not_met` enum, `reserve_offer_bidder_id`, category columns |

---

## 8. Access Control

**RLS enabled on all public tables.**

| Resource | Read | Write |
|----------|------|-------|
| Profiles | Public | Owner (verification fields protected by trigger) |
| Board posts | Non-removed only | Author create/delete; admin moderation via service role |
| Messages | Sender or recipient | Sender insert; recipient update (read_at) |
| Waffles | Non-removed (non-draft for non-hosts) | Host; admin moderation via service role |
| Waffle spots | Public | Claimant or host |
| Auctions | Non-removed (non-draft for non-hosts) | Host; admin moderation via service role |
| Auction lots | Public | Auction host |
| Auction bids | Public | Bidder insert |
| Sales | Non-removed | Seller; admin moderation via service role |
| Flags | Public | Flagger create; involved parties update |
| Storage (listing-images) | Public read | Owner folder upload |
| Storage (dm-images) | Public read | Owner folder upload |

---

## 9. Technical Architecture

### Stack

| Layer | Choice |
|-------|--------|
| Frontend | Next.js 16 (App Router), React 19, Tailwind CSS 4 |
| Backend | Next.js Server Actions, Supabase Postgres |
| Auth | Supabase Auth (email/password) |
| Realtime | Supabase Realtime (`postgres_changes` on `auction_lots` and `messages`) |
| Storage | Supabase Storage |
| Email | Gmail SMTP via nodemailer |
| Hosting | Self-hosted Mac server via Cloudflare quick tunnel |
| Dev URL | https://fact-camera-seminars-garlic.trycloudflare.com (ephemeral — changes on tunnel restart) |

### Environment variables

| Variable | Purpose |
|----------|---------|
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Public anon key |
| `NEXT_PUBLIC_SITE_URL` | Canonical site URL for auth redirects |
| `SUPABASE_SERVICE_ROLE_KEY` | Admin operations (bypasses RLS) |
| `ADMIN_EMAILS` | Comma-separated admin email allowlist |
| `GMAIL_USER` | SMTP sender address |
| `GMAIL_APP_PASSWORD` | Gmail app password |

### Route map

| Route | Description |
|-------|-------------|
| `/` | Home |
| `/signup`, `/login` | Auth |
| `/onboarding`, `/pending` | Profile + verification |
| `/profile/[username]`, `/settings` | Profiles |
| `/board`, `/board/new`, `/board/[id]` | Community board |
| `/explore` | Unified discovery feed |
| `/waffles`, `/waffles/new`, `/waffles/[id]` | Waffles |
| `/auctions`, `/auctions/new`, `/auctions/[id]` | Auctions |
| `/auctions/[id]/lots/new` | Add lot to auction |
| `/sales`, `/sales/new`, `/sales/[id]` | Direct sales |
| `/messages`, `/messages/[userId]` | Direct messages |
| `/flags/new`, `/flags/[id]` | Flagging |
| `/admin/verifications` | Member verification queue |
| `/admin/posts` | Board post moderation |
| `/admin/listings` | Listing moderation |

---

## 10. Implementation Status

| Feature | Status | Notes |
|---------|--------|-------|
| Auth | ✅ | |
| Onboarding + verification | ✅ | |
| Rejection emails + 30-day cooldown | ✅ | |
| Profiles + settings | ✅ | |
| Community board | ✅ | |
| Board listing links | ✅ | Dropdown on create; "Post to board" on listing pages |
| Admin: member verification | ✅ | |
| Admin: post moderation | ✅ | Pause/remove/reactivate |
| Admin: listing moderation | ✅ | Pause/remove/reactivate for all three types |
| Explore | ✅ | Unified feed |
| Waffles | ✅ | Create, publish, claim, draw, AMOE |
| Auctions | ✅ | Multi-lot, bidding, auto-extend |
| Realtime auction bids | ✅ | Supabase Realtime on `auction_lots` |
| Hidden reserve + matching | ✅ | `reserve_not_met` status; top-bidder offer UI |
| Direct sales | ✅ | First-click-wins |
| Direct messages | ✅ | Text + images; realtime; unread badge |
| Category filtering | ✅ | Comics, Toys, Trading Cards, Sports Cards |
| Image uploads | ✅ | `listing-images` and `dm-images` buckets |
| Flagging / reputation | ✅ | |
| Token economy | 🔲 | Under discussion for v2 |

---

## 11. Open Questions

| Question | Status |
|----------|--------|
| Bid retraction | Decided: No. Users work it out with host via DMs. |
| Reserve price visibility | Decided: Hidden. Top bidder offered match after close. |
| Admin moderation of content | Decided: Posts and listings (pause/remove/reactivate). |
| Email on rejection | Decided: Yes, nodemailer email with reason + reapply date. |
| Category taxonomy | Decided: Comics, Toys, Trading Cards, Sports Cards. Add more as needed. |
| Realtime for bids | Decided: Supabase Realtime on `auction_lots`. |
| Sales: first-click vs. seller-picks | Decided: First click wins. |
| Waffle/platform donations | Decided: Off-platform only. |
| Token economy | **Open** — active discussion. |
| Hosting (Vercel vs. self-hosted) | **Open** — leaning self-hosted. |

---

## 12. Legal & Compliance Notes

- Waffles use **donation language** and include **AMOE** free entry path
- Platform does **not** process payments in v1
- Users responsible for compliance with local raffle/lottery laws
- Signature verification fields support authentication claims but do not guarantee authenticity
- Content policy enforcement: admins can pause/remove listings and posts

---

*Last updated: June 2025, v0.4*
