# FB Collector — Product & Technical Specification

**Version:** 0.1 (June 2025)  
**Repository:** https://github.com/walkertbrown/fb-collector  
**Status:** v1 in active development — auth, verification, and community board shipped; transaction features scaffolded in schema only

---

## 1. Summary

FB Collector is a collector community platform — comics-first, expandable to all collectibles — that replaces the fragmented Facebook-group + off-platform-payment workflow with a single home for community discussion, marketplace advertising, waffles (donation-based giveaways), auctions, and direct sales.

**Core insight:** The pain is not rolling random numbers. It is trust, organization, permanence, and Facebook slowly pushing this activity off-platform. The product gives collectors a dedicated place that mirrors how groups already work, without forcing on-platform payments in v1.

**Positioning:** The community alternative to eBay for collectors — built for how Facebook groups operate today.

---

## 2. Goals & Non-Goals

### Goals (v1)

- Let verified members create social-linked profiles with off-platform payment handles
- Provide a community board that doubles as marketplace advertising
- Support three transaction types: waffles, auctions, direct sales — all free to host
- Keep all money movement off-platform (Venmo, PayPal, Cash App)
- Enable manual admin verification before full platform access
- Provide lightweight reputation tooling (flags, payment windows)
- Ship verifiable waffle draws with AMOE (free entry) support

### Non-Goals (v1)

- On-platform payments or escrow
- Token economy, wallets, or host fees
- Automated fraud detection or chargebacks
- Native mobile apps
- Full eBay-style search, shipping labels, or buyer protection programs
- Replacing Facebook groups wholesale on day one — v1 proves one community can transact and talk in one place

---

## 3. Core Principles

| Principle | Implication |
|-----------|-------------|
| **Trust is the product** | Social-linked profiles, manual verification, public flags |
| **Off-platform payments** | Platform displays handles; hosts and buyers settle payment themselves |
| **Donation language for waffles** | Never "buy a spot" — use donation/thank-you framing |
| **Board = community + ads** | Listing promos live in the same feed as discussion, like Facebook groups |
| **Free to host in v1** | Waffles, auctions, and direct sales have no platform fee until v2 tokens |
| **Verifiable fairness** | Waffle draws use published seed/hash so results can be audited |
| **Comics-first, category-agnostic** | Schema supports grades, certs, signatures; not limited to comics long-term |

---

## 4. User Roles

| Role | Description |
|------|-------------|
| **Visitor** | Browse public content (board, profiles, open listings) without posting |
| **Member (unverified)** | Signed up; completing onboarding or awaiting admin review |
| **Verified member** | Admin-approved; can post on board and create listings |
| **Host** | Verified member running a waffle or auction |
| **Seller** | Verified member with an active direct sale |
| **Admin** | Can approve/reject members; identified by `ADMIN_EMAILS` env or `is_admin` flag |

---

## 5. Scope: v1 vs v2

### v1 (current target)

| Area | Scope |
|------|-------|
| Auth | Email/password via Supabase Auth |
| Profiles | Username, bio, Facebook/Instagram (required for verification), payment handles |
| Verification | Manual admin review of social links before full access |
| Community board | Six post types; filters; create/view/delete own posts |
| Waffles | Create, claim spots, confirm donations off-platform, verifiable draw, AMOE |
| Auctions | Multi-lot events, bidding, hard close or auto-extend, payment windows |
| Direct sales | Fixed-price listings, buyer claim, off-platform payment |
| Reputation | Flags tied to transactions; payment proof uploads; dispute notes |
| Explore | Unified feed of recent activity across board + listings |
| Content policy | Signature verification fields on listings; prohibited-item rules (TBD enforcement UI) |

### v2 (deferred)

| Area | Scope |
|------|-------|
| Thank-you tokens | Earned from donations; community recognition |
| Purchased tokens | ~$1 each |
| Auction host fees | 1 token to host an auction (replaces free hosting) |
| Token wallet | Balance, queue, accept/gift mechanics |
| Donation pool | Platform-level token economics |

**Note:** `auctions.host_fee_paid` exists in schema and defaults to `true` in v1 as a forward-compatible hook.

---

## 6. Feature Specifications

### 6.1 Authentication

