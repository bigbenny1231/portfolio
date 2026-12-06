// Depth layer for each case study: a plain summary, the hardest problem (with a real code excerpt),
// labelled architecture edges and evidence. Every line here is grounded in the project's repo or data.mjs.
export const depth = {
  sntry: {
    plain: 'Anyone can launch a meme coin in a minute, and bots usually win. Sntry.Fun gives each real person one verified badge and builds the protections into the coin itself, so the rules hold for everyone, on every trade.',
    edges: ['badge-verified wallet signs', 'every trade is risk-scored first', 'contracts enforce the rules on chain'],
    hard: {
      title: 'Make “one person, one wallet” hold on every transfer, not just in the app.',
      problem: 'Rules that live in a website or an API can be skipped: a bot farm simply calls the contracts directly. If coins could move to any address, a hundred wallets would trade around every limit.',
      solution: [
        'The check lives in the coin’s own transfer hook. Every wallet-to-wallet transfer asks the VerifiedBadge contract whether the recipient holds a badge, and reverts if it doesn’t.',
        'Burns, the coin’s own curve and its graduated pool are explicit exceptions. Any malformed answer from the badge contract fails closed, so a broken read can never let coins through.',
        'The result: every holder of every Sntry coin is a verified person, and anyone can check that on chain.',
      ],
      code: { file: 'base/SntryCurveBase.sol (excerpt)', lang: 'solidity', src: 'sntry.sol', public: false },
    },
    tests: '92 Foundry test files (25 with fuzz or invariant tests), 10,000-run fuzz campaigns and Slither static analysis with every finding triaged.',
  },
  onair: {
    plain: 'Viewers make 30-second Yes or No calls on what happens next in a live stream. The hard part is trust: every result is backed by hashed video frames that anyone can replay.',
    edges: ['calls and chat over a WebSocket relay', 'screening through a capped AI gateway', 'frame roots, verdicts and settlement'],
    hard: {
      title: 'Make every verdict checkable by anyone, without slowing a 30-second call.',
      problem: 'A call settles in seconds, so viewers can’t wait for a committee, and they shouldn’t have to trust the streamer. The proof has to be fast to post and impossible to rewrite after the fact.',
      solution: [
        'A proof worker hashes a stream frame every 2 seconds and posts the Merkle root on chain with commit_frames. A call pays only after the proof program records a verdict tied to those frames.',
        'The root can be replaced only while the call’s window is open, and never once a verdict exists. After that it is frozen.',
        'The TypeScript worker and the Rust program are cross-checked: a test recomputes every root from raw frame bytes and sends the worker’s exact instruction bytes to the real program in LiteSVM.',
      ],
      code: { file: 'programs/onair_proof/src/lib.rs (excerpt)', lang: 'rust', src: 'onair.rs', public: false },
    },
    tests: 'A Rust cross-check (frame_merkle.rs) runs the worker’s test vectors against the compiled onair_proof program in LiteSVM.',
  },
  'oath-table': {
    plain: 'You and up to three friends play a fantasy adventure by talking, and an AI tells the story aloud. The AI never decides the dice: the server rolls them, and anyone can check every roll afterwards.',
    edges: ['speech in, narration out', 'each player’s turn', 'roll requests (the AI never rolls)'],
    hard: {
      title: 'Dice an AI can’t fudge, and that anyone can re-check.',
      problem: 'If a language model picks the numbers, players can’t trust the outcome. Plain “random” on a server is no better: there’s nothing to verify afterwards.',
      solution: [
        'Each table commits to a secret seed first. Every die is HMAC-SHA256 of that seed over “sequence:die:attempt”, and the seed is revealed afterwards at /verify.',
        'Rejection sampling removes modulo bias, so a d20 is exactly fair.',
        'The same file runs on the server (node:crypto) and in the browser’s verify page (WebCrypto), so the check is the code itself, not a second implementation that could drift. The demo further down this page runs this exact algorithm.',
      ],
      code: { file: 'lib/dice-core.ts (excerpt)', lang: 'typescript', src: 'oath-table.ts', public: false },
    },
    tests: '275 test files and 142 Storybook stories, including a Playwright run in a real voice room with two players and a scripted Herald.',
  },
  heirloom: {
    plain: 'An inheritance vault: you check in on a schedule, and if you stop, it pays your heirs by itself. Every owner action needs a post-quantum signature, so it stays safe even after quantum computers can break today’s keys.',
    edges: ['signed action, with a nonce and expiry', 'submits it, with zero authority', 'pqcVerify on every owner action'],
    hard: {
      title: 'Verify a 4,627-byte post-quantum signature on chain, and fail closed.',
      problem: 'On a chain where the precompile is inactive, a call to its address still “succeeds” and returns nothing. Code that only checks for success would accept forged signatures.',
      solution: [
        'Key and signature lengths are checked before anything else.',
        'The vault calls QoreChain’s pqcVerify precompile and requires exactly 32 bytes back. A missing answer reverts as PrecompileUnavailable, and anything but 1 reverts as an invalid signature.',
        'A Q-Day drill attacks the deployed vault with the owner’s own classical key, and a control run proves the drill catches a real failure.',
      ],
      code: { file: 'contracts/libraries/PQC.sol', lang: 'solidity', src: 'heirloom.sol', public: true, url: 'https://github.com/bigbenny1231/Heirloom/blob/dca290bc60c444b102fd052bcdbcd693a0de04a5/contracts/libraries/PQC.sol#L17-L29' },
    },
    tests: '342 tests: 192 contract (including fuzz and invariant), 53 simulator, 48 script and 49 app. A reviewer’s mutation run caught 39 of 42 planted bugs, and the survivors now have exact-boundary tests.',
  },
  lastword: {
    plain: 'An estate vault for crypto and AI agents. Your phone sends a heartbeat; when it stops, your heirs are paid on four networks and your AI agent’s spending key is deleted.',
    edges: ['heartbeats (a key that can do nothing else)', 'due vaults, checked every 20 minutes', 'MPC-signed payouts, relayed'],
    hard: {
      title: 'Let an AI agent spend, within limits, and never after you’re gone.',
      problem: 'Agents now hold wallets. A prompt-injected agent will happily pay an attacker, and an agent that outlives its owner keeps spending.',
      solution: [
        'An agent can only call agent_pay, with a NEAR key scoped to that one method. Every payment then passes policy_check: the vault must be alive, the receiver allow-listed, and the amount under both the per-payment and rolling daily caps.',
        'The moment the vault stops being alive, every agent payment is refused, and settlement deletes the agent key.',
        'On the live contract, a prompt-injected agent is refused by the wallet wrapper, and again by the contract itself with the wrapper switched off. An offline seven-attack suite stops six attacks outright and holds the seventh to the daily cap.',
      ],
      code: { file: 'contracts/dmw/src/lib.rs', lang: 'rust', src: 'lastword.rs', public: true, url: 'https://github.com/bigbenny1231/Will-wallet/blob/3c06ea8367648c2ca436e49a9263f36e7945a2b4/contracts/dmw/src/lib.rs#L2032-L2054' },
    },
    tests: '170+ Rust contract tests, an offline seven-attack suite, and eight documented review passes by reviewers who hadn’t written the code, with every Critical and High finding fixed and covered by a named regression test.',
  },
  'driven-grow': {
    plain: 'A working lab runs its tasks, shifts, reports and stockroom from the phones staff already carry, installed from a link. It keeps working with no signal and syncs when the connection comes back.',
    edges: ['RPCs with an op id, queued while offline', 'row-level security tested role by role', 'a preview deploy for every change'],
    hard: {
      title: 'Never lose a count when the stockroom has no signal.',
      problem: 'Phones drop signal in parts of the building. Retrying blindly can double-apply a stock count, and sending things out of order can corrupt a report.',
      solution: [
        'Writes made without signal go into an outbox. Items run first-in, first-out within a lane (a task, a report, a stock item), with up to three lanes in parallel.',
        'Network errors back off: 5 s, 15 s, 60 s, then every 5 minutes. Every item carries an op id, so a retry after an unknown outcome is applied exactly once.',
        'Items belong to the person who queued them; nobody else’s session sends them. The engine is a plain object, unit tested with fake timers.',
      ],
      code: { file: 'src/lib/outbox/outbox.ts (excerpt)', lang: 'typescript', src: 'driven-grow.ts', public: false },
    },
    tests: '201 unit and integration test files, 45 SQL test files and 11 Playwright suites, including a full “day in the life” story.',
  },
  civicard: {
    plain: 'Look up any U.S. federal officeholder’s votes, bills and money, in plain English. Every fact links to the official source it came from, and a human editor approves every explanation before it publishes.',
    edges: ['exact bytes fetched, hashed and archived', 'facts, each with a source ID', 'verified, human-approved explanations'],
    hard: {
      title: 'Make it impossible to publish a fact from an unofficial source.',
      problem: 'An app-level check can be forgotten by the next script, pipeline or AI research wave. A records site lives or dies on every fact tracing to an official source.',
      solution: [
        'The rule lives in the database. A trigger on the source table rejects any URL whose domain isn’t on the allow-list of official domains (subdomains included), whoever is writing.',
        'Each source row is keyed by a hash of the URL and the exact bytes retrieved, with an archived copy.',
        'A later migration derives the domain from the URL inside the trigger itself, because Postgres hasn’t computed generated columns yet when a BEFORE trigger runs: a subtle bug, caught and fixed.',
      ],
      code: { file: 'db/migrations/0001_core.sql (excerpt)', lang: 'sql', src: 'civicard.sql', public: false },
    },
    tests: 'A CI pipeline on every change, plus the database-level allow-list itself.',
  },
};

