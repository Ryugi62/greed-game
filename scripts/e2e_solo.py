"""Headless solo run: landing -> Play now -> 3 rounds -> final -> creator.
Usage: e2e_solo.py BASE|local [shotdir]   ('local' serves ./public on loopback in-process; /api is absent there)"""
import sys, time, json, urllib.request, threading, functools, http.server
from playwright.sync_api import sync_playwright

base = sys.argv[1].rstrip('/'); shots = sys.argv[2] if len(sys.argv) > 2 else None
if base == 'local':
    h = functools.partial(http.server.SimpleHTTPRequestHandler, directory='public')
    srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), h)
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    base = 'http://127.0.0.1:%d' % srv.server_address[1]
    creator = '/creator.html'
else:
    creator = '/creator'

def total():
    try: return json.load(urllib.request.urlopen(base + '/api/ledger?t=' + str(time.time())))['stats'].get('testGames', 0)
    except Exception: return None

before = total()
with sync_playwright() as p:
    b = p.chromium.launch()
    ctx = b.new_context(viewport={'width': 375, 'height': 812}, device_scale_factor=2, has_touch=True, is_mobile=True)
    pg = ctx.new_page(); errs = []
    pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.on('console', lambda m: m.type == 'error' and errs.append(m.text))
    pg.goto(base + '/?test=1'); pg.wait_for_selector('#btn-play-now')
    if shots: pg.screenshot(path=f'{shots}/1-lobby.png')
    t0 = time.time(); pg.click('#btn-play-now'); pg.wait_for_selector('#btn-trust')
    print('first round after %.2fs' % (time.time() - t0))
    assert pg.evaluate('document.documentElement.scrollWidth') <= 375, 'horizontal scroll'
    if shots: pg.screenshot(path=f'{shots}/2-round.png')
    pg.click('#btn-betray'); pg.wait_for_selector('#my-payout', timeout=15000); print('r1', pg.inner_text('#status'))
    for val in ('40', '12'):
        pg.click('#btn-next'); pg.wait_for_selector('#slider')
        pg.fill('#slider', val); pg.dispatch_event('#slider', 'input'); pg.click('#btn-lock')
        pg.wait_for_selector('#my-payout', timeout=15000); print('r', pg.inner_text('#status'))
    pg.click('#btn-next'); pg.wait_for_selector('#share-card')
    print('final', pg.inner_text('#share-line'), '| total', pg.inner_text('#my-total'))
    time.sleep(1.5)
    pg.goto(base + creator); pg.wait_for_selector('#total-games', state='attached'); time.sleep(2.5)
    print('creator total shown', pg.inner_text('#total-games'), '| split', pg.inner_text('#split-note'))
    print('lines', pg.inner_text('#lines').replace('\n', ' / '))
    if shots: pg.screenshot(path=f'{shots}/3-creator.png', full_page=True)
    print('errors', errs); b.close()
print('ledger before', before, 'after', total())
