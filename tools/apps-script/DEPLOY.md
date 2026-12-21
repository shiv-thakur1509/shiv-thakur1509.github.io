# Deploy the enquiry form script

The website sends every enquiry to a Google Apps Script web app, which saves it to a Google Sheet.
The old site sent a "secret" that anyone could read in the page code, so it gave no protection.
The new script checks everything on Google's side instead.

## Steps (about 5 minutes)

1. Open the Google Sheet where leads arrive. Go to **Extensions → Apps Script**.
   (If you open script.google.com directly, open the project that belongs to that sheet.)
2. Select all the old code in `Code.gs`, delete it, and paste the whole of `tools/apps-script/Code.gs` from this repo.
3. Optional: at the top, set `NOTIFY_EMAIL = 'you@example.com'` to get an email for every lead.
4. Click **Save** (disk icon).
5. Click **Deploy → Manage deployments**. Select the current web app deployment, click the **pencil (Edit)**,
   set **Version: New version**, then click **Deploy**.
   - Keep **Execute as: Me** and **Who has access: Anyone**.
   - Editing the existing deployment keeps the **same URL**, so the website needs no change.
   - If you make a *new* deployment instead, the URL changes. Then send the new URL so `leadEndpoint` in
     `index.html` can be updated. Keep the old deployment live until the site is updated.
6. Google may ask you to authorise the script again (it now uses CacheService and LockService). Allow it.

## Test it

1. Open the website on your phone, fill the enquiry form with your own name and number, and send it.
2. A new row should appear in the **Leads** tab within a few seconds.
3. Send 4 enquiries with the same phone number within an hour: the 4th one should show the
   "send it on WhatsApp" message. That is the rate limit working.
4. Put `=1+1` as the business name: the sheet should show the text `=1+1`, not `2`.

## Settings you can change at the top of Code.gs

| Setting | Default | Meaning |
|---|---|---|
| `PER_CONTACT_LIMIT` / `PER_CONTACT_WINDOW` | 3 per hour | Max enquiries from one phone or email |
| `GLOBAL_PER_MINUTE` | 20 | Max enquiries from everyone in one minute |
| `SHEET_NAME` | `Leads` | Tab the rows go into (created if missing) |

The columns A–P keep the same order Tropical Buddy OS reads (`Leads!A2:P`), so website enquiries keep arriving in the OS.
Business type, city, budget and audit details are also written into the message column (H), so the OS shows them in the lead notes and Client Needs.
QR code scans from `/q/` go to a new **Scans** tab (time, code, device only — no IP, no personal data).