**Routes:** `/signup`, `/login`, `/auth/callback`

**Behavior:**

- Email + password signup (minimum 8 characters)
- Optional Supabase email confirmation (recommended disabled for local dev)
- Email redirect uses `NEXT_PUBLIC_SITE_URL` + `/auth/callback`
- Session managed via Supabase SSR cookies + middleware
- Sign-out clears session and returns to home

**Post-login routing:**

| Profile state | Redirect |
|---------------|----------|
| Missing socials or incomplete/rejected | `/onboarding` |
| Pending admin review | `/pending` |
| Approved + socials present | `/profile/[username]` or `/` |

---

### 6.2 Onboarding & Member Verification

**Routes:** `/onboarding`, `/pending`, `/admin/verifications`

**Onboarding fields:**

| Field | Required | Notes |
|-------|----------|-------|
| Username | Yes | 3–30 chars, `[a-zA-Z0-9_]` |
| Display name | No | |
| Bio | No | |
| Facebook handle | One of FB/IG | URL or handle |
| Instagram handle | One of FB/IG | |
| Venmo / PayPal / Cash App | No | Shown on public profile |
| Referred by | No | Helps admin prioritize; not required |

**Verification workflow:**

```
signup → onboarding (submit) → pending → admin approve/reject
                                              ↓
                                    approved → welcome email → full access
                                    rejected → back to onboarding with reason
```

**Verification states:** `incomplete` → `pending` → `approved` | `rejected`

**Rules:**

- Members can only move themselves to `pending` from `incomplete` or `rejected`
- Only service role (admin actions) can set `approved`, `rejected`, `verified_at`, `is_admin`
- Approval email sends **before** DB status update — if email fails, member stays pending
- Admin can resend welcome email to already-approved members

**Admin access:**

- `ADMIN_EMAILS` comma-separated list in env, **or**
- `profiles.is_admin = true` in database

**Welcome email:** Gmail SMTP (`GMAIL_USER`, `GMAIL_APP_PASSWORD`)

---

### 6.3 Profiles

**Routes:** `/profile/[username]`, `/settings`

**Public profile displays:**

- Username, display name, bio, avatar (future)
- Facebook and Instagram links
- Venmo, PayPal, Cash App handles for off-platform payment

**Access gate:** `isVerifiedMember()` = `verification_status === 'approved'` AND at least one social handle present.

Verified members can:

- Create board posts
- Create waffles, auctions, and sales (when UI ships)
- Bid, claim spots, flag users

---

### 6.4 Community Board

**Routes:** `/board`, `/board/new`, `/board/[id]`

**Purpose:** Single feed for community conversation **and** marketplace advertising — not a separate ads section.

**Post types:**

| Type | Purpose | Links to listing |
|------|---------|------------------|
| Discussion | General chat, questions | No |
| Wants / ISO | Looking for specific items | No |
| Showcase | Collection pickups, flex posts | No |
| For Sale | Advertise a direct sale | Yes (when sales ship) |
| Auction | Promote an active auction | Yes (when auctions ship) |
| Waffle | Promote a waffle/taco | Yes (when waffles ship) |

**Create post:**

- Requires verified member
- Title: 3–120 characters
- Body: up to 5,000 characters
- Authors can delete own posts

**Feed:**

- Filterable by post type
- Listing promos visually distinguished (amber badge)
- Sorted by `created_at` descending

**Future:** When creating a For Sale / Auction / Waffle post, auto-link `linked_listing_kind` + `linked_listing_id` to the active listing record.

---

### 6.5 Waffles (Raffles / Tacos)

**Route:** `/waffles` (+ detail/create routes TBD)

**Concept:** Donation-based giveaway. Host sets donation amount per spot; members claim numbered spots; donations confirmed off-platform; verifiable random draw selects winner.

**Language:** Always "donation" / "thank-you" — never "purchase a spot."

**Host flow:**

1. Create waffle (title, description, image, donation per spot, total spots, optional end time)
2. Publish (`draft` → `open`) — triggers `seed_waffle_spots()` to create numbered spots
3. Monitor spot claims and payment confirmations
4. Close entries (`open` → `closed`)
5. Run verifiable draw (`closed` → `drawn`) — stores `draw_seed`, `draw_hash`, `winning_spot_id`
6. Share result publicly

