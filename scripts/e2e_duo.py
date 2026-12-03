"""S4: two real browsers (separate contexts = separate peers) play one realtime room on a deployed URL.
Host creates a room, guest joins by code over the public PeerJS broker, host starts, both play 3 rounds.
Pass = both reach the final card, guest saw host-resolved payouts, ledger +1 (host posts once).
Usage: e2e_duo.py BASE [shotdir]"""
import re, sys, time, json, urllib.request
from playwright.sync_api import sync_playwright

base = sys.argv[1].rstrip('/'); shots = sys.argv[2] if len(sys.argv) > 2 else None

def total():
    try: return json.load(urllib.request.urlopen(base + '/api/ledger?t=' + str(time.time())))['stats'].get('testGames', 0)
    except Exception: return None

def shot(pg, name):
    if shots: pg.screenshot(path=f'{shots}/{name}.png')

before = total()
with sync_playwright() as p:
    b = p.chromium.launch()
    mk = lambda: b.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2, has_touch=True, is_mobile=True)
    host, guest = mk().new_page(), mk().new_page()
    errs = {'host': [], 'guest': []}
    for name, pg in (('host', host), ('guest', guest)):
        pg.on('pageerror', lambda e, n=name: errs[n].append(str(e)))
        pg.on('console', lambda m, n=name: m.type == 'error' and errs[n].append(m.text))

    t0 = time.time()
    host.goto(base + '/?test=1'); host.click('#btn-friends'); host.fill('#nick', 'HostFan'); host.click('#btn-create')
    host.wait_for_selector('#room-code', timeout=20000)
    code = host.inner_text('#room-code').strip(); print('room code', code, 'after %.1fs' % (time.time() - t0))
    shot(host, 'duo-1-host-room')

    guest.goto(base + '/?test=1'); guest.click('#btn-friends'); guest.fill('#nick', 'GuestFan')
    guest.fill('#join-code', code); guest.dispatch_event('#join-code', 'input')
    guest.wait_for_selector('#btn-join:not([hidden])', timeout=5000); guest.click('#btn-join')
    t1 = time.time()
    host.wait_for_function("document.body.innerText.includes('GuestFan')", timeout=20000)
    print('host sees guest after %.1fs' % (time.time() - t1))
    shot(guest, 'duo-2-guest-lobby'); shot(host, 'duo-2-host-lobby')
    host.click('#btn-start')

    # round 1: host trusts, guest betrays
    for pg in (host, guest): pg.wait_for_selector('#btn-trust', timeout=15000)
    print('both in round 1')
    host.click('#btn-trust'); guest.click('#btn-betray')
    for pg in (host, guest): pg.wait_for_selector('#my-payout', timeout=30000)
    got = {'host': [], 'guest': []}
    def take(label):
        for n, pg in (('host', host), ('guest', guest)): got[n].append(int(pg.get_attribute('#my-payout', 'data-to')))
        print(label, 'host +%d | guest +%d' % (got['host'][-1], got['guest'][-1]))
    take('r1')
    assert got['guest'][0] > 0 and got['host'][0] == 0, 'a lone truster gets 0, the betrayer is paid'
    shot(guest, 'duo-3-guest-r1-result')
    # rounds 2, 3: only the host presses next; guest follows the host view
    for hv, gv in (('30', '45'), ('20', '10')):
        host.click('#btn-next')
        for pg in (host, guest): pg.wait_for_selector('#slider', timeout=20000)
        for pg, v in ((host, hv), (guest, gv)):
            pg.fill('#slider', v); pg.dispatch_event('#slider', 'input'); pg.click('#btn-lock')
        for pg in (host, guest): pg.wait_for_selector('#my-payout', timeout=30000)
        take('round')
    host.click('#btn-next')
    for pg in (host, guest): pg.wait_for_selector('#share-card', timeout=20000)
    time.sleep(2.5)  # let the count-up animation settle
    tot = {n: int(re.sub(r'[^0-9]', '', pg.inner_text('#my-total'))) for n, pg in (('host', host), ('guest', guest))}
    print('final totals', tot, 'round sums', {n: sum(v) for n, v in got.items()})
    assert all(tot[n] == sum(got[n]) for n in tot), 'final total must equal the sum of round payouts'
    print('total seconds %.1f' % (time.time() - t0))
    shot(host, 'duo-4-host-final'); shot(guest, 'duo-4-guest-final')
    time.sleep(3)
    print('errors', errs); b.close()
after = total()
print('ledger before', before, 'after', after)
assert before is not None and after == before + 1, 'ledger must grow by exactly 1'
print('PASS S4')
