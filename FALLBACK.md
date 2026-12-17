# If the site or the internet is down

Blood requests do not wait for a website. This page is for the organizer on the worst day. Print it.

## Prepare now (once, and every month)
1. Download the donor list as a CSV (admin dashboard, bottom of the list) and keep it on **a phone or laptop that works without internet**. Keep it private.
2. Save **WhatsApp broadcast lists** or a spreadsheet filter per blood group.
3. Write down who can reach the hospital blood bank by phone, and who can approve a request.
4. Keep this message ready to paste:

> Hello, this is Trincomalee Blood Donors. URGENT: [number] units of [blood group] blood needed at [hospital] by [time]. If you can donate, please call [name] on [phone number] now. Thank you.

## When the website is down
1. Open the saved CSV. Filter **Status = Ready now** and the **Blood group** that is needed.
2. Send the message above to those donors on WhatsApp, a few at a time. Do not message the same person twice in one day.
3. Ask donors to **phone** the contact person. The reply page will not work.
4. Keep a paper or spreadsheet list: name, time messaged, answer.
5. When the site is back, sign in and **Record donation** for everyone who gave blood, so their 4 month wait starts and they are not asked too early.

## When only WhatsApp is down
Use normal phone calls to the donors on the CSV who are ready now. The request page still shows who is ready, so work down that list.

## When the admin cannot sign in
- Forgot the password: on a computer with the project, run `npm run admin:create` with the same email. It sets a new password.
- Locked out after too many tries: wait 15 minutes.
- Suspect someone else knows the password: run the same command to set a new one right away. All current sign-ins end within 7 days at most; changing the `AUTH_SECRET` in Netlify and redeploying ends them immediately.

## After any problem
Write down what happened, what you did, and how long it took. Fix the top cause before the next incident.
