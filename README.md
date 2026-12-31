# AI Engineering Tracker

My public roadmap for learning AI engineering by building ten projects, from a small API script to a production support agent.

**Live:** https://ai-engineering-tracker.learning-ai.workers.dev

It has 60 short lessons, 10 projects split into 46 tasks, and 75 hand-picked videos and articles. Each module I finish adds a part to a robot: legs, a brain, a library, arms, and so on. Anyone can see how mine is going. Sign in with GitHub to build your own.

## Projects

| Module | Project                                                  | Repo    |
| ------ | -------------------------------------------------------- | ------- |
| 1      | Weather and stocks CLI                                   | Next up |
| 2      | Daily briefing                                           |         |
| 3      | Search your own repos and notes                          |         |
| 4      | **Filings Analyst** (flagship)                           |         |
| 5      | An agent with no framework                               |         |
| 6      | The same agent in LangGraph                              |         |
| 7      | MCP server for my [ERP](https://github.com/RiteshS1/erp) |         |
| 8      | Evals, tracing and attack tests                          |         |
| 9      | **Support Ops Agent** (flagship)                         |         |
| 10     | Mock interviews and case studies                         |         |

The roadmap is a shorter version of [roadmap.sh/ai-engineer](https://roadmap.sh/ai-engineer), with lessons, a project and interview questions for every module.

## How it works

```mermaid
flowchart LR
  B[Browser] --> W[Cloudflare Worker]
  W -- no valid check cookie --> V[Turnstile page]
  V -- token --> S[Turnstile siteverify]
  W -- signed in with GitHub --> G[GitHub OAuth]
  W --> A[Static React app]
  W --> D[(D1 database)]
```

One Worker serves the app and the API. Every request goes through it, so the bot check covers the whole site.

### Choices and trade-offs

| Choice                    | Why                                                                                                                       | What it costs                                                                    |
| ------------------------- | ------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------- |
| Bot check on every page   | Keeps bots away from the login and database                                                                               | Search engines only see the check page                                           |
| D1 instead of Postgres    | No servers or connections to manage for a small app                                                                       | Tied to Cloudflare, with fewer features than Postgres                            |
| OAuth without a library   | I wanted to understand it                                                                                                 | I have to maintain it. A team should probably use a library                      |
| Sessions in the database  | Signing out really ends a session                                                                                         | One extra query per API request                                                  |
| Videos load on click      | YouTube only hears from people who press play. Thumbnails come through the Worker                                         | One more route to maintain                                                       |
| shadcn sidebar on Base UI | Keyboard, focus and phone behaviour are already solved, and it works without inline styles                                | About 60 kB more JavaScript, compressed                                          |
| GSAP for animation        | Scroll-linked and sequenced motion that works under the strict content policy. CSS or Motion would do for simpler effects | About 47 kB more JavaScript, compressed. Its licence is free but not open source |
| Roadmap in code           | Changes are reviewed and versioned                                                                                        | Editing it needs a deploy                                                        |

### Security

- Turnstile tokens are checked on the server, including the hostname and action. If Turnstile is down, the site stays closed.
- Login uses `state` and PKCE and requests no GitHub permissions. The GitHub token is never stored.
- Session tokens are stored as SHA-256 hashes. Cookies are `HttpOnly`, `Secure`, `SameSite=Lax` and locked to the host.
- Writes need a matching `Origin`, are validated against the roadmap and are rate limited per user.
- A strict content security policy blocks inline and third-party scripts in the app. The only frame it allows is YouTube's privacy-enhanced player.
- You can export or delete everything stored about you.

Rate limits are approximate because Cloudflare counts them per location.

## Run it locally

You need Node 24 or newer.

```sh
npm install
cp .dev.vars.example .dev.vars   # then set COOKIE_SECRET
npm run db:local
npm run dev
```

The local bot check uses Turnstile's public test key. To test sign-in, create a GitHub OAuth app with the callback `http://localhost:5173/auth/callback` and add its ID and secret to `.dev.vars`.

```sh
npm run check   # format, lint and types
npm test        # runs inside the Workers runtime with a real local D1
```

## Deploy

Staging and production are separate Workers with separate databases and secrets.

```sh
npm run deploy:staging
npm run deploy:production
```

Each needs four secrets: `COOKIE_SECRET`, `TURNSTILE_SECRET_KEY`, `GITHUB_CLIENT_ID` and `GITHUB_CLIENT_SECRET`. Set them with `npx cf workers secrets update <NAME> --worker <WORKER_NAME>`.
