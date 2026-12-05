// Single source of truth for the site and the AI agent knowledge base.
// Every fact here comes from the project's repo README/code, its live site, or Andrew's own info.
import { config } from './site.config.mjs';
export const site = {
  name: 'Andrew Garretson',
  title: 'Andrew Garretson — I design and build complete apps, AI agents and games, fast',
  description: 'Michigan-based solo builder. I design and build complete web and phone apps, AI and voice assistants, games and blockchain products, from first call to a live link. Seven builds you can try right now.',
  location: 'Michigan, USA',
  github: 'https://github.com/bigbenny1231',
  ...config,
  elevenAgentId: '',    // filled by the build from research/agent.json if present
};

export const categories = [
  { id: 'chain', label: 'Smart contracts & dapps', short: 'Web3', blurb: 'Solidity, Anchor/Rust and NEAR contracts, with the front ends, indexers and keepers around them.' },
  { id: 'ai', label: 'AI agents & voice', short: 'AI & voice', blurb: 'Agent swarms, guardrailed agent wallets, a live voice game master, AI drafting with human review.' },
  { id: 'games', label: 'Games & live', short: 'Games', blurb: 'Voice-led RPG tables, live game channels and verifiable dice.' },
  { id: 'apps', label: 'Consumer & business apps', short: 'Apps', blurb: 'Public-records sites, installable phone apps for a real business, polished consumer UX.' },
];

