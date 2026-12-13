"""Full arts only: for every Pokédex entry (national dex, Mega, regional forms) count the full-art cards that exist
(AR, SAR, MUR, MA, CHR, CSR, SSR, SEC; no SR/UR) and their Cardmarket price range.
Writes data/artprices.json = {"updated": iso, "p": {cid: eur|null}} and data/artindex.json = {entryId: [n, min, max]}.
OFFLINE=1 skips the price download and reuses the prices already saved."""
import json, os, re, glob, time, datetime, urllib.request, urllib.parse, urllib.error, concurrent.futures

FA = {'AR', 'SAR', 'MUR', 'MA', 'CHR', 'CSR', 'SSR', 'SEC'}   # SR and UR excluded by choice
SKIP_SETS = {'sv3pt5', 'SV2a'}   # 151 (international and Japanese) excluded by choice
ents = json.load(open('data/pokedex.json', encoding='utf-8'))
try: old = json.load(open('data/artprices.json', encoding='utf-8')).get('p', {})
except Exception: old = {}

MEGA = re.compile(r'^(M |Mega |メガ)'); REG = re.compile(r'Alolan|Galarian|Hisuian|Paldean|アローラ|ガラル|ヒスイ|パルデア')
RK = {'Alola': r'Alolan|アローラ', 'Galar': r'Galarian|ガラル', 'Hisui': r'Hisuian|ヒスイ', 'Paldea': r'Paldean|パルデア'}
def relevant(e, lst):   # same rule as relevant() in app.js
    if e['group'] == 'mega':
        has = lambda c, l: re.search(rf'(?<![A-Za-z]){l}(?![A-Z])', re.sub(r'^M ', '', c['n']))
        megas = [c for c in lst if MEGA.search(c['n'])]; suf = re.search(r' (X|Y|Z)$', e['name'])
        if not suf: return megas
        own = [c for c in megas if has(c, suf.group(1))]
        return own or [c for c in megas if not any(has(c, l) for l in 'XYZ')]
    if e['group'] == 'regional':
        return [c for c in lst if re.search(RK[e['region']], c['n'])]
    return [c for c in lst if not MEGA.search(c['n']) and not REG.search(c['n'])] or lst

cards, per = {}, {}
for e in ents:
    f = f"data/cards/{e['dex']:04d}.json"
    if not os.path.exists(f): per[e['id']] = []; continue
    lst = json.load(open(f, encoding='utf-8'))
    arts = [c for c in relevant(e, lst) if c['rc'] in FA and c['sid'] not in SKIP_SETS and 'VMAX' not in c['n']]   # no VMAX cards
    per[e['id']] = [c['src'] + ':' + c['id'] for c in arts]
    for c in arts: cards[c['src'] + ':' + c['id']] = c

def get(url):
    for attempt in range(3):
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers={'User-Agent': 'gotta-catch-em-all-pokedex'}), timeout=40) as r: return json.load(r)
        except urllib.error.HTTPError as e:
            if e.code == 404: return None
        except Exception: pass
        time.sleep(2 + attempt * 3)
    raise RuntimeError(url)
cm = lambda p: (p or {}).get('trend') or (p or {}).get('avg') or (p or {}).get('avg30') or None
def price(cid):
    c = cards[cid]
    if c['src'] == 'jp' or c.get('tdx'):
        lang, tid = ('ja', c['id']) if c['src'] == 'jp' else ('en', c['tdx'])
        j = get(f'https://api.tcgdex.net/v2/{lang}/cards/{urllib.parse.quote(tid)}')
        if not j: return None
        p = cm((j.get('pricing') or {}).get('cardmarket'))
        for v in j.get('variants_detailed') or []:
            p = p or cm((v.get('pricing') or {}).get('cardmarket'))
        return p
    j = get(f'https://api.pokemontcg.io/v2/cards/{urllib.parse.quote(c["id"])}')
    pr = ((j or {}).get('data') or {}).get('cardmarket', {}).get('prices') or {}
    return pr.get('trendPrice') or pr.get('averageSellPrice') or None

prices = {k: old.get(k) for k in cards}
if not os.environ.get('OFFLINE'):
    ok = 0
    with concurrent.futures.ThreadPoolExecutor(8) as ex:
        for cid, fut in [(k, ex.submit(price, k)) for k in cards]:
            try: p = fut.result(); prices[cid] = round(p, 2) if p else None; ok += 1
            except Exception: pass   # keep the last known price
    print('prices fetched', ok, 'of', len(cards))
json.dump({'updated': datetime.datetime.now(datetime.timezone.utc).isoformat(timespec='seconds'), 'p': prices},
          open('data/artprices.json', 'w'), ensure_ascii=False, separators=(',', ':'))
idx = {}
for eid, l in per.items():
    ps = [prices[k] for k in l if prices.get(k)]
    idx[eid] = [len(l), min(ps) if ps else None, max(ps) if ps else None]
json.dump(idx, open('data/artindex.json', 'w'), separators=(',', ':'))
# full list per entry for the PDF export of the Mancanti: [src, set, number, total, rarity, price], cheapest first
lst = {eid: sorted([[cards[k]['src'], cards[k]['set'], cards[k]['no'], cards[k].get('tot'), cards[k]['rc'], prices.get(k)] for k in l],
                   key=lambda r: (r[5] is None, r[5] or 0)) for eid, l in per.items() if l}
json.dump(lst, open('data/artlist.json', 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
print('full arts:', len(cards), 'cards for', sum(1 for v in idx.values() if v[0]), 'of', len(idx), 'entries;', sum(1 for v in prices.values() if v), 'with a price')
