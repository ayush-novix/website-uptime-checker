# Website Uptime Checker

A full-stack web app to monitor website uptime, check SSL certificates, and receive automatic downtime email alerts.

**Live Demo:** https://website-uptime-checker-blush.vercel.app/

## Features
- **Real-Time Uptime Check:** Instantly see if a site is UP or DOWN with HTTP status code and response time (ms).
- **SSL & Security Check:** Verifies HTTPS usage, certificate validity, issuer, expiry date, and days remaining with color-coded badges.
- **Recent Check History:** Displays the latest 15 checks with total UP/DOWN counts and SSL status icons.
- **Monitor & Get Alerts:** Add a website URL and email address to get automatic downtime alerts via Resend API.
- **Automated 5-Minute Checks:** Powered by Supabase `pg_cron` and `pg_net` calling an Edge Function every 5 minutes.

## Tech Stack
- **Frontend:** React, TypeScript, Tailwind CSS, Vite
- **Backend & Database:** Supabase (PostgreSQL, Edge Functions, `pg_cron`, Vault)
- **Email Alerts:** Resend API
- **Deployment:** Vercel

## How to Use
1. Open the [live app](https://website-uptime-checker-blush.vercel.app/).
2. Enter any domain (e.g., `github.com`) and click **Check** to view uptime and SSL details.
3. Use **Monitor & Get Alerts** to enter a URL and your email for automatic downtime notifications.