const baseProjects = [
  {
    slug: 'sntry', name: 'Sntry.Fun', accent: '#8b5cf6',
    tagline: 'A human-only, AI-secured meme token platform on Monad, and the 78-contract engine underneath it.',
    status: { label: 'Live · Monad mainnet', tone: 'live' },
    cats: ['chain', 'ai', 'apps'],
    live: 'https://www.sntry.fun', liveLabel: 'sntry.fun',
    x: 'SntryFun',
    repo: null, repoNote: 'Product code is private (engine repo apex.fun: 1,417 commits since Jan 9, 2026). The community AI plugin is private too.',
    when: 'Engine started Jan 9, 2026 · Sntry 2.0 shipped Oct 27, 2026',
    problem: 'Meme coin launches are easy to game: one person can run many wallets, liquidity can be pulled, and new holders end up as exit liquidity.',
    built: [
      'One person, one wallet, one badge: verifying a wallet is free apart from gas, and a badge is needed to buy, create or receive. Coins can only move to badged wallets.',
      'Protection on every coin: liquidity burned at graduation, a 5% holding cap, two brakes on every new coin, and community takeover after 90 quiet days.',
      'A 9-agent AI security swarm watching every token, with your rank as your own score.',
      'Sntry 2.0 (Oct 27, 2026): a new design across the whole site in a new shell, plus creator tools like Burn, Buyback, Lore, Merch, gated events and a community fund that holders vote on.',
      'An AI plugin for the community team: 20+ brand-voice-checked drafting skills (tweets, threads, Discord, Telegram, AMAs, weekly digests) with a hook that blocks banned SEC terms and hype before anything is saved or sent.',
    ],
    stack: ['Next.js', 'Solidity', 'Monad', 'wagmi / viem', 'Supabase', 'Envio indexer', 'AI agents', 'Claude plugin'],
    facts: [['Chain', 'Monad mainnet'], ['Shipped', 'Sntry 2.0 on Oct 27, 2026'], ['Contracts', '78 Solidity (README)'], ['Security', '9 AI agents + on-chain limits']],
    shot: 'sntry',
    video: 'sntry',
    commitSlugs: ['apex-fun', 'sntry'],
  },
  {
    slug: 'onair', name: 'Onair', accent: '#ef4444',
    tagline: 'Watch live. Call the moment. Live streams become Solana prediction markets.',
    status: { label: 'Hackathon build · Solana devnet', tone: 'test' },
    cats: ['chain', 'games', 'apps'],
    live: 'https://bigbenny1231.github.io/onair/', liveLabel: 'bigbenny1231.github.io/onair',
    x: null, repo: null, repoNote: 'Private repo. 542 commits between Nov 22 and Dec 4, 2026.',
    when: 'Nov 22 – Dec 4, 2026 · 542 commits in 12 days',
    problem: 'Live streams are full of moments people want to call, and most prediction markets are not built for a 30-second moment on a phone.',
    built: [
      'Thirty-second Yes/No calls on whatever happens next in a stream, plus Ride, segment markets, odds perps, show coins and streamer bonds.',
      'Seven Anchor programs in Rust (calls, coins, core, markets, perps, proof and quorum vaults) for Solana devnet, behind a typed service layer so the UI never changes when the data source does.',
      'A broadcast design language: tally-red ON AIR bug, lower thirds, odds ticker, countdown rings and a signature intro sting, all reduced-motion aware.',
      'One core loop in as few taps as possible (see the call, Yes/No, hold to confirm), with a mobile swipe feed, haptics, a ⌘K command palette and keyboard shortcuts.',
      'House channels such as Botball, chess and Higher or Lower so there is always something live; Play mode uses free points and Real mode uses devnet test SOL with no value.',
    ],
    stack: ['Solana / Anchor', 'Rust', 'React 18', 'TypeScript', 'Vite', 'Tailwind', 'Framer Motion', 'GSAP', 'lightweight-charts'],
    facts: [['Chain', 'Solana devnet'], ['Programs', '7 Anchor programs'], ['Commits', '542 in 12 days'], ['Data', 'Fictional (demo)']],
    shot: 'onair',
  },
  {
    slug: 'oath-table', name: 'Oath Table', accent: '#f59e0b',
    tagline: 'A voice-led fantasy RPG in your browser, told aloud by an AI game master called the Herald.',
    status: { label: 'Waitlist open · opens Dec 11, 7 PM ET', tone: 'soon' },
    cats: ['ai', 'games'],
    live: 'https://oathtable.vercel.app', liveLabel: 'oathtable.vercel.app',
    x: 'Oath_Table', repo: null, repoNote: 'Private repo. 999 commits between Oct 25 and Nov 29, 2026.',
    when: 'Opens Fri, Dec 11, 2026 at 7 PM ET',
    problem: 'Tabletop RPGs need a game master, a schedule and a group. Most people never get a seat.',
    built: [
      'A live voice table: you and up to three friends sit in a LiveKit voice room and play your heroes by talking while the Herald, an AI game master, tells the tale aloud.',
      'Fair dice: every die is rolled on the server from a committed seed, so anyone can verify the rolls afterwards. The game rolls the dice, never the AI.',
      'The Herald itself is a Python LiveKit agent; sound effects, ambience and Herald voice lines are generated with ElevenLabs. 3D dice run on three.js.',
      'Solo play with AI companions (always marked AI), one-link invites with no account needed, and matchmaking.',
      'A Tale Workshop and Tale Market: players write their own tales with maps, foes and fate cards, shape their own Herald, and share or sell them. Every table draws fates, so replays differ.',
    ],
    stack: ['Next.js 16', 'React 19', 'Tailwind 4', 'LiveKit voice', 'Python agent', 'ElevenLabs', 'three.js', 'Supabase Postgres', 'Vitest + Playwright'],
    facts: [['Opens', 'Dec 11, 2026, 7 PM ET'], ['Players', 'You + up to 3 friends'], ['Commits', '999 in 5 weeks'], ['X', '@Oath_Table']],
    shot: 'oathtable',
    extraLinks: [['Join the waitlist', 'https://oathtable-waitlist.vercel.app']],
  },
  {
    slug: 'heirloom', name: 'Heirloom', accent: '#22d3ee',
    tagline: 'A post-quantum inheritance vault: check in to stay in control; go quiet and your heirs are paid.',
    status: { label: 'Live demo · QoreChain testnet', tone: 'test' },
    cats: ['chain'],
    live: 'https://heirloomqore.vercel.app', liveLabel: 'heirloomqore.vercel.app',
    x: 'HeirloomQore', repo: 'https://github.com/bigbenny1231/Heirloom', repoNote: 'Open source, MIT.',
    when: 'Built Nov 2026 for QoreChain “Build Before Q-Day”',
    problem: 'A dead man’s switch is only as strong as its signature. Once quantum computers can derive classical keys, a thief could drain the vault or keep postponing the switch forever.',
    built: [
      'An on-chain will with a dead man’s switch: the owner checks in on a schedule; after the deadline anyone can trigger the vault and the contract pays every heir a fixed share.',
      'Every owner action, including the check-in, needs an ML-DSA-87 (FIPS 204) signature verified on chain through QoreChain’s pqcVerify precompile. A leaked classical key moves nothing.',
      'A built-in Q-Day drill that attacks the vault with the owner’s own classical key and shows nothing moves, with a negative control that proves the drill can catch a failure.',
      'An agent allowance: a capped, expiring, allow-listed spending key for an AI agent, with refusals logged on chain.',
      'An in-browser demo that runs the real contract bytecode and real ML-DSA-87 signatures on a phone with no wallet. 342 tests in total.',
    ],
    stack: ['Solidity', 'Hardhat', 'QoreChain EVM', 'ML-DSA-87 (FIPS 204)', '@noble/post-quantum', 'viem', 'TypeScript'],
    facts: [['Chain', 'QoreChain testnet (9800)'], ['Tests', '342'], ['Crypto', 'ML-DSA-87, on-chain'], ['Licence', 'MIT']],
    shot: 'heirloom',
    video: 'heirloom',
    extraLinks: [['Hackathon project page', 'https://build.qorechain.io/p/heirloom']],
  },
  {
    slug: 'lastword', name: 'LastWord', accent: '#4ade80',
    tagline: 'A NEAR vault that pays your heirs and shuts off your AI agent when your heartbeat stops.',
    status: { label: 'Live · NEAR testnet', tone: 'test' },
    cats: ['chain', 'ai'],
    live: 'https://lastwordvault.vercel.app', liveLabel: 'lastwordvault.vercel.app',
    x: 'LastWordNEAR', repo: 'https://github.com/bigbenny1231/Will-wallet', repoNote: 'Open source, MIT (repo: Will-wallet).',
    when: 'Built at the NEAR Hackathon, Nov 1–14, 2026 · 184 commits in 7 days',
    problem: 'Agents hold wallets, API budgets and treasuries. When their operator dies or loses access, the agent keeps spending, and assets on other chains are stranded.',
    built: [
      'A pulse key on your phone sends heartbeats and can do nothing else. If they stop, the contract pays your heirs on NEAR (they sign nothing) and deletes your AI agent’s spending key.',
      'Cross-chain payouts: NEAR’s MPC network signs payouts on Base, Monad and Solana through Chain Signatures, relayed by a hosted keeper that runs every 20 minutes.',
      'A guardrailed agent wallet: runs on the live contract show a prompt-injected agent refused by the wallet wrapper and then by the contract itself; a seven-attack suite is included.',
      'A three-minute guest run with no wallet: the browser makes a throwaway testnet account and walks a real vault through its whole life, every step with an explorer link.',
      'A Will NFT for the primary heir, an estate DAO proposal, a guardian pause, and a one-page explainer for estate attorneys. Live contract dmw-26a506.testnet, deployed and locked Nov 14, 2026.',
    ],
    stack: ['Rust (NEAR)', 'Chain Signatures', 'TypeScript', 'PWA', 'GitHub Actions keeper', 'Anthropic / OpenAI / NEAR AI'],
    facts: [['Chain', 'NEAR testnet + Base, Monad, Solana'], ['Built', 'Nov 1–14, 2026'], ['Commits', '184 in 7 days'], ['Licence', 'MIT']],
    shot: 'lastword',
    video: 'lastword',
    extraLinks: [['Live dashboard', 'https://lastwordvault-app.vercel.app']],
  },
  {
    slug: 'driven-grow', name: 'Driven Grow', accent: '#facc15',
    tagline: 'Lab Hub: an installable phone app for the Driven Grow lab in Frederic, Michigan.',
    status: { label: 'Invite-only internal app', tone: 'live' },
    cats: ['apps'],
    live: 'https://driven-grow.vercel.app', liveLabel: 'driven-grow.vercel.app',
    x: null, repo: null, repoNote: 'Private repo. 106 commits since Oct 15, 2026.',
    when: 'Started Oct 15, 2026 · 106 commits',
    problem: 'A working lab needed one place for tasks, shifts, SOPs, supplies and reports, on the phones staff already carry, with manager-only views where they belong.',
    built: [
      'Tasks with live assignment, a week planner and extraction runs, and end-of-shift reports with a task check and extra work.',
      'Daily and weekly reports with manager-only grades, SOPs with read-and-sign, messages, announcements and push notifications.',
      'Supplies with barcode scanning and reorder alerts, plus an offline outbox so work saves without signal.',
      'Role-based security in the database (owner, manager, lead, tech, inventory) with row-level security tested per role, and PIN sign-in by invite.',
      'A real delivery process: feature branches, CI (secret scan, typecheck, lint, tests, build), preview deploys and Playwright end-to-end tests at phone width.',
    ],
    stack: ['React 19', 'TypeScript', 'Vite PWA', 'Supabase (RLS, Realtime, Edge Functions, pg_cron)', 'Playwright', 'Storybook'],
    facts: [['For', 'Driven Grow, Frederic, MI'], ['Platform', 'Installable phone app'], ['Commits', '106'], ['Access', 'Invite-only']],
    shot: 'drivengrow',
  },
  {
    slug: 'civicard', name: 'Civicard', accent: '#16a34a',
    tagline: 'Every politician. Every vote. Every receipt. Nonpartisan, ad-free, with a source on every line.',
    status: { label: 'Live · in development', tone: 'beta' },
    cats: ['apps', 'ai'],
    live: 'https://civicard-zeta.vercel.app', liveLabel: 'civicard-zeta.vercel.app',
    x: null, repo: null, repoNote: 'Private repo. 52 commits since Nov 3, 2026.',
    when: 'Started Nov 3, 2026',
    problem: 'It is hard to see what an elected official actually did without spin, ads or a partisan scorecard.',
    built: [
      'Look up any federal officeholder or candidate: votes in plain English, bills, committees, money, career and court record.',
      'A receipt on every line: every fact traces to an archived official source, and if a fact cannot be traced, it is not shown. The database rejects sources outside an allow-list of official domains.',
      'Code copies the structured data (votes, tallies, members, money); AI only drafts the plain-English explanations, which are checked by code and approved by a human editor.',
      'Find my representatives, compare, search, method and sources pages, and a corrections form.',
      'Neutral by design: no grades, scores, rankings, ideology labels or party colours, and the same sections in the same order for every person.',
    ],
    stack: ['Next.js', 'TypeScript', 'Supabase Postgres', 'Data pipeline', 'GitHub Actions', 'AI with human review'],
    facts: [['Scope', 'U.S. federal officials'], ['Sources', 'Official records only'], ['Ads', 'None'], ['Status', 'In development']],
    shot: 'civicard',
  },
];

