# Discord VC Bot

A Discord bot that joins a voice channel and **never leaves**. Hosted on Render — no PC required.

---

## Step 1 — Create your Discord Bot

1. Go to https://discord.com/developers/applications
2. Click **New Application** → give it a name → **Create**
3. Go to **Bot** (left sidebar) → click **Add Bot**
4. Under **Token**, click **Reset Token** → copy and save it (this is your `DISCORD_TOKEN`)
5. Copy your **Application ID** from the **General Information** page (this is your `CLIENT_ID`)
6. Under **Bot → Privileged Gateway Intents**, enable:
   - ✅ Server Members Intent
   - ✅ Message Content Intent (optional but safe to enable)
7. Go to **OAuth2 → URL Generator**:
   - Scopes: ✅ `bot`, ✅ `applications.commands`
   - Bot Permissions: ✅ `Connect`, ✅ `Speak`, ✅ `View Channels`
8. Copy the generated URL → open it → invite the bot to your server

---

## Step 2 — Push to GitHub

1. Create a new repo at https://github.com/new (make it **private**)
2. Run these commands in the project folder:

```bash
git init
git add .
git commit -m "initial commit"
git remote add origin https://github.com/YOUR_USERNAME/YOUR_REPO.git
git push -u origin main
```

---

## Step 3 — Deploy on Render

1. Go to https://render.com → sign in → **New → Web Service**
2. Connect your GitHub account and select your repo
3. Fill in the settings:
   - **Name:** discord-vc-bot (or anything)
   - **Region:** pick closest to you
   - **Branch:** main
   - **Runtime:** Node
   - **Build Command:** `npm install`
   - **Start Command:** `npm start`
   - **Instance Type:** Free
4. Scroll down to **Environment Variables** and add:
   - `DISCORD_TOKEN` = your bot token from Step 1
   - `CLIENT_ID` = your application ID from Step 1
5. Click **Create Web Service** — Render will build and deploy automatically

---

## Step 4 — Keep it alive (free tier fix)

Render's free tier sleeps after 15 minutes of no HTTP traffic.

1. Go to https://uptimerobot.com → sign up (free)
2. **Add New Monitor**:
   - Monitor Type: **HTTP(s)**
   - Friendly Name: Discord VC Bot
   - URL: your Render URL (e.g. `https://discord-vc-bot-xxxx.onrender.com`)
   - Monitoring Interval: **every 5 minutes**
3. Click **Create Monitor**

Your bot will now stay online 24/7.

---

## Usage

Once deployed, use these slash commands in your Discord server:

| Command | Description |
|---------|-------------|
| `/join` | Bot joins your current voice channel and stays |
| `/leave` | Bot leaves the voice channel |
| `/status` | Check which VC the bot is in |

> **Note:** Slash commands can take up to 1 hour to appear globally after first deploy.

---

## Troubleshooting

**Bot is offline / not responding**
- Check Render logs for errors
- Make sure `DISCORD_TOKEN` and `CLIENT_ID` env vars are set correctly

**Commands not showing up**
- Wait up to 1 hour for global slash command propagation
- Make sure you invited the bot with `applications.commands` scope

**Bot keeps disconnecting**
- The bot auto-reconnects. Check Render logs to confirm it's running.
- Make sure UptimeRobot is pinging your Render URL
