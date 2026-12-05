#!/usr/bin/env python3
"""Refresh research/commits-2026.json from GitHub (counts and dates only).

Counts only commits made by Andrew or the AI coding agents he directs. Automated commits from bots
(dependabot, CI and keeper bots, deploy bots) and this portfolio repo itself are excluded.
  python3 src/fetch-commits.py             # fetch from GitHub, window Jan 1 to today
  python3 src/fetch-commits.py --raw FILE --to YYYY-MM-DD   # rebuild from a saved raw dump (never committed)
"""
import json, subprocess, sys
from collections import defaultdict, Counter
from datetime import datetime, date, timedelta
from zoneinfo import ZoneInfo
from pathlib import Path

TZ = ZoneInfo('America/New_York')
ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / 'research' / 'commits-2026.json'
PORT = {
    'sntryteam': 'sntry', 'apex.fun': 'apex-fun', 'onair': 'onair',
    'Oathtable': 'oath-table', 'Heirloom': 'heirloom', 'Will-wallet': 'lastword',
    'Driven-grow': 'driven-grow', 'Civicard': 'civicard',
}
YEAR = 2026
SKIP_REPOS = {'portfolio'}

def is_bot(name, login):
    s = f'{name} {login}'.lower()
    return 'bot' in s or 'github-actions' in s

def main():
    args = sys.argv[1:]
    raw = args[args.index('--raw') + 1] if '--raw' in args else None
    to = args[args.index('--to') + 1] if '--to' in args else None
    today = datetime.now(TZ).date()
    end = date.fromisoformat(to) if to else (today if today.year == YEAR else date(YEAR, 12, 31))
    start = date(YEAR, 1, 1)
    items = []  # (repo, iso, name, login)
    if raw:
        for name, v in json.loads(Path(raw).read_text())['repos'].items():
            for c in v['commits']:
                items.append((name, c['date'], c.get('name') or '', c.get('login') or ''))
    else:
        repos = json.loads(subprocess.check_output(
            ['gh', 'repo', 'list', 'bigbenny1231', '--limit', '200', '--json', 'name,isEmpty'], text=True))
        for r in repos:
            if r.get('isEmpty'):
                continue
            name = r['name']
            cmd = ['gh', 'api', '--paginate',
                   f'repos/bigbenny1231/{name}/commits?per_page=100&since={YEAR}-01-01T00:00:00Z&until={YEAR+1}-01-01T00:00:00Z',
                   '--jq', '.[] | [.commit.author.date, .commit.author.name, (.author.login // "")] | @tsv']
            p = subprocess.run(cmd, capture_output=True, text=True)
            if p.returncode != 0:
                print('skip', name, p.stderr[-200:], file=sys.stderr)
                continue
            for line in p.stdout.splitlines():
                iso, nm, login = (line.split('\t') + ['', ''])[:3]
                items.append((name, iso, nm, login))
    recs = []; bots = 0
    for name, iso, nm, login in items:
        if name in SKIP_REPOS:
            continue
        if is_bot(nm, login):
            bots += 1
            continue
        dt = datetime.fromisoformat(iso.replace('Z', '+00:00')).astimezone(TZ)
        if start <= dt.date() <= end:
            recs.append({'repo': name, 'slug': PORT.get(name), 'day': dt.date().isoformat(), 'iso': iso})
    print(f'kept {len(recs)}, skipped {bots} bot commits', file=sys.stderr)

    by_day = defaultdict(lambda: defaultdict(int))
    by_month = Counter(); last = {}
    for r in recs:
        key = r['slug'] or 'other'
        by_day[r['day']][key] += 1
        by_day[r['day']]['_t'] += 1
        by_month[r['day'][:7]] += 1
        if key not in last or r['iso'] > last[key]:
            last[key] = r['iso']

    slugs = list(PORT.values())
    days_out = []
    for iso in sorted(by_day):
        entry = {'d': iso, 't': by_day[iso]['_t']}
        for s in slugs + ['other']:
            n = by_day[iso][s]
            if n:
                entry[s] = n
        days_out.append(entry)

    per_slug = {s: sum(1 for r in recs if r['slug'] == s) for s in slugs}
    other = sum(1 for r in recs if not r['slug'])
    per_slug['other'] = other
    busiest = max(by_day.items(), key=lambda kv: kv[1]['_t'])
    longest = cur = 0
    best_end = None
    d = start
    while d <= end:
        if d.isoformat() in by_day:
            cur += 1
            if cur > longest:
                longest, best_end = cur, d
        else:
            cur = 0
        d += timedelta(days=1)
    last30 = sum(by_day[(end - timedelta(days=i)).isoformat()]['_t'] for i in range(30)
                 if (end - timedelta(days=i)).isoformat() in by_day)
    monthly = {f'{YEAR}-{i:02d}': by_month[f'{YEAR}-{i:02d}'] for i in range(1, 13)}
    summary = {
        'year': YEAR, 'from': start.isoformat(), 'to': end.isoformat(),
        'timezone': 'America/New_York',
        'total': len(recs), 'portfolio': sum(per_slug[s] for s in slugs),
        'other': other, 'activeDays': len(by_day), 'last30': last30,
        'longestStreak': longest,
        'longestStreakEnded': best_end.isoformat() if best_end else None,
        'busiestDay': busiest[0], 'busiestCount': busiest[1]['_t'],
        'monthly': monthly, 'perSlug': per_slug, 'lastIso': last, 'days': days_out,
        'fetchedAt': datetime.now(TZ).isoformat(), 'excludes': 'bot commits and the portfolio repo',
    }
    OUT.parent.mkdir(parents=True, exist_ok=True)
    OUT.write_text(json.dumps(summary))
    print(f"wrote {OUT} total={summary['total']} portfolio={summary['portfolio']} other={other}")

if __name__ == '__main__':
    main()
