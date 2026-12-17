# Deployment

How the website is published, how to move it to your own account, and how to roll back.

## Where it is today

The live demo runs as a **Cloudflare Worker** named `sedata-ai-studio`, serving the app's server-side rendering and static files, at:

https://sedata-ai-studio.stancloud.workers.dev

That address belongs to the **delivery team's Cloudflare account**. To control the site yourself, redeploy it to your own account using the steps below. There is no database and there are no environment variables or secrets, so a deployment needs nothing but the code.

## Deploy to your own Cloudflare account

You need a free [Cloudflare account](https://dash.cloudflare.com/sign-up), Node.js 22 or newer and Bun.

```sh
bun install
bun run build
npx wrangler login                       # opens a browser window; sign in to YOUR account
npx wrangler whoami                      # confirm it shows your account
npx wrangler deploy --name sedata-ai-studio
```

Wrangler prints the live address when it finishes, in the form `https://sedata-ai-studio.<your-subdomain>.workers.dev`. The first time, Cloudflare asks you to choose the `<your-subdomain>` part, which is shared by every Worker on your account. You can change it later under **Workers & Pages** in the dashboard.

How it works: `bun run build` produces `.output/` (static files in `.output/public` and the server in `.output/server`, with a generated `wrangler.json`). `wrangler deploy` reads that generated file, so there is no `wrangler.toml` to maintain.

### Known issue: compatibility date

`bun run build` stamps the Worker with **today's date from the computer that builds it**. Cloudflare rejects a date that is later than the current date in UTC. This happens when your computer's local date is ahead of UTC, which is possible in any time zone east of Greenwich. For example, in Pakistan (UTC+5) it happens between midnight and 5 am. The deploy then fails with:

```
Can't set compatibility date in the future ... [code: 10021]
```

This is harmless. Pass yesterday's date explicitly:

```sh
npx wrangler deploy --name sedata-ai-studio --compatibility-date 2026-12-16
```

(use the current date in UTC, which is the previous day's date when this error appears, in `YYYY-MM-DD` form), or simply wait until the date in UTC catches up and run the same command again.

## Check a deployment

1. Open the address in a private window.
2. Sign in with `demo@sedata.ai` / `demo1234`.
3. Open a workflow, go to **Run**, and run it with the sample input.
4. Switch the theme with the sun and moon button.

## Roll back

Every deployment is a version. In the Cloudflare dashboard, open the Worker, then **Deployments** (or **Versions**), and redeploy an earlier version. From the command line:

```sh
npx wrangler versions list --name sedata-ai-studio
npx wrangler rollback --name sedata-ai-studio
```

You can also roll back through Git: check out the earlier commit, and run the build and deploy again.

## Use your own web address

Buying a domain is optional for a demo and recommended for production. When you have one on Cloudflare, open the Worker in the dashboard, then **Settings**, **Domains & Routes**, and add a custom domain. Cloudflare creates the certificate automatically.

## Other ways to publish

- **Other hosts.** The project builds with Nitro, which can target other platforms (Node servers, Vercel, Netlify and others). Changing the target is a build configuration change. The build is currently configured for Cloudflare, so test any other target before relying on it.

## Before you go to production

The delivered site is a demo. Before real users arrive:

- Replace the simulated services with a real backend ([Backend integration](BACKEND-INTEGRATION.md)).
- Add a custom domain.
- Remove the "Simulated environment" banner, the demo account hint and "Reset demo data".
- Add monitoring for errors and uptime, and automated browser tests that run before each deployment.