// "How I think": the approach layer, each principle backed by real projects.
export const principles = [
  { k: 'Scope', t: 'Ship the smallest real thing first, then widen it.', d: 'Every project starts as something you can open on a phone, at a real URL, as early as possible. Then it grows in steps you can see.', ev: [['Onair', 'onair', 'went from a front-end baseline on Nov 22 to a full Solana devnet stack on Dec 4'], ['Driven Grow', 'driven-grow', 'pilots its inventory app with staff first, with the full Lab Hub built and ready alongside it']] },
  { k: 'Security', t: 'Put the rules where they can’t be skipped.', d: 'In the contract, the database or the key itself, not in a screen someone can route around. When in doubt, the system refuses.', ev: [['Sntry.Fun', 'sntry', 'checks the badge inside every coin’s transfer'], ['Civicard', 'civicard', 'rejects unofficial sources in the database'], ['Heirloom', 'heirloom', 'reverts when the post-quantum check can’t answer']] },
  { k: 'People first', t: 'If it needs a wallet to understand, it isn’t done.', d: 'Most of your users will never install a crypto wallet. So every product has a way in that works from a link, in plain words.', ev: [['Heirloom', 'heirloom', 'runs the real contract in your browser, wallet-free'], ['LastWord', 'lastword', 'has a three-minute guest run'], ['Oath Table', 'oath-table', 'uses one-link invites with no account']] },
  { k: 'AI leverage', t: 'I direct a team of AI agents, and I own every decision.', d: 'I set the product and architecture rules and approve the spec before any code is written. AI builder agents write much of the code. Separate reviewer agents check it against the spec and can block it, and nothing merges until the tests pass. That’s how one accountable builder ships at team speed.', ev: [['Heirloom', 'heirloom', 'documents the whole workflow in its AI_USAGE.md'], ['LastWord', 'lastword', 'went through eight review passes by reviewers who hadn’t written the code']] },
];
