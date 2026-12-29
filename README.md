# My Money Tracker - how to run and host it

## Files
index.html, style.css, app.js (the website) - config.js (your sync settings) -
sw.js, manifest.webmanifest, icons (install on phone) - supabase.sql (database)

## Part 1 - Run it on your computer
1. Unzip the folder.
2. Double-click `index.html`. It works. Data is saved in this browser.
(Install-on-phone and offline mode need Part 2.)

## Part 2 - Put it on the internet (free, GitHub Pages)
1. Make an account at https://github.com
2. Press **+** > **New repository**. Name: `money-tracker`. Choose **Public**. Create.
3. Press **uploading an existing file**. Drag in ALL the files from inside the folder
   (not the folder itself). Press **Commit changes**.
4. Open **Settings** > **Pages**. Source: **Deploy from a branch**.
   Branch: **main**, folder **/ (root)**. Press **Save**.
5. Wait up to 10 minutes. Your address is:
   `https://YOURNAME.github.io/money-tracker/`

Public means people can see the CODE, not your money records.

## Part 3 - Same data on phone, iPad and computer (free, Supabase)
Without this part, each device keeps its own separate data.

1. Make an account at https://supabase.com and press **New project**. Save the database password.
2. Open **SQL Editor**, paste everything from `supabase.sql`, press **Run**.
3. Open **Authentication** > **URL Configuration**. Put your website address from Part 2
   in **Site URL** and in **Redirect URLs**. Save.
4. Find your **Project URL** and **publishable key** (the **Connect** button, or
   Project Settings > API Keys).
5. On GitHub open `config.js`, press the pencil, paste both values between the quotes, Commit.
6. Wait a few minutes, open your website > **Settings** > **Create account**.
   Press the link in your email, then **Log in**.
7. IMPORTANT: back in Supabase > Authentication > sign-in settings, turn OFF
   **Allow new users to sign up**, so strangers cannot create accounts.
8. Log in with the same email on your other devices.

Note: a free Supabase project is paused if it has very little activity for 7 days.
Open the Supabase dashboard and restore it. Records stay on your device meanwhile and sync later.

## Part 4 - Install like an app
- iPhone / iPad: open the address in **Safari** > Share > **Add to Home Screen**.
- Android: open in **Chrome** > menu (three dots) > **Add to Home screen** / **Install app**.
- Computer: in Chrome or Edge, press the install icon in the address bar.

After installing, open the app and log in again if it asks.

## How to use it
- **Records**: add Income, Payment, or savings. Edit with the pencil, delete with X.
- **Dashboard**: choose Day, Month or Year. See profit, chart and analysis.
- **Reports**: totals by day, month or year. **Download Excel** makes a file with
  sheets: Records, Daily, Monthly, Yearly, Savings.
- **Savings**: set a goal and watch progress.
- Profit = Income - Payments. Saving money does not reduce profit.

## Keep your data safe
Once a month press **Settings > Download backup** and keep the file.
Clearing browser history/data can delete records that are not synced.

## If something is wrong
- Old version still shows: close the app fully and open it again while online.
- "Invalid API key": check config.js. "relation records does not exist": run supabase.sql.
- Confirm email did not arrive: check spam. Supabase's free email sending is limited, so wait and try again.
