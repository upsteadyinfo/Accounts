# My Accounts Book: setup and user guide

Your own billing, dispatch and money software for **Android** and **Windows 11**. It **syncs automatically** between your devices whenever there is internet, and keeps working **offline**. It does not use or connect to any AI.

---

## 1. How it works (in one minute)

- Every entry (bill, payment, dispatch, expense) is **saved on the device first**, so the app is fast and works without internet.
- Each change is also put in an **outbox**. When there is internet, the outbox is **uploaded within seconds**, and changes from your other devices are **downloaded within seconds**.
- Entries made offline wait in the outbox, even if you close the app, and upload as soon as you're back online.
- If the same entry was edited on two devices, the **latest edit wins**.
- The online database is **your own free Firebase project** (Google's free app database). Only the mobile numbers you list can sign in, each with their own password, and everyone works in one shared book.

The header shows the sync status: **Synced**, **Syncing…**, **Offline · will sync**, or **Sync problem**. Tap it to see details.

---

## 2. What's in the folder

| File | What it does |
|---|---|
| `index.html` | The app: screens, billing, reports, storage on the device |
| `sync.js` | Automatic sync with your Firebase database |
| `firebase-config.js` | **The one file you edit**: your Firebase project's settings |
| `qr.js` | Makes the UPI "scan to pay" QR on bills (works offline) |
| `dmsans.woff` | The DM Sans typeface, built in so the app looks the same offline (free OFL licence, see `DMSans-OFL.txt`) |
| `pdf.js` | Makes the bill and statement PDFs on the device (no internet or outside service needed) |
| `sw.js` | Lets the app open and work without internet |
| `manifest.webmanifest`, `icon-*.png` | Makes it installable, with its name and icon |

---

## 3. One-time setup of your online database (Firebase, free, about 15 minutes)

Do this once, on a computer.

**a) Create the project**
1. Go to **console.firebase.google.com** and sign in with your Google account.
2. Click **Create a project** (or **Add project**). Give it a name, for example `my-accounts`. You can turn **Google Analytics** off. Click **Create**.
3. It runs on the free **Spark** plan. No card is needed, and the free limits are far above what one business uses in a day.

**b) Create the database**
1. In the left menu, open **Build → Firestore Database → Create database**.
2. For location, choose **asia-south1 (Mumbai)** (or the nearest to you). This can't be changed later.
3. Choose **Start in production mode**, then click **Create**.

**c) Lock the database to your two mobile numbers.** Open the **Rules** tab, delete everything there, and paste the rules below. **Replace the two example numbers with your two 10-digit mobile numbers** (keep `@mobile.login` after each). Then click **Publish**:

```
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /books/main/{document=**} {
      allow read, write: if request.auth != null
        && request.auth.token.email in [
          '9876543210@mobile.login',
          '9123456780@mobile.login'
        ];
    }
  }
}
```
To add a third person later, add another line like `'9000000000@mobile.login',` inside the brackets and publish again. To remove someone, delete their line.

**d) Create the two logins (mobile number + password, free, no SMS)**
1. Open **Build → Authentication → Get started**.
2. On the **Sign-in method** tab, click **Email/Password**, switch it **on** (the first switch only), and click **Save**. Without this, the app shows *"auth/operation-not-allowed"* or *"Sign-in is switched off"*.
3. On the **Users** tab, click **Add user** once for each person:
   - **Email:** the 10-digit mobile number followed by `@mobile.login`, for example `9876543210@mobile.login`
   - **Password:** at least 6 characters
4. Optional but recommended: in **Authentication → Settings → User actions**, untick **Enable create (sign-up)** so nobody else can create an account.

In the app, each person types only their **mobile number** and **password**. The app adds `@mobile.login` by itself. To change someone's password, delete that user on the Users tab and add them again with the same mobile number and a new password. Their data is not affected, because the book is shared.

**e) Copy your project settings into the app**
1. Click the **gear icon → Project settings → General**. Under **Your apps**, click the web icon **`</>`**. Give it a nickname (for example `accounts-app`) and click **Register app**. Leave "Firebase Hosting" unticked.
2. Firebase shows a block of code containing `firebaseConfig = { apiKey: "...", authDomain: "...", ... }`. Keep that page open.
3. Open `firebase-config.js` from this folder (on GitHub, open the file and click the ✏️ pencil to edit). Copy each value into the matching quotes: `apiKey`, `authDomain`, `projectId`, `storageBucket`, `messagingSenderId`, `appId`. Don't change the first line.
4. Save it (on GitHub: **Commit changes**).