export const milestones = [
  ['2026-01-09', 'Sntry.Fun', 'First commit on the engine (repo apex.fun)'],
  ['2026-10-15', 'Driven Grow', 'Lab Hub started for a working lab in Frederic, MI'],
  ['2026-10-25', 'Oath Table', 'Voice RPG repo created'],
  ['2026-10-27', 'Sntry.Fun', 'Sntry 2.0 shipped'],
  ['2026-11-03', 'Civicard', 'Public-records site started'],
  ['2026-11-14', 'LastWord', 'Contract v3 deployed and locked on NEAR testnet, end of the NEAR Hackathon'],
  ['2026-11-17', 'Heirloom', 'Post-quantum vault built for QoreChain Build Before Q-Day'],
  ['2026-11-22', 'Onair', 'First commit; 542 commits in the next 12 days'],
  ['2026-12-11', 'Oath Table', 'Opening night, 7 PM ET'],
];

// ---- engine (folded in from the apex.fun page) ----
export const sntryEngine = {
  intro: 'apex.fun is the private monorepo that runs Sntry.Fun. Most launchpads bolt security on afterwards; this one puts it in the contract layer, where nobody, including the platform, can switch it off.',
  built: [
    'A Foundry contract suite (78 Solidity contracts, 74 test files, 12 composable token modules per the README): BondingCurveFactory, VelocityGuard, ReputationTier, BuyMaturityTracker, FeeVault, BadgeFactory and a router.',
    'Three security tiers: immutable on-chain limits; a PolicyEngine that scores risk in under 50 ms with pure math; and LLM reasoning only for ambiguous cases, where a ConsensusManager needs 2/3 agreement and every decision is logged.',
    'Nine specialised agents (Sentinel, Judge, Architect, Mechanic, Market-Maker, Phantom the red-teamer with 15 attack strategies, and more), each defined by a personality file.',
    'Reputation-gated trading: Copper to Diamond trader ranks unlock larger sell limits; creator ranks run Forged to Mythic.',
    'A Next.js front end with 43 pages, 235 API routes and 254 components, on Supabase (144 migrations) and an Envio GraphQL indexer, deployed with Turborepo on Vercel.',
  ],
  facts: [['Contracts', '78 Solidity'], ['Test files', '74'], ['Agents', '9 + consensus'], ['Commits', '1,417 since Jan 9, 2026']],
  stack: ['Solidity 0.8', 'Foundry', 'Next.js 16', 'RainbowKit / wagmi', 'Supabase + RLS', 'Envio', 'Claude + Llama 3.3', 'Turborepo'],
};

