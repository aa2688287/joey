# GoShorty website

Original frontend implementation for **goshortyy.netlify.app**. This project is independently written for GoShorty; it does not copy code from another website.

## Pages
- `index.html` — branded homepage and vehicle-registration entry
- `quote.html` — driver, vehicle and cover selection form
- `sign-in.html` — customer sign-in
- `dashboard.html` — active and expired policy overview
- `documents.html` — policy details
- `profile.html` — read-only profile and password reset
- `set-password/index.html` — create/update customer password
- `auth/callback/index.html` — Supabase email callback

## Hosting
GitHub Pages: deploy from branch `main`, folder `/ (root)`.

The production site is hosted at `https://goshortyy.netlify.app`. No GitHub Pages `CNAME` file is used. Keep frontend URL configuration pointed at this Netlify address.

## Supabase configuration
The existing GoShorty Supabase project is referenced in `assets/js/config.js`. Add the project's **publishable/anon key** to `SUPABASE_ANON_KEY`. Never put a service-role key, Stripe secret key, or Resend API key in frontend files.

Required Supabase Auth redirect URLs should include:
- `https://goshortyy.netlify.app/auth/callback/`
- `https://goshortyy.netlify.app/set-password/`

The frontend calls the existing Edge Functions:
- `create-checkout-session`
- `customer-sign-in`

The exact request/response contract and database column names must match the already-deployed GoShorty functions and schema. Test checkout and customer sign-in before accepting live customers.

## Prices currently shown
- Daily: £30
- Weekly: £70
- Monthly: £120

All options are labelled fully comprehensive. Actual cover remains subject to the insurer's eligibility rules and policy documents.

## Backups
Download or clone this repository regularly. GitHub commits provide version history, but keep an independent ZIP backup as well.
