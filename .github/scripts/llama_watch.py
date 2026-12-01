import html
import json
import re
import sys

pat = re.compile(
    r'cve-|cwe-|ghsa-|vulnerab|heap.buffer.overflow|use.after.free|'
    r'out.of.bounds|integer overflow|double free|null pointer|denial of service|'
    r'sanitiz|memory safety|(?:fix|patch|correct|repair)[^\n]{0,60}(?:gguf|parser)|'
    r'(?:gguf|parser)[^\n]{0,60}(?:fix|patch|correct|repair)',
    re.I,
)


def clean(value):
    value = re.sub(r'https?://\S+', '[url]', str(value))
    return html.escape(value.strip()[:200])


releases = json.load(open(sys.argv[1]))
pinned = sys.argv[3] if len(sys.argv) > 3 else ''
pinned_release = json.load(open(sys.argv[4])) if len(sys.argv) > 4 else {}
cutoff = pinned_release.get('published_at') if isinstance(pinned_release, dict) else None
pin_match = re.match(r'^b(\d+)$', pinned)
pinned_num = int(pin_match.group(1)) if pin_match else None
hits = []
for release in releases:
    tag = release.get('tag_name') or ''
    tag_match = re.match(r'^b(\d+)$', tag)
    if not tag_match:
        continue
    published = release.get('published_at') or ''
    if cutoff and (
        (published and published <= cutoff)
        or (pinned_num is not None and int(tag_match.group(1)) <= pinned_num)
    ):
        continue
    for line in (release.get('body') or '').splitlines():
        if pat.search(line):
            hits.append(f'{tag}: {clean(line)}')
            break

advisories = json.load(open(sys.argv[2]))
adv = []
baselined = 0
if isinstance(advisories, list):
    for advisory in advisories:
        published = advisory.get('published_at') or ''
        if cutoff and published and published <= cutoff:
            baselined += 1
            continue
        adv.append(
            f"{clean(advisory.get('ghsa_id', ''))}: {clean(published)}: "
            f"{clean(advisory.get('summary', ''))}"
        )

print('### llama.cpp upstream security watch')
print()
print('Notify-only: review manually before pinning a new llama-server build.')
print()
if hits:
    print('Release notes with security keywords:')
    print('```text')
    for hit in hits[:15]:
        print(hit)
    print('```')
else:
    print(
        'No security keywords in releases after the pinned build.'
        if cutoff
        else 'No security keywords in the last 15 releases.'
    )
if adv:
    print()
    print(f'Advisories published after pinned build {clean(pinned) or "unknown"}:')
    print('```text')
    for advisory in adv[:10]:
        print(advisory)
    print('```')
else:
    print()
    print(
        f'No new advisories after pinned build {clean(pinned) or "unknown"} '
        f'({baselined} already baselined).'
    )
if not cutoff:
    print()
    print(
        'WARNING: pinned build not found or has no published_at; no baseline '
        'applied; all releases/advisories are treated as new.'
    )
print()
print(f'RELEASE_HITS: {len(hits)}')
print(f'ADVISORIES_NEW: {len(adv)}')
print(f'ADVISORIES_BASELINED: {baselined}')
