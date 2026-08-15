# Gemstone Membership — Direct GitHub Pages + Supabase

This version does NOT require npm, Vite, Node.js, or a local computer.

## 1. Upload to GitHub
Create a new GitHub repository and upload:
- index.html
- styles.css
- app.js
- config.js
- supabase-schema.sql

## 2. Set up Supabase
Open your Supabase project -> SQL Editor.
Paste all of `supabase-schema.sql` and Run.

## 3. Connect the website to Supabase
In Supabase, copy:
- Project URL
- Publishable key (or legacy anon key)

Open `config.js` in GitHub and replace the two placeholder values.

IMPORTANT: Never put a Supabase secret/service-role key in config.js.

## 4. Turn on GitHub Pages
GitHub repository -> Settings -> Pages.
Under Build and deployment:
- Source: Deploy from a branch
- Branch: main
- Folder: / (root)
Save.

GitHub will show your live website URL.

## Registration fields
- Name
- Mobile Number
- Email
- Password

## Website menu
Home | Gemstone | FAQ | Account

## Membership
The SQL includes 11 example Gemstones. Edit them in Supabase Table Editor later.

Each has:
- Required points
- Daily points
- Expiration days

A logged-in user can collect once per Manila calendar day.

## Wallet
This version records deposit and withdrawal REQUESTS.
It intentionally does not move real money.
Before using real deposits/withdrawals, connect a proper payment/payout provider and admin approval workflow.