**Participant flow:**

1. Browse open waffles
2. Claim available spot number
3. Donate off-platform using host's profile handles
4. Mark payment sent / host confirms (`pending_payment` → `paid`)
5. View draw result

**AMOE (Alternate Method of Entry):**

- Free entry path required for legal compliance
- `amoe_enabled` defaults true
- Default instructions: email host for free thank-you entry
- AMOE spots use status `amoe` — included in draw pool

**Verifiable draw:**

- Pre-commit: publish hash of draw seed before draw
- Post-draw: reveal seed; anyone can verify hash → seed → winning spot

**Statuses:**

- Waffle: `draft` | `open` | `closed` | `drawn` | `cancelled`
- Spot: `available` | `claimed` | `pending_payment` | `paid` | `amoe`

**Cost:** Free to host in v1.

---

### 6.6 Auctions

**Route:** `/auctions` (+ detail/create routes TBD)

**Concept:** Multi-lot auction events. One auction contains many lots; each lot has independent bidding.

**Host flow:**

1. Create auction (title, description, schedule, close rules, payment window)
2. Add lots (title, images, condition, grade, cert, signature fields, starting bid, reserve, increment)
3. Schedule or go live
4. Monitor bids; lots close per auction rules
5. Winners pay off-platform within payment window
6. Host confirms payment; mark lots sold

**Bidder flow:**

1. Browse live auctions
2. Place bids on lots (must exceed current bid + increment)
3. Win lot → pay seller off-platform within window
4. Upload payment proof if disputed

**Close types:**

| Type | Behavior |
|------|----------|
| Hard | Auction ends at `ends_at` |
| Auto-extend | Bid in last N minutes extends end by M minutes |

**Defaults:** 3-minute extend window, 3-minute extension, 48-hour payment window.

**Signature listings:** If `has_signature = true` and `signature_verified = true`, auth company + cert number required (DB constraint).

**Cost:** Free to host in v1. Token fee deferred to v2 (`host_fee_paid` hook in schema).

**Statuses:**

- Auction: `draft` | `scheduled` | `live` | `ended` | `cancelled`
- Lot: `pending` | `live` | `sold` | `unsold` | `cancelled`

---

### 6.7 Direct Sales

**Route:** `/sales` (+ detail/create routes TBD)

**Concept:** Fixed-price listings. Seller lists item; buyer claims; payment off-platform.

**Seller flow:**

1. Create listing (title, description, image, price, condition/grade/cert/signature fields)
2. Listing goes active
3. Buyer claims → status `pending_payment`
4. Buyer pays off-platform → seller confirms → `sold`

**Buyer flow:**

1. Browse active sales
2. Claim item (first-come or seller discretion — TBD in UI)
3. Pay via seller's profile handles within payment window (default 48 hours)
4. Flag if payment dispute arises

**Statuses:** `active` | `pending_payment` | `sold` | `cancelled`

**Cost:** Free in v1.

---

### 6.8 Reputation & Flagging

**Purpose:** Lightweight trust layer when off-platform payments go wrong.

**Who can flag:** Any authenticated user (not themselves)

**Flag fields:**

- `flagged_user_id` — who is being flagged
- `flagger_id` — who filed
- `transaction_kind` — `waffle` | `auction_lot` | `sale`
- `transaction_id` — reference to the transaction
- `reason` — free text
- `payment_proof_url` — optional upload
- `dispute_notes` — back-and-forth between parties

**Statuses:** `active` | `disputed` | `resolved` | `dismissed`

**Visibility:** Flags are publicly viewable (transparency over hidden moderation in v1).

**Future:** Aggregate flag counts on profiles; admin moderation queue.

---

### 6.9 Explore

**Route:** `/explore`

**Purpose:** Unified discovery page combining:

- Recent board posts (especially listing promos)
- Open waffles
- Live auctions
- Active sales

**Status:** Placeholder — not yet implemented.

---

### 6.10 Content Policy (v1)

**In schema today:**

- Signature fields on auction lots and sales with verification constraints
- Grade, cert number, condition notes for collectibles metadata

**Planned (enforcement TBD):**

