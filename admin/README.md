# Helpi Admin Portal

Next.js portal for community operations. It is organized around the work Helpi supports: requests by group and amount, people and account access, NGO/community partners, safety reports and administrator audit history.

The admin portal is installable as a PWA on supported browsers. Sign in on your phone, open the side menu, and tap **Install Helpi Admin**. Android opens its install prompt; on iPhone, follow the Share → Add to Home Screen instructions. The menu item disappears once the browser reports that the app is installed or it is opened in standalone mode. The service worker only caches versioned static assets and icons; it does not cache admin pages, session data, or API responses.

## Run locally

1. Start the API and database using `backend/README.md`.
2. Set `NEXT_PUBLIC_API_URL` to the API origin and `/api` prefix (for example `http://localhost:3000/api`).
3. Install packages with `npm install` and run `npm run dev`.
4. Sign in at `/admin` with the active, email-verified system-owner account. The portal uses the dedicated `/api/auth/admin/login` route, rejects member accounts, and requires the owner's private authenticator code.

For the system owner's first administrator account only, generate a private seed from the repository root with `node backend/scripts/generate-admin-totp-seed.mjs`. Set it as API-only `ADMIN_BOOTSTRAP_TOTP_SECRET` in Vercel. To scan it, run `node scripts/create-admin-authenticator-qr.mjs` from the `backend` folder, paste the same seed into the prompt, and scan the QR saved on your computer. This local tool does not send the seed or QR to the website. The owner's seed is stored on the admin account separately from each member's MFA secret. Apply database migrations, open `/admin/setup`, and enter the current six-digit code from the authenticator. Setup checks availability and hides registration once an admin exists; the API rejects subsequent bootstrap attempts and never promotes a member. Remove the seed from the API environment and redeploy after setup. Do not expose it in this Next.js app or any `NEXT_PUBLIC_*` variable.

For Vercel, the repository-root `vercel.json` routes the NestJS API under `/api` and serves this Next.js project from a single deployment. The public site includes `/` (landing page), `/about/`, `/what-we-do/`, and `/get-the-app/`; the Flutter community PWA is `/community/`, and the administrator website is `/admin` (login is role-checked by the API and is not linked from the public pages). Android downloads use `/downloads/Helpi-Android.apk`; non-Android devices open the community PWA. Use one Vercel project with the repository root as its root directory and **Services** as its framework preset. Set `NEXT_PUBLIC_API_URL` to the Vercel production domain plus `/api`.

The access token is kept in the browser's session storage and cleared when the admin signs out or the session ends. Serve the portal and API over HTTPS outside local development, and restrict CORS to the portal origin.

## Portal workspaces

- **Dashboard:** current account and request counts, open reports, organizations and request groups.
- **Requests:** published support requests, filtered by category and searchable by group/location/public label.
- **People:** searchable accounts with status and group; admins can suspend or reactivate accounts. Pending accounts cannot be activated from this workspace.
- **Organizations:** registered NGOs and community partners.
- **Safety reports:** open and in-review reports; resolution and dismissal actions are audit logged.
- **Messages:** administrators can contact active members and send safety notices. Existing chat text remains hidden until the administrator enters a specific review reason; each review and message is recorded with its reason, target, IP, and time.
- **Audit trail:** recent admin changes, member contact, safety notices, and conversation review records with their metadata.

Conversation review is a limited safety tool for member reports, safeguarding concerns, or other documented concerns. Helpi informs community members that authorized administrators may review messages for those purposes. Review access is logged; routine browsing of private conversations is not an appropriate use of this workspace.

The portal does not review financial need, ask for a request reason, verify payment, or track transfers.
