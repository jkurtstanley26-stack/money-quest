# Money Quest

A simple, private budget app for your phone. Everything is saved on the phone only.

- PIN lock with Face ID (iPhone) or fingerprint (Android)
- Home shows the one bill that needs attention first
- Bills as quests with XP, levels and an on-time streak
- Add a bill from a screenshot: the biller, amount, due date and account number are read on the phone
- Bank and e-wallet cards that flip to show the balance (typed in by you)
- Goals with a weekly amount to set aside
- Settings: delete wrong entries with undo, reminder days, time and tone, Calendar reminders, backup

## Run it
It is a static site. Host the folder on any HTTPS host (GitHub Pages, Netlify), open it in Safari on iPhone, then Share > Add to Home Screen.

The screenshot reader uses Tesseract.js (Apache-2.0), included in `reader/`.