- Prohibited items list (weapons, counterfeits, etc.)
- Required disclosure for high-value signatures
- Admin takedown capability

---

## 7. User Flows

### New member

```mermaid
flowchart TD
    A[Visit site] --> B[Sign up]
    B --> C[Onboarding]
    C --> D{Submit profile}
    D --> E[Pending page]
    E --> F{Admin review}
    F -->|Approve| G[Welcome email]
    G --> H[Full access]
    F -->|Reject| I[Onboarding with reason]
    I --> C
    H --> J[Board / Waffles / Auctions / Sales]
```

### Host a waffle

```mermaid
flowchart TD
    A[Create waffle draft] --> B[Set spots + donation amount]
    B --> C[Publish open]
    C --> D[Spots seeded]
    D --> E[Members claim spots]
    E --> F[Off-platform donations]
    F --> G[Host confirms payments]
    G --> H[Close entries]
    H --> I[Verifiable draw]
    I --> J[Public result]
```

### Off-platform payment (all transaction types)

```mermaid
sequenceDiagram
    participant Buyer
    participant Platform
    participant Seller

    Buyer->>Platform: Win bid / claim spot / buy item
    Platform->>Buyer: Show seller payment handles
    Buyer->>Seller: Pay via Venmo/PayPal/CashApp
    Buyer->>Platform: Mark payment sent
    Seller->>Platform: Confirm received
    Note over Buyer,Seller: If dispute → flag with proof
```

---

## 8. Data Model

### Core tables

| Table | Purpose |
|-------|---------|
| `profiles` | User identity, socials, payment handles, verification |
| `board_posts` | Community feed + listing promos |
| `waffles` | Giveaway events |
| `waffle_spots` | Numbered spots per waffle |
| `auctions` | Multi-lot auction events |
| `auction_lots` | Individual items in an auction |
| `auction_bids` | Bid history per lot |
| `sales` | Fixed-price listings |
| `flags` | Reputation flags on transactions |

### Key enums

- `verification_status`: incomplete, pending, approved, rejected
- `post_type`: discussion, wants, showcase, for_sale, auction, waffle
- `waffle_status`, `waffle_spot_status`, `auction_status`, `auction_lot_status`, `sale_status`, `flag_status`

### Storage

- Bucket: `listing-images` (public read; users upload to `{user_id}/...`)

### Database functions

- `handle_new_user()` — auto-create profile on signup
- `seed_waffle_spots(waffle_id)` — create numbered spots when waffle opens
- `profiles_protect_verification()` — prevent self-approval

Migrations:

- `supabase/migrations/20250618163000_initial_schema.sql`
- `supabase/migrations/20250618170000_member_verification.sql`

---

## 9. Access Control

**Row Level Security (RLS)** enabled on all public tables.

| Resource | Read | Write |
|----------|------|-------|
| Profiles | Public | Owner only (verification fields protected by trigger) |
| Board posts | Public | Author create/update/delete |
| Waffles | Public (non-draft) | Host |
| Waffle spots | Public | Claimant or host |
| Auctions | Public (non-draft) | Host |
| Auction lots | Public | Auction host |
| Auction bids | Public | Bidder insert |
| Sales | Public (non-cancelled) | Seller |
| Flags | Public | Flagger create; involved parties update |
| Storage | Public read | Owner folder upload |

**App-level gates:**

- Board posting: verified member
- Listing creation: verified member (when UI ships)
- Admin actions: service role client + admin check

---

## 10. Technical Architecture

### Stack

| Layer | Choice |
|-------|--------|
| Frontend | Next.js 16 (App Router), React 19, Tailwind CSS 4 |
| Backend | Next.js Server Actions, Supabase Postgres |
| Auth | Supabase Auth (email/password) |
| Database | Supabase Postgres + RLS |
| Storage | Supabase Storage |
| Email | Gmail SMTP via nodemailer |
| Hosting | Vercel (planned) |

### Environment variables

| Variable | Purpose |
|----------|---------|
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase project URL (no trailing slash) |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Public anon key |
| `NEXT_PUBLIC_SITE_URL` | Canonical site URL for auth redirects |
| `SUPABASE_SERVICE_ROLE_KEY` | Admin operations (verification) |
| `ADMIN_EMAILS` | Comma-separated admin email allowlist |
| `GMAIL_USER` | SMTP sender |
| `GMAIL_APP_PASSWORD` | Gmail app password |