These values are not passwords. It is normal for them to be visible. Your data is protected by your login and the rules from step c.

---

## 4. Put the app online (GitHub Pages, free)

1. Create a free account at **github.com**.
2. Click **New repository**. Name it `accounts`, choose **Public**, then click **Create**.
3. Click **uploading an existing file**. Drag in **all the files** from this folder (the files themselves, not the folder). Click **Commit changes**.
4. Open **Settings → Pages**. Under *Branch*, choose `main` and `/ (root)`, then click **Save**.
5. Wait 1–3 minutes and refresh. A box appears: **"Your site is live at https://yourname.github.io/accounts/"**. That's your app's address.

**Already uploaded the older version?** Upload all the new files again into the same repository. GitHub replaces the old ones. Then edit `firebase-config.js` as in step 3e.

---

## 5. Install and sign in on each device

**Windows 11 (Edge or Chrome):** open your app address. Click the **Install** icon at the right end of the address bar (or **⋯ → Apps → Install this site as an app**).

**Android (Chrome):** open your app address. Tap **⋮ → Install app** (or **Add to Home screen → Install**).

Then on each device: **More → Business, bill settings & backup → Sync**. Enter the **mobile number and password** from step 3d and tap **Sign in and sync**. You sign in only once per device. Both logins work in the **same shared book**: anything already on the device is uploaded, and everything entered by either person is downloaded. Each bill shows **who made it** and **who last edited it**.

---

## 6. First-time settings (5 minutes)

1. In **More → Business, bill settings & backup**, fill in your business name, address, phone, GSTIN (if registered), bank details and **UPI ID**. These sync to all your devices. With a UPI ID, every unpaid bill prints a **scan-to-pay QR code** for the exact balance.
2. Set **default days to pay** (for example 7) and **default GST %**.
3. **Give each device its own bill number prefix**, for example `INV-` on the computer and `M-` on the phone. Both devices can then make bills at the same time, even offline, without ever creating the same bill number.

Customers and products are saved automatically the first time you bill them. Next time, the price fills in by itself.

---

## 7. Daily use

| Task | Where |
|---|---|
| Make a bill | **Bills → + New bill**: customer, items, qty, rate, GST, discount, money received now, dispatch now or later |
| Print / PDF | Open the bill → **Print / Save PDF**. On Android choose *Save as PDF*, then share the PDF |
| Send bill on WhatsApp | Open the bill → **Send on WhatsApp**. The message is ready. You press send |
| Payment received | Open the bill → **Payment received** (part payments are fine) |
| Dispatch | **Dispatch** tab → **Dispatch**: date, courier/vehicle, tracking no. Can message the customer. Print a **dispatch note** |
| Expenses / other income | **Money → + Expense / + Other income** |
| Money dashboard | **Money**: in, out, net and average spend a day vs last month; **where the money went** by category (tap one to see its entries); daily spending chart; biggest expenses; split by UPI / cash / bank. Bill payments appear automatically |

