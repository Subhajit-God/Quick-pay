# Quick UPI Pay — Version 2.0

A mobile-first static PWA for creating UPI payment requests. It does **not** process or verify payments.

## Features
- Editable UPI ID profile (not hard-coded or locked).
- Generate `upi://pay` links and QR codes.
- Download QR as PNG, share request, copy UPI link.
- Locally saved request history with search and date filters.
- Favourite amount shortcuts and management.
- Printable request receipt with a prominent **NOT PROOF OF PAYMENT** warning.
- Dark mode and custom display name, tagline and accent colour.
- JSON export of locally stored request history.
- Installable PWA with a basic offline app shell.

## Run locally
Use a local web server (service workers require HTTPS or localhost):
```bash
python -m http.server 8000
```
Open `http://localhost:8000`.

## Deploy
Upload all files to a static HTTPS host such as GitHub Pages or Netlify. Keep the file structure unchanged.

## Important security notes
- The app only creates a UPI intent URI and QR code. It does not communicate with banks or UPI payment networks.
- A QR scan or opening a UPI app does not mean a payment succeeded.
- History entries mean **request created**, not payment received.
- Verify incoming payments independently in your official bank/UPI app before treating an order as paid.
- Never enter a UPI PIN, OTP, bank password or card credentials into this app.
- The UPI ID is editable in Settings. Check it carefully; this app cannot verify ownership or validity.
- Data is stored in browser local storage. Clearing browser data may delete it. Avoid using shared/public devices.
- QR code generation uses the QRCode.js CDN; the first QR generation requires internet access to load that library.

## Files
- `index.html` — app interface
- `styles.css` — responsive styling and print layout
- `app.js` — request, history, settings and QR logic
- `manifest.json` — PWA metadata
- `sw.js` — offline app-shell cache
- `icon.svg` — app icon