// ---- plain-language lines, role, decisions and outcome (facts from each repo README / live site) ----
const extras = {
  sntry: {
    card: 'A meme-coin launchpad with bot-proof rules, for crypto communities on Monad.',
    what: 'A site where people launch and trade meme coins under one-person-one-wallet rules, with protections built into the contracts.',
    who: 'Crypto communities on Monad who are tired of bots, rug pulls and being exit liquidity.',
    role: 'Lead builder: product, smart contracts, front end, AI agents and launch. A small community team runs the social channels.',
    decisions: [
      ['Security in the contracts, not a dashboard', 'Limits are immutable on chain, so nobody, including the platform, can switch them off. The trade-off: less room to tweak rules after launch.'],
      ['AI only where it earns its cost', 'Pure-math risk scoring handles the fast path in under 50 ms. The LLM swarm is only called for ambiguous cases, and acts only with 2/3 agreement.'],
      ['One person, one wallet', 'A badge is needed to buy, create or receive. It adds a step at sign-up in exchange for launches bots can’t farm.'],
    ],
    outcome: ['Live on Monad mainnet at sntry.fun', 'Sntry 2.0 shipped Oct 27, 2026: a full redesign plus creator tools', 'Engine: 78 Solidity contracts and 74 test files (per the README)', 'A 20+ skill AI drafting plugin built for the community team'],
  },
  onair: {
    card: 'Quick Yes/No calls on live streams: a phone-first demo for streaming and prediction-market teams.',
    what: 'A phone-first app where viewers make 30-second Yes/No calls on what happens next in a live stream.',
    who: 'Streaming and prediction-market teams exploring a tap-to-play format. Built as a hackathon demo.',
    role: 'Solo: product, broadcast design system, Solana programs and front end.',
    decisions: [
      ['Mock data behind typed contracts', 'Every screen runs today on a mock data layer. Going live means swapping one module for the Solana and indexer implementation; the UI does not change.'],
      ['A link, not an install', 'Shipped as a static app on GitHub Pages, so anyone can tap a link and try it in seconds. No server, no wallet.'],
      ['Play money first', 'Play mode uses free points; Real mode uses devnet test SOL with no value. All data is fictional and labelled that way.'],
    ],
    outcome: ['Hackathon build, live at bigbenny1231.github.io/onair', 'Seven Anchor programs written for Solana devnet', '542 commits in 12 days (Nov 22 – Dec 4, 2026)'],
  },
  'oath-table': {
    card: 'A talk-to-play fantasy game with an AI narrator, for people who want tabletop RPGs without a game master.',
    what: 'A browser game where you and up to three friends play a fantasy adventure by talking, while an AI game master tells the story aloud.',
    who: 'Players who love tabletop RPGs but can’t get a group or a game master together.',
    role: 'Solo: game design, web app, voice agent, sound and launch.',
    decisions: [
      ['The game rolls the dice, never the AI', 'Every roll comes from a committed server seed, so anyone can verify it afterwards. The AI narrates; it can’t fudge outcomes.'],
      ['Staged rollout with feature flags', 'The Tale Workshop and live map each run off, allow-list or on, so new features reach testers before everyone.'],
      ['Low-friction tables', 'One-link invites with no account needed, and solo play with AI companions that are always marked as AI.'],
    ],
    outcome: ['Waitlist live; opens Fri, Dec 11, 2026 at 7 PM ET', '999 commits in 5 weeks (Oct 25 – Nov 29, 2026)', 'Vitest unit tests and Playwright browser tests at desktop and phone size'],
  },
  heirloom: {
    card: 'An inheritance vault that pays your heirs if you go quiet, for crypto holders who won’t hand over a seed phrase.',
    what: 'A crypto inheritance vault: check in on a schedule to stay in control; if you go quiet, the vault pays your heirs itself.',
    who: 'Crypto holders who want an estate plan that never depends on sharing a seed phrase. Built for the QoreChain hackathon.',
    role: 'Solo: smart contracts, post-quantum signature integration, app and demo.',
    decisions: [
      ['Funds, not secrets', 'The vault holds the money and pays out itself. No seed phrase is ever written down or handed over, so there is nothing to leak.'],
      ['Nobody to trust at the end', 'No guardian quorum. Once the deadline passes anyone can trigger the payout, and the caller earns a small bounty.'],
      ['Post-quantum even for the check-in', 'A stolen classical key can’t move funds or even postpone the switch.'],
      ['Judges need no wallet', 'The demo runs the real contract bytecode and real signatures in the browser, on a phone.'],
    ],
    outcome: ['Live demo, plus a deployment on QoreChain testnet (chain 9800)', '342 tests; open source under MIT', 'Entered in QoreChain “Build Before Q-Day”'],
  },
  lastword: {
    card: 'A crypto will that pays heirs and shuts off your AI agent, for people and teams whose agents hold wallets.',
    what: 'A crypto will for people and their AI agents: if your heartbeat stops, your heirs are paid and your agent’s spending key is deleted.',
    who: 'Crypto holders and teams running AI agents with wallets. Built at the NEAR Hackathon.',
    role: 'Solo: NEAR contract, keeper, guardrailed agent wallet, dashboard and phone app.',
    decisions: [
      ['Least privilege everywhere', 'The phone’s pulse key can only send heartbeats; the agent key can only spend within its policy.'],
      ['Two independent refusals', 'A prompt-injected payment is refused by the agent’s wallet wrapper, and again by the contract with the wrapper switched off.'],
      ['Locked, with a safety valve', 'The contract has no full-access key after deploy. A guardian pause was added to cover a review finding where a dead pulse key could trigger a live owner.'],
      ['Try it with no wallet', 'A three-minute guest run makes a throwaway testnet account and walks a real vault through its whole life.'],
    ],
    outcome: ['Contract v3 deployed and locked on NEAR testnet, Nov 14, 2026', 'Hosted keeper settles due vaults every 20 minutes', 'Seven-attack suite: six prevented, one bounded by the daily cap', 'Documented security reviews in the repo, with fixes and regression tests; open source under MIT'],
  },
  'driven-grow': {
    card: 'A staff app for tasks, shifts, SOPs and supplies, built for a working lab in Frederic, Michigan.',
    what: 'An installable phone app that gives a lab’s staff one place for tasks, shifts, SOPs, supplies and reports.',
    who: 'The team at the Driven Grow lab in Frederic, Michigan, from techs to managers.',
    role: 'Solo: product, design, database and security, front end and delivery.',
    decisions: [
      ['Installable web app, not app-store apps', 'Staff add it to their home screen from a link, and every update reaches everyone on the next open.'],
      ['Security lives in the database', 'Row-level security per role (owner, manager, lead, tech, inventory), with SQL tests for each role.'],
      ['Works without signal', 'An offline outbox saves work and syncs when the phone is back online.'],
      ['A process a business can trust', 'Feature branches, CI (secret scan, typecheck, lint, tests, build), preview deploys and Playwright tests at phone width. Seed data stays local.'],
    ],
    outcome: ['Deployed on Vercel behind invite-only PIN sign-in', '106 commits since Oct 15, 2026', 'Go-live checklist and decision log kept in the repo'],
  },
  civicard: {
    card: 'Look up any federal politician’s record with a source on every line, for voters who want facts without spin.',
    what: 'A nonpartisan, ad-free site to look up any U.S. federal officeholder’s votes, bills, committees and money.',
    who: 'Voters, journalists and anyone who wants the record without spin, ads or scorecards.',
    role: 'Solo: product, data pipeline, design and front end.',
    decisions: [
      ['Code copies facts; AI only explains', 'Structured data is copied by code. AI drafts the plain-English explanations, which are checked by code and approved by a human editor.'],
      ['No source, no line', 'If a fact can’t be traced to an archived official source it isn’t shown, and the database rejects sources outside an allow-list.'],
      ['Neutral by design', 'No grades, scores or party colours, and the same sections in the same order for every person.'],
    ],
    outcome: ['Live and in development at civicard-zeta.vercel.app', '52 commits since Nov 3, 2026', 'No ads'],
  },
};
export const projects = baseProjects.map(p => ({ ...p, ...extras[p.slug] }));