### Route map

| Route | Status |
|-------|--------|
| `/` | Home — feature overview |
| `/signup`, `/login` | Auth |
| `/onboarding`, `/pending` | Profile + verification |
| `/profile/[username]`, `/settings` | Profiles |
| `/admin/verifications` | Admin review |
| `/board`, `/board/new`, `/board/[id]` | Community board |
| `/explore` | Placeholder |
| `/waffles`, `/auctions`, `/sales` | Placeholder |

### Project structure

```text
src/
  app/                 Routes + server actions
  components/          UI components
  lib/
    auth/              Session, profile helpers, admin client
    board/             Queries, constants
    email/             Approval email
    supabase/          Client, server, middleware, env
  types/database.ts    Hand-written DB types
supabase/migrations/   SQL migrations
docs/SPEC.md           This document
```

---

## 11. Implementation Status

| Feature | Schema | UI | Notes |
|---------|--------|-----|-------|
| Auth (signup/login/logout) | ✅ | ✅ | |
| Onboarding | ✅ | ✅ | |
| Manual verification | ✅ | ✅ | Approval + rejection emails; 30-day reapply cooldown |
| Public profiles | ✅ | ✅ | |
| Settings | ✅ | ✅ | |
| Community board | ✅ | ✅ | Listing linking via dropdown; "Post to board" on listing pages |
| Admin post moderation | ✅ | ✅ | Pause (author-fixable) or remove; /admin/posts page |
| Explore | ✅ | ✅ | Unified feed: board + waffles + auctions + sales |
| Waffles | ✅ | ✅ | Create, claim spots, draw, AMOE |
| Auctions | ✅ | ✅ | Multi-lot, bidding, auto-extend; realtime bid updates |
| Direct sales | ✅ | ✅ | Create, claim, confirm; first-click-wins |
| Flagging | ✅ | ✅ | Create, dispute, resolve; public visibility |
| Image uploads | ✅ | ✅ | Supabase Storage; inline preview |
| Content policy enforcement | Partial | 🔲 | Signature constraints in DB; no admin takedown for listings yet |

**Legend:** ✅ Done · 🔲 Not started · Partial = schema/hooks only

---

## 12. Suggested Build Order (remaining v1)

1. **Waffles** — highest community pull; proves off-platform payment + verifiable draw
2. **Direct sales** — simplest transaction type; pairs with board For Sale promos
3. **Auctions** — most complex; bidding realtime, close rules, lot management
4. **Board listing links** — wire promo posts to live listing records
5. **Explore** — unified discovery feed
6. **Flagging UI** — dispute flow on completed transactions
7. **Image uploads** — listing photos via Supabase Storage

---

## 13. Success Metrics (v1)

Qualitative targets for initial launch with a single community:

- Admin can verify 10+ members without manual DB edits
- One waffle runs end-to-end (claim → pay → draw → result shared)
- One auction completes with multiple lots and off-platform settlement
- Board has daily posts mixing discussion and listing promos
- At least one flag/dispute resolved transparently

---

## 14. Open Questions

- **Buyer claim model for direct sales:** First click wins vs seller approves buyer?
- **Bid retraction:** Allowed before lot closes?
- **Reserve price visibility:** Hidden from bidders or disclosed?
- **Admin moderation:** Beyond verification — who can remove posts/listings?
- **Email on rejection:** Send email when admin rejects, or in-app only?
- **Category taxonomy:** Comics-only tags now or generic collectibles from start?
- **Realtime:** Supabase Realtime for live auction bids in v1 or polling first?

---

## 15. Legal & Compliance Notes

- Waffles use **donation language** and include **AMOE** free entry path
- Platform does **not** process payments in v1 — reduces money-transmitter exposure
- Users responsible for compliance with local raffle/lottery laws
- Signature verification fields support authentication claims but do not guarantee authenticity
- Content policy and prohibited items enforcement still needed before public launch

---

*This spec reflects the codebase and product decisions as of the initial GitHub push. Update this document as features ship.*
