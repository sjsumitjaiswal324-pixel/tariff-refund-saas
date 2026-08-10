# TariffRecover — Trade Compliance & Refund Tracking SaaS

A multi-tenant SaaS starter for customs brokers to manage importer clients,
customs entries, and duty-refund claims (drawback, Section 301 exclusions,
ADCVD refunds, protests). Built with Next.js 14, Prisma/Postgres, NextAuth,
and Stripe subscription billing.

## What's already built
- **Multi-tenancy**: every brokerage firm is a `Tenant`; all data is scoped
  to `tenantId` on every query — one firm can never see another's data.
- **Staff auth**: email/password signup & login. Registering creates a new
  Tenant + the first OWNER user.
- **Client portal**: a *separate* login (`/portal/login`) for importer
  clients, scoped to exactly one `ImporterClient` — they see only their own
  entries and claims, read-only. Staff grant access from the client's row
  on the Clients page; revoking it is one click.
- **Deadline intelligence**: every entry gets an estimated refund-filing
  deadline the moment it's created (see `lib/deadlines.ts`). Entries
  approaching that window with no claim yet filed surface automatically
  on the dashboard's "at risk" widget. This is an estimate, not legal
  advice — it's there so nothing gets missed, not to replace counsel.
- **Document vault**: upload files (CBP forms, invoices, correspondence)
  directly onto an entry or a claim; download/delete are tenant-scoped.
  Ships with local-disk storage for development — see the note in
  `lib/storage.ts` before deploying (short version: swap it for S3 or
  Vercel Blob, one file to change).
- **Core workflow**: Importer Clients → Customs Entries → Refund Claims,
  each with a detail page, status tracking, and search + CSV export on
  every list.
- **Billing**: Stripe Checkout for 3 subscription tiers + a webhook that
  syncs subscription status back onto the tenant.

## Turn this into a live product — step by step

### 1. Install dependencies
```bash
npm install
```

### 2. Create a Postgres database
Easiest options (both have free tiers):
- [Neon](https://neon.tech) — click "Create Project", copy the connection string.
- [Supabase](https://supabase.com) — new project → Settings → Database → Connection string.

### 3. Set up environment variables
```bash
cp .env.example .env
```
Fill in `DATABASE_URL` with your connection string from step 2.
Generate `NEXTAUTH_SECRET` with:
```bash
openssl rand -base64 32
```

### 4. Push the database schema
```bash
npm run db:push
```
This creates all the tables (Tenant, User, PortalUser, ImporterClient,
Entry, RefundClaim, Document).

### 5. Run it locally
```bash
npm run dev
```
Visit http://localhost:3000, click "Start free trial", and create your
first brokerage account. You'll land in the dashboard. Uploaded documents
are written to a local `storage/` folder (gitignored) — that's fine for
development, see step 6a before you deploy.

### 5a. Try the client portal
From the Clients page, click **Manage** next to any client, fill in a
name/email/temp password, and click **Grant access**. Share the printed
credentials with your client — they sign in at `/portal/login` and see
only their own entries and claims.

### 6. Set up Stripe billing (skip this until you're ready to charge people)
1. Create a [Stripe account](https://dashboard.stripe.com/register).
2. In **Product catalog**, create 3 products (Starter/Pro/Agency) each
   with a recurring monthly Price. Copy each Price ID (`price_...`).
3. Paste the Price IDs into `.env` (both the server and `NEXT_PUBLIC_`
   versions — see `.env.example`).
4. Copy your **Secret key** from Developers → API keys into `STRIPE_SECRET_KEY`.
5. For webhooks locally, install the [Stripe CLI](https://stripe.com/docs/stripe-cli)
   and run:
   ```bash
   stripe listen --forward-to localhost:3000/api/stripe/webhook
   ```
   Copy the `whsec_...` it prints into `STRIPE_WEBHOOK_SECRET`.

### 6a. Before you deploy: swap document storage
`lib/storage.ts` currently writes uploaded files to local disk. That only
works for local development — Vercel (and most serverless hosts) have a
read-only, ephemeral filesystem, so uploads would vanish. Swap the three
functions in that file for `@vercel/blob` or `@aws-sdk/client-s3` calls;
every route imports from that one file, so nothing else needs to change.

### 7. Deploy
The fastest path is [Vercel](https://vercel.com) (built by the Next.js team):
1. Push this folder to a GitHub repo.
2. Import the repo in Vercel.
3. Add all the same environment variables from your `.env` in the
   Vercel project settings.
4. Deploy. Vercel gives you a live URL immediately.
5. Update `NEXTAUTH_URL` and `NEXT_PUBLIC_APP_URL` to your real domain,
   and add a **live-mode** Stripe webhook endpoint pointing at
   `https://yourdomain.com/api/stripe/webhook`.

### 8. Buy a domain (optional but recommended)
Buy on Namecheap/Google Domains, then in Vercel: Project → Settings →
Domains → add it. Vercel handles SSL automatically.

## What you'll likely want to add next
- **CBP/ACE data import** — bulk-import entries via CSV instead of manual entry.
- **Email notifications** — notify staff (and portal clients) when a claim
  status changes; needs an email provider (Resend/SendGrid) wired into a
  new `lib/email.ts`.
- **Role-based permissions** — `Role` enum (OWNER/BROKER/STAFF) exists in
  the schema but isn't yet enforced in the UI/API; add checks where needed.
- **Self-serve portal invites** — access is currently granted by staff
  setting a temp password; a magic-link email invite would be smoother
  once you've wired up an email provider.
- **Rate limiting / audit log** — important once real client financial
  data is involved.

## Project structure
```
app/
  api/              → REST-style API routes (all tenant-scoped)
  dashboard/        → Authenticated staff app (list + detail pages)
  portal/           → Authenticated importer-client portal (read-only)
  login, register/  → Staff auth pages
lib/
  auth.ts           → NextAuth config (staff + portal providers)
  session.ts        → requireTenant() / requirePortalClient() guards
  deadlines.ts       → Refund-deadline estimation
  storage.ts          → Document storage (local disk in dev — see 6a)
  stripe.ts             → Stripe client + plan config
  prisma.ts               → Prisma client singleton
prisma/schema.prisma  → Full data model
```
