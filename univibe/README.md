# UniVibe

A campus social platform concept for discovering university events and meeting people. The current React app includes the front-end experience and a lightweight Supabase REST client.

## Configure

Create a local `.env` file with the project URL and public anon key:

```dotenv
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_ANON_KEY=your-public-anon-key
```

Never put a Supabase service-role key or other private credential in a Vite client app. Configure row-level security and review database policies before connecting this app to real user data.

## Run locally

```bash
npm install
npm run dev
```

The checked-in source uses environment variables rather than a hard-coded project key. Production database configuration and policy setup are not included.