export const offers = [
  {
    id: 'business-app', name: 'Business app or website',
    pitch: 'A site or phone app your customers or staff will actually use: booking, dashboards, internal tools, member areas.',
    outcomes: ['Phone-first design that also shines on desktop', 'Sign-in, roles and a real database', 'Installable on a phone, no app store needed', 'Tests, docs and a handoff call'],
    proof: 'Like Driven Grow (a staff app for a working lab) and Civicard.',
    proofLinks: ['driven-grow', 'civicard'],
  },
  {
    id: 'ai-agent', name: 'AI agent or voice assistant',
    pitch: 'An assistant that answers, books, drafts or runs a game, with guardrails you can explain to your team.',
    outcomes: ['Voice or chat agents (LiveKit, ElevenLabs)', 'Connected to your data and tools', 'Human review where it matters', 'Limits, logging and prompt-injection tests'],
    proof: 'Like the Herald in Oath Table, and the assistant on this site.',
    proofLinks: ['oath-table'],
  },
  {
    id: 'mvp', name: 'Two-week MVP',
    pitch: 'From idea to a deployed product people can tap on their phone, fast enough to test with real users.',
    outcomes: ['A scoped, working product on a live URL', 'Weekly demos on a preview link', 'Auth, database and deploy set up properly', 'You own the code and the accounts'],
    proof: 'Like Onair: seven Solana programs and a full app in 12 days.',
    proofLinks: ['onair'],
  },
  {
    id: 'web3-launch', name: 'Token or dapp launch',
    pitch: 'The site your contracts deserve, wired to the chain and ready for launch day.',
    outcomes: ['Wallet connect and contract integration', 'Indexer-backed pages that stay fast', 'Clear risk and fee disclosures', 'Share images and mobile polish'],
    proof: 'Like Sntry.Fun, live on Monad mainnet.',
    proofLinks: ['sntry'],
  },
  {
    id: 'hackathon', name: 'Hackathon build',
    pitch: 'A submission judges can try in 30 seconds on a phone, not a slide deck.',
    outcomes: ['A no-wallet demo that runs on a phone', 'Contracts on the target testnet', 'Demo video, README and write-up', 'An honest limits section'],
    proof: 'Like Heirloom (QoreChain) and LastWord (NEAR Hackathon).',
    proofLinks: ['heirloom', 'lastword'],
  },
];

