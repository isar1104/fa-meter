# FA METER
A private leaderboard for friends. React, TypeScript, Vite, Supabase.

## 1. Supabase
1. Create a project at supabase.com.
2. SQL Editor: run all of `supabase/schema.sql` (once).

Anyone who signs in with Google joins automatically. Once your friends have all joined, turn off
"Allow new users to sign up" in the Supabase Authentication settings.

## 2. Google sign-in
1. Google Cloud Console: create a project, set up the OAuth consent screen (External) and publish it, or add each friend as a test user.
2. Create an OAuth client ID (Web application). Authorised redirect URI: the callback URL shown in Supabase under Authentication > Providers > Google.
3. Paste the client ID and secret into that Supabase page and enable Google.
4. Supabase Authentication > URL Configuration: Site URL = your Vercel URL; add `http://localhost:5173` and the Vercel URL to Redirect URLs.

## 3. Run locally
    npm install
    cp .env.example .env.local   # fill in Project URL and anon/publishable key
    npm run dev

Never use the service_role / secret key in this app.

## 4. Make yourself admin
Sign in once, then in the SQL Editor:
`update profiles set role = 'admin' where email = 'you@gmail.com';`

## 5. Push and deploy
    git init && git add . && git commit -m "FA METER"
    git branch -M main
    git remote add origin https://github.com/YOUR-USERNAME/fa-meter.git
    git push -u origin main

Commit the `package-lock.json` that `npm install` creates.
On Vercel: Add New Project, import the repo, add the two `VITE_` variables, deploy.
Then finish step 2.4 with the real URL.

## Production check
- With sign-ups off, a new Google account cannot get in.
- A member has no admin page, and a direct API insert is refused by RLS.
- An admin can add, edit and delete, and scores change.

## Remove someone
Delete the user under Authentication > Users. This also deletes their FAs.
It fails for an admin who has logged FAs.

## React ideas to study, in order
Props (`components.tsx`), state and controlled forms (`Admin.tsx`), effects (`App.tsx`), routing (`App.tsx`, `Profile.tsx`).
