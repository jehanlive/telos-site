# Google Calendar booking setup

This endpoint makes the quote calendar use live Google Calendar availability. Any existing event blocks that entire date, and successful requests create an all-day provisional booking. Saturdays and Sundays remain bookable when they contain no events. Today and the following four calendar days are blocked, giving every booking at least five calendar days' notice.

## Deploy

1. Open [Google Apps Script](https://script.google.com/) while signed into the Google account that owns the booking calendar.
2. Create a new project named `Telos booking calendar`.
3. Replace the default editor contents with `Code.gs` from this directory.
4. In **Project settings**, set the time zone to `Europe/London`.
5. Choose **Deploy → New deployment → Web app**.
6. Set **Execute as** to `Me` and **Who has access** to `Anyone`.
7. Authorise calendar access, deploy, and copy the URL ending in `/exec`.
8. In `quote.html`, replace `REPLACE_WITH_YOUR_GOOGLE_APPS_SCRIPT_WEB_APP_URL` with that URL.

The script uses your primary calendar by default. To use a dedicated calendar, copy its calendar ID from Google Calendar's **Settings and sharing → Integrate calendar**, then replace `primary` in `BOOKING_CALENDAR_ID` before deploying.

After editing the Apps Script later, create a new deployment version so the live endpoint receives the update.