export const process = [
  ['Intro call', '20 minutes. You tell me the idea, the users and the deadline. I tell you honestly whether I’m the right fit.'],
  ['Scope & quote', 'A short written plan: what gets built, what doesn’t, the timeline and a fixed quote.'],
  ['Build, with weekly demos', 'You get a live preview link from week one and a demo every week, so there are no surprises.'],
  ['Launch & handoff', 'We ship it to your domain and accounts. You own the code, the repo and the docs.'],
];

export const faq = [
  ['How long does a project take?', 'It depends on scope, and you get the timeline in writing before anything starts. For a sense of pace: Onair went from first commit to a full demo in 12 days, and LastWord was built during the two-week NEAR Hackathon.'],
  ['What does the process look like?', 'A 20-minute call, a short written scope with a fixed quote, then the build with a live preview link and a demo every week, then launch and handoff.'],
  ['Who owns the code?', 'You do. The code lives in your repo and deploys to your accounts, with a README and a handoff call at the end.'],
  ['What do you build with?', 'Usually TypeScript, React or Next.js, Supabase/Postgres and Vercel, with Python where it fits. For AI: Claude, OpenAI, LiveKit and ElevenLabs. On chain: Solidity, Rust (Anchor and NEAR).'],
  ['Do you only do crypto?', 'No. Driven Grow is a staff app for a working lab, Civicard is a public-records site and Oath Table is a voice game. Crypto is one of the things I build, not the only one.'],
  ['What does “testnet” mean?', 'A practice copy of a blockchain where the money has no value. The contracts are real and run in public, but nobody can lose real funds. Heirloom, LastWord and Onair run on testnets; Sntry.Fun runs on Monad mainnet with real money.'],
  ['Do you use AI tools?', 'Yes. I build with AI coding agents, and much of my commit history is agent-authored under my direction. It’s a big part of how one person ships at this pace; you still get one accountable person making the decisions.'],
  ['Where are you based?', 'Michigan, USA (Eastern Time). I work remotely with clients anywhere.'],
];

export const about = {
  heading: 'One builder, start to finish.',
  body: [
    'I’m Andrew Garretson, a solo builder based in Michigan. This year I’ve built Sntry.Fun, a human-only meme token platform live on Monad; Onair, live-stream prediction markets on Solana; Oath Table, a voice-led fantasy RPG; Heirloom and LastWord, two inheritance vaults; a staff app for a working lab; and Civicard, a public-records site.',
    'I handle the whole thing: product, design, code, AI and launch. You talk to the person who builds it.',
  ],
};