### Sending a bill to a WhatsApp group (or anyone)
Open the bill → **Share PDF (WhatsApp / groups)**. Your phone's share menu opens with the bill as a PDF. Choose **WhatsApp**, then pick any **group** or person. On a Windows PC, the PDF is saved instead, unless your browser shows a share menu. Attach it in the WhatsApp group from WhatsApp Desktop or WhatsApp Web.
(**WhatsApp message** still sends a text summary straight to the customer's number.)

### Monthly statement for regular B2B customers
1. In **More → Customers**, open a customer and tick **Regular B2B customer: send a monthly statement**.
2. The statement day is set in **More → settings → Bill settings → Monthly statement day** (default 25).
3. From that day onwards, the Dashboard shows **"Monthly statements to send"**.
4. Open **Bills → Monthly statements**. The period is already set (for example 26 Oct – 25 Nov), and you can change it or pick *This month* / *Last month*.
5. For each customer, tap **Share PDF**. One PDF lists the **opening balance, every bill and payment in the period, the running balance, the total and the amount due**, with a **UPI pay QR** for that amount. Share it to the customer's WhatsApp group or chat. It is then marked **sent** for that period.

### Payment reminders (your 3-day rule)
- Overdue bills appear under **Bills → Remind today**, and an alert shows on the Dashboard.
- Tap **Send reminder**. The app **first asks: "Has this customer paid?"**
  - **Yes, they paid** → record the payment. No reminder is sent.
  - **No, send reminder** → a polite WhatsApp reminder opens, with your UPI ID.
- If the bill is still unpaid, it comes back to the list **3 days later**.

The app never sends anything by itself. You always press send.

---

## 8. Dashboard

- **Today:** billed, money received, spent, total still to collect.
- **This month vs last month:** sales, collections, other income, expenses, profit (before GST), bills, average bill, customers. While the month is still running, it is compared with the **same days** of last month.
- **What to improve:** suggestions from fixed rules: falling or stopped products, growing products, one client becoming too large a share, rising costs, low collection, regular clients who haven't ordered in 30+ days, slow payers, late dispatches.
- **Best product**, **major client**, **products this week vs last week**, **client share**, **expenses by category**, **all products**, **six-month trend**.

---

## 9. App style and colour

The app opens in the **Clay** style (soft, puffy 3D shapes) with the **Iris** accent colour. Both can be changed in **More → Business, bill settings & backup → App style / App colour**, and your choice syncs to both devices:
- **Styles:** Clay, Glass, Aurora, Holo, Dot, Expressive, Elegant, Workspace, Classic
- **Colours:** Iris, Graphite, Electric indigo, Sunset, Sky blue, Emerald, Berry, Mango coral, Ocean blue, Teal, Sage green, Lavender, Slate grey, Classic red

Night mode switches on by itself when your phone or computer is set to dark mode. The colour you pick is also used on bill and statement PDFs.

## 10. Safety copies

Sync keeps your data in your Firebase database as well as on each device, so a lost phone doesn't lose your books. For extra safety, take a backup once a month: **More → settings → Export backup** (a file you can keep anywhere). **Export bills / money (.csv)** gives Excel files for your accountant.

---

## 11. If something goes wrong

| You see | What to do |
|---|---|
| "Sync not set up" | `firebase-config.js` is still empty or was not uploaded (step 3e). Open the app again after fixing it |
| "Mobile number or password is wrong" | Check the user in Firebase → Authentication → Users is `number@mobile.login` |
| "Sign-in is switched off" / auth/operation-not-allowed | Turn on Email/Password (step 3d, item 2) |
| "This mobile number is not allowed in the database rules" | Add the number to the rules (step 3c), Publish, then tap **Sync now** |
| "The database refused access" | The rules in step 3c were not published, or were pasted wrongly |
| "Offline · will sync" | Normal without internet. Entries upload automatically later |
| A change from the other device hasn't appeared | Check both show **Synced**, then tap **Sync now** in settings |

---

## 12. How it is built (for learning)

- **On the device:** all data is kept in the browser's built-in database (IndexedDB) as lists of customers, products, bills and money entries. Every entry has an `id` and an "updated at" time.
- **Outbox:** each change adds `type:id` to an outbox that is saved with the data, so nothing is lost if the app closes while offline.
- **Upload (`sync.js`):** each entry is stored in Firebase at `books/main/rec/<type>_<id>`, together with a server time stamp. Both logins share this one book. The rules decide which mobile numbers may use it.
- **Download (`sync.js`):** the app asks Firebase only for entries changed since its last sync ("server time > last seen"), then listens live for new ones. It downloads only what changed, which keeps usage tiny.
- **Conflicts:** the version with the later "updated at" time wins. Deletions are marked as deleted rather than erased, so they sync too.
- **Maths and reports:** `calc()` works out each bill (subtotal → discount → GST → delivery → round-off → total → balance). `stats(from, to)` adds up any date range. `tips()` holds the plain rules behind "What to improve", so you can add your own.

**QR code credit:** `qr.js` contains "QRCode for JavaScript" by Kazuhiko Arase (MIT licence). "QR Code" is a registered trademark of DENSO WAVE.
