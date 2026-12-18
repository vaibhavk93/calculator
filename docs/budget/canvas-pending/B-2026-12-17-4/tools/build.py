import sys
sys.path.insert(0, '/private/tmp/claude-502/-Users-vaibhavkumawat-Desktop-Personal-Cowork-Calculator/bf733ef5-a8cf-4948-b4f2-0bf4a816b1b1/scratchpad/tools')
from lib import *

CH = CHEV
ROWSTYLE = 'display:flex;align-items:center;gap:12px;padding:13px 18px;min-height:56px'
changed = {}   # stem -> list of section notes
new_boards = []  # (stem, title, h)

# ------------------------------------------------------------------ F10-9a Settings (Q86, Q87)
for th in ('dark', 'light'):
    t = read_live('F10-9a-Settings', th)
    op = fmt('<div style="%s">' % ROWSTYLE, th)
    i = t.rindex(op)
    assert 'Numbers' in t[i:i + 900]
    t = t[:i] + fmt('<a href="~F10-12-Numbers~" style="color:inherit;text-decoration:none;%s">' % ROWSTYLE, th) + t[i + len(op):]
    end = '</svg></div></div></div>\n</x-dc>'
    assert t.count(end) == 1
    priv = row('lock', 'Privacy', 'Lock Calc, hide in recent apps', '<span style="font-size:15px;text-align:right">Off</span>' + CH, href='F10-13-Privacy', sec='privacy')
    t = t.replace(end, '</svg></a>' + fmt(priv, th) + '</div></div>\n</x-dc>')
    write_out('F10-9a-Settings', th, t)
changed['F10-9a-Settings'] = ['list · Numbers row opens its page (F10-12); Privacy row added (F10-13) · Q86, Q87 (D10-1, D10-2)']

# ------------------------------------------------------------------ Reminders (Q90, Q95)
def bar(blocks):
    s = ''.join('<span style="position:absolute;left:%.1f%%;top:0;bottom:0;width:%.1f%%;background:@meta@;opacity:.5"></span>' % (a / .24, (b - a) / .24) for a, b in blocks)
    return ('<div class="pad" style="padding-top:4px"><div style="font-size:14px;color:@lbl@" data-sec="summary">Reminders ring at</div>'
            '<div class="mn" style="font-size:30px;font-weight:500;line-height:1.1;margin-top:2px;color:@ink@">09:00</div>'
            '<div style="position:relative;height:10px;background:@trk@;border-radius:4px;margin-top:14px;overflow:hidden">%s</div>'
            '<span style="position:relative;display:block;height:0"><span style="position:absolute;top:-14px;height:18px;left:37.5%%;width:2px;background:@ink@"></span></span></div>' % s)

def inp_time(label, val):
    return ('<span style="flex:1;min-width:0"><span class="meta" style="display:block;margin-bottom:4px">%s</span>'
            '<span class="inp mn" style="display:flex;align-items:center;color:@ink@">%s</span></span>' % (label, val))

def reliable_row(title, meta):
    return ('<div style="display:flex;align-items:center;gap:12px;padding:3px 18px;min-height:42px"><span style="flex:none;width:18px;height:18px;border-radius:50%%;'
            'border:1.5px solid @meta@;box-sizing:border-box"></span><span class="grow" style="min-width:0"><span style="display:block;font-size:15px">%s</span>'
            '<span class="meta" style="display:block">%s</span></span></div>' % (title, meta))

def rem_body(quiet=True, qfrom='22:00', quntil='07:00', note=False, sent=False):
    blocks = [(0, 7), (22, 24)] if (quiet and not note) else ([(8, 10)] if quiet else [])
    b = '<div class="ph">' + hd('F10-9a-Settings', 'Reminders') + '<div style="flex:1;min-height:0;overflow:hidden">' + bar(blocks)
    b += sect('Reminder time')
    b += row('clock', '<span data-sec="time">Bills and Due items ring at</span>', '', '<span class="mn" style="font-size:15px;text-align:right">09:00</span>' + CH).replace('<span class="meta" style="display:block"></span>', '')
    b += sect('Quiet hours', 22)
    b += row('moon', 'Keep reminders quiet', 'One inside these hours waits until they end', switch(quiet), href=('F10-9b-Reminders-Quiet-Off' if quiet else 'F10-9-Reminders'), sec='quiet')
    if quiet:
        b += '<div style="display:flex;gap:10px;padding:4px 18px 0">' + inp_time('From', qfrom) + inp_time('Until', quntil) + '</div>'
    if note:
        b += '<p class="err" role="alert" data-sec="quiet-note" style="padding:4px 18px 0">' + WARN_SVG + '<span>09:00 is inside quiet hours. It rings at 10:00.</span></p>'
    b += ('<div style="display:flex;align-items:baseline;gap:8px;padding:12px 18px 0"><h2 style="margin:0;font-size:16px;font-weight:600" class="grow">Reliable reminders</h2>'
          '<span class="meta" style="color:@warn@;display:inline-flex;align-items:center;gap:4px">' + WARN_SVG.replace('margin-top:3px', 'margin-top:0') + 'Not checked</span></div>')
    b += '<div data-sec="phone-settings">'
    b += reliable_row('Notifications', 'Allow Calc to show them')
    b += reliable_row('Alarms and reminders', 'Allow Calc to set them')
    b += reliable_row('Battery', 'No restrictions for Calc')
    b += reliable_row('Autostart', 'On, on phones that have it')
    b += '</div>'
    b += '<div class="pad" style="padding-top:6px"><a class="btn" data-sec="test" href="~F10-9d-Reminders-Test-Sent~">Send a test reminder</a></div>'
    b += '</div>'
    if sent:
        b += toast('Test reminder sent. Look for it in your notifications.', None, '', 55, bottom=24)
    b += '</div>'
    return b

def rem_write(stem, title, **kw):
    for th in ('dark', 'light'):
        write_out(stem, th, page_text('F10-9-Reminders', th, title, rem_body(**kw)))

rem_write('F10-9-Reminders', 'Settings, Reminders')
changed['F10-9-Reminders'] = ['phone-settings / test · "Phone settings" row replaced by the four settings and "Send a test reminder" on the page · Q90 (D10-6)',
                              'quiet · switch opens the off state (F10-9b) · Q95']
rem_write('F10-9b-Reminders-Quiet-Off', 'Settings, Reminders, quiet hours off', quiet=False)
rem_write('F10-9c-Reminders-Quiet-Note', 'Settings, Reminders, ring time inside quiet hours', quiet=True, qfrom='08:00', quntil='10:00', note=True)
rem_write('F10-9d-Reminders-Test-Sent', 'Settings, Reminders, test sent', sent=True)
new_boards += [('F10-9b-Reminders-Quiet-Off', '● NEW F10-9b · Reminders, quiet hours off', 844),
               ('F10-9c-Reminders-Quiet-Note', '● NEW F10-9c · Reminders, 09:00 inside quiet hours', 844),
               ('F10-9d-Reminders-Test-Sent', '● NEW F10-9d · Reminders, test sent', 844)]
# F10-9c reachable: the From/Until fields on F10-9 open it (a field change). Link From time on F10-9 to F10-9c
for th in ('dark', 'light'):
    p = OUTP + stem_for('F10-9-Reminders', th) + '.dc.html'
    t = open(p).read()
    a = fmt('<span class="inp mn" style="display:flex;align-items:center;color:@ink@">22:00</span>', th)
    assert t.count(a) == 1
    t = t.replace(a, fmt('<a class="inp mn" data-sec="quiet-from" href="~F10-9c-Reminders-Quiet-Note~" style="display:flex;align-items:center;color:@ink@;text-decoration:none">22:00</a>', th))
    open(p, 'w').write(t)

# ------------------------------------------------------------------ Numbers, Privacy (Q86, Q87)
def opt_row(label, sample, on):
    dot = ('<span style="flex:none;width:22px;height:22px;border-radius:50%%;box-sizing:border-box;border:2px solid %s;display:flex;align-items:center;justify-content:center">%s</span>'
           % ('@acc@' if on else '@meta@', '<i style="width:10px;height:10px;border-radius:50%;background:@acc@"></i>' if on else ''))
    return ('<a href="~F10-12-Numbers~" role="radio" aria-checked="%s" style="color:inherit;text-decoration:none;display:flex;align-items:center;gap:12px;padding:10px 18px;min-height:56px">%s'
            '<span class="grow" style="min-width:0"><span style="display:block;font-size:15px">%s</span></span><span class="mn" style="font-size:15px">%s</span></a>'
            % ('true' if on else 'false', dot, label, sample))

def pick_row(ic, label, hint, value):
    return row(ic, label, hint, '<span style="font-size:15px;text-align:right">%s</span>' % value + CH, href='F10-12-Numbers')

numbers_body = ('<div class="ph">' + hd('F10-9a-Settings', 'Numbers') + '<div style="flex:1;min-height:0;overflow:hidden">'
                + sect('Grouping', 8) + '<div role="radiogroup" aria-label="Grouping">' + opt_row('Indian', '12,34,567.89', True) + opt_row('International', '1,234,567.89', False) + '</div>'
                + sect('Decimals and copying')
                + '<a href="~F10-12-Numbers~" style="color:inherit;text-decoration:none;%s"><span class="grow" style="min-width:0"><span style="display:block;font-size:15px">Decimal places</span>'
                  '<span class="meta" style="display:block">Auto drops .00 on whole money amounts</span></span><span style="font-size:15px;text-align:right">Auto</span>%s</a>' % (ROWSTYLE, CH)
                + '<a href="~F10-12-Numbers~" style="color:inherit;text-decoration:none;%s"><span class="grow" style="min-width:0"><span style="display:block;font-size:15px">Copying numbers</span>'
                  '<span class="meta" style="display:block">1,50,000 or 150000</span></span><span style="font-size:15px;text-align:right">Ask each time</span>%s</a>' % (ROWSTYLE, CH)
                + '</div></div>')
privacy_body = ('<div class="ph">' + hd('F10-9a-Settings', 'Privacy') + '<div style="flex:1;min-height:0;overflow:hidden">'
                + row('lock', 'Lock Calc', 'Asks for your fingerprint, face or screen lock when Calc opens, and after a minute away', switch(False), href='F10-13-Privacy', sec='lock')
                + row('eyeoff', 'Hide Calc in recent apps', 'Shows a blank card in the app switcher. Screenshots of Calc are blocked too', switch(False), href='F10-13-Privacy', sec='recents')
                + '</div></div>')
for th in ('dark', 'light'):
    write_out('F10-12-Numbers', th, page_text('F10-9a-Settings', th, 'Settings, Numbers', numbers_body))
    write_out('F10-13-Privacy', th, page_text('F10-9a-Settings', th, 'Settings, Privacy', privacy_body))
new_boards += [('F10-12-Numbers', '● NEW F10-12 · 5 Numbers', 844), ('F10-13-Privacy', '● NEW F10-13 · 6 Privacy', 844)]

# ------------------------------------------------------------------ Backup (Q85, Q88, Q93, Q96)
def backup_variant(th, variant):
    t = read_live('F10-10-Backup', th)
    head, body = t.split('</helmet>')
    s0 = body.index(fmt('<div class="pad" style="padding-top:12px"><label class="meta">Passphrase <span', th))
    btn = fmt('<div class="pad" style="padding-top:12px"><a class="btn2" href="#">Save backup</a></div>', th)
    s1 = body.index(btn)
    fields = body[s0:s1]
    locked = variant == 'locked'
    lock = fmt(row('lock', 'Lock it with a passphrase', 'Optional. Without one, anyone who has the file can read it', switch(locked),
                   href=('F10-10-Backup' if locked else 'F10-10c-Backup-Locked'), sec='passphrase'), th)
    newbtn = fmt('<div class="pad" style="padding-top:12px"><a class="btn" data-sec="save" href="#">Save backup</a></div>', th)
    body = body[:s0] + lock + (fields if locked else '') + newbtn + body[s1 + len(btn):]
    # weekly + restore wording
    for old, new in [('<span class="meta" style="display:block">Kept on this phone only</span>',
                      '<span class="meta" style="display:block">Not locked. Kept on this phone only, so copy it elsewhere too</span>'),
                     ('<span class="meta" style="display:block">Replaces what is on this phone</span>',
                      '<span class="meta" style="display:block">Replaces what is on this phone. A safety copy waits 7 days for Undo</span>')]:
        assert body.count(old) == 1, old
        body = body.replace(old, new)
    # restore row becomes a link to the passphrase sheet
    k = body.index('Choose a backup file')
    op = fmt('<div style="%s">' % ROWSTYLE, th)
    i = body.rindex(op, 0, k)
    body = body[:i] + fmt('<a data-sec="restore" href="~F10-10b-Backup-Wrong-Passphrase~" style="color:inherit;text-decoration:none;%s">' % ROWSTYLE, th) + body[i + len(op):]
    j = body.index('</svg></div>', k)
    body = body[:j] + '</svg></a>' + body[j + len('</svg></div>'):]
    if variant == 'first':
        a = fmt('8 Dec<span style="font-size:20px;color:@sum2@"> · 6 days ago</span>', th)
        assert body.count(a) == 1
        body = body.replace(a, 'Never')
        assert body.count('width:86%') == 1
        body = body.replace('width:86%', 'width:0%')
    if variant == 'wrong':
        sheet = fmt(
            '<div class="scrim"></div><div class="sht"><div class="hd" style="padding-top:13px"><h1 class="t grow">Open backup</h1><a class="x" href="~F10-10-Backup~" aria-label="Close">✕</a></div>'
            '<div class="pad"><div class="meta">calc-backup-8-dec.calcbackup</div></div>'
            '<div class="pad" style="padding-top:12px"><label class="meta">Passphrase <span style="color:@bad@">*</span></label>'
            '<div class="inp bad" style="margin-top:4px;display:flex;align-items:center">••••••••</div>' + err("That passphrase doesn't open this file. Check it and try again.") + '</div>'
            '<div class="pad" style="padding-top:16px"><a class="btn" data-sec="unlock" href="~F10-10b-Backup-Wrong-Passphrase~">Open backup</a></div></div>', th)
        e = body.rindex('</div>', 0, body.index('</x-dc>'))
        body = body[:e] + sheet + body[e:]
    return head + '</helmet>' + body

for th in ('dark', 'light'):
    write_out('F10-10-Backup', th, backup_variant(th, 'default'))
    write_out('F10-10a-Backup-First-Use', th, re.sub(r'<title>.*?</title>', '<title>Backup, first use%s</title>' % ('' if th == 'dark' else ', light'), backup_variant(th, 'first'), count=1))
    write_out('F10-10b-Backup-Wrong-Passphrase', th, re.sub(r'<title>.*?</title>', '<title>Backup, wrong passphrase%s</title>' % ('' if th == 'dark' else ', light'), backup_variant(th, 'wrong'), count=1))
    write_out('F10-10c-Backup-Locked', th, re.sub(r'<title>.*?</title>', '<title>Backup, with a passphrase%s</title>' % ('' if th == 'dark' else ', light'), backup_variant(th, 'locked'), count=1))
changed['F10-10-Backup'] = ['backup · two required passphrase fields replaced by Save backup and an optional "Lock it with a passphrase" switch · Q85 (D10-3)',
                            'weekly · "Not locked. Kept on this phone only, so copy it elsewhere too" · Q93 (D10-9)',
                            'restore · "A safety copy waits 7 days for Undo" · Q88 (D10-4)']
new_boards += [('F10-10a-Backup-First-Use', '● NEW F10-10a · 3 Backup, first use', 912),
               ('F10-10b-Backup-Wrong-Passphrase', '● NEW F10-10b · 3 Backup, wrong passphrase', 912),
               ('F10-10c-Backup-Locked', '● NEW F10-10c · 3 Backup, with a passphrase', 912)]

# ------------------------------------------------------------------ Bank messages (Q89, Q91, Q92)
CHIP_REVIEW = '<span class="chip" style="min-height:38px;pointer-events:none;border-color:@acc@;border-width:2px;color:@ink@;background:@surf@;font-weight:500">Review first</span>'
CHIP_AUTO = '<span class="chip" style="min-height:38px;pointer-events:none;">Auto-add the confident ones</span>'
PARA = '<p class="meta" style="margin:8px 0 0;font-size:12.5px;line-height:1.4">Payments wait in your list. Nothing is added until you approve it.</p>'
DELROW_OPEN = '<a href="#" style="display:flex;align-items:center;justify-content:center;gap:8px;min-height:44px;margin:20px 18px 0;color:@bad@;font-size:14px;font-weight:600;text-decoration:none">'

def bank_variant(th, variant):
    t = read_live('F10-11-Bank-Messages-Settings', th)
    g = 'display:inline-flex;align-items:center;min-height:44px"><span class="mn"'
    assert t.count(g) == 2
    t = t.replace(g, 'display:inline-flex;align-items:center;gap:4px;min-height:44px"><span class="mn"')
    pairs = []
    if variant == 'default':
        pairs = [(CHIP_AUTO, '<a class="chip" data-sec="mode" href="~F10-11c-Auto-Add-On~" style="min-height:38px">Auto-add the confident ones</a>'),
                 (DELROW_OPEN, DELROW_OPEN.replace('href="#"', 'href="~F10-11a-Messages-Deleted~"'))]
    if variant == 'auto':
        pairs = [(CHIP_REVIEW + CHIP_AUTO,
                  '<a class="chip" href="~F10-11-Bank-Messages-Settings~" style="min-height:38px">Review first</a>'
                  '<a class="chip" data-sec="mode" href="~F10-11c-Auto-Add-On~" style="min-height:38px;border-color:@acc@;border-width:2px;color:@ink@;background:@surf@;font-weight:500">Auto-add the confident ones</a>'),
                 (PARA, '<p class="meta" style="margin:8px 0 0;font-size:12.5px;line-height:1.4">Confident payments are added at once, with Undo for 6 seconds. If you undo 2 of the last 10, '
                        '<a href="~F10-11d-Auto-Add-Switched-Off~" style="color:@accT@">Calc goes back to Review first</a>.</p>'),
                 (DELROW_OPEN, DELROW_OPEN.replace('href="#"', 'href="~F10-11a-Messages-Deleted~"'))]
    if variant == 'off':
        alert = ('<div role="alert" class="alert" data-sec="auto-off" style="margin:8px 18px 0"><span style="color:@warn@;display:flex;flex:none">'
                 '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" aria-hidden="true"><path d="M12 4l8.5 15H3.5L12 4Z" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"></path>'
                 '<path d="M12 10v4" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"></path><circle cx="12" cy="16.6" r="1" fill="currentColor"></circle></svg></span>'
                 '<span class="grow" style="min-width:0"><b style="display:block;font-weight:600">Auto-add switched itself off</b>'
                 '<span class="meta" style="display:block">You undid 2 of the last 10, so payments wait for your OK again.</span></span></div>')
        pairs = [('<div class="pad" style="padding-top:4px"><div style="display:flex;gap:6px;flex-wrap:wrap">' + CHIP_REVIEW,
                  alert + '<div class="pad" style="padding-top:8px"><div style="display:flex;gap:6px;flex-wrap:wrap">' + CHIP_REVIEW),
                 (CHIP_AUTO, '<a class="chip" data-sec="mode" href="~F10-11c-Auto-Add-On~" style="min-height:38px">Auto-add the confident ones</a>'),
                 (DELROW_OPEN, DELROW_OPEN.replace('href="#"', 'href="~F10-11a-Messages-Deleted~"'))]
    if variant == 'deleted':
        pairs = [('<div class="mn" style="font-size:30px;font-weight:500;line-height:1.1;margin-top:2px;color:@ink@">47</div>', '<div class="mn" style="font-size:30px;font-weight:500;line-height:1.1;margin-top:2px;color:@ink@">0</div>'),
                 ('width:79%', 'width:0%'),
                 ('<span class="mn" style="color:@ink@">37</span> recognised', '<span class="mn" style="color:@ink@">0</span> recognised'),
                 ('<span class="mn" style="color:@ink@">6</span> need a look', '<span class="mn" style="color:@ink@">0</span> need a look'),
                 ('<span class="mn" style="color:@ink@">4</span> not an expense', '<span class="mn" style="color:@ink@">0</span> not an expense'),
                 (CHIP_AUTO, '<a class="chip" data-sec="mode" href="~F10-11c-Auto-Add-On~" style="min-height:38px">Auto-add the confident ones</a>')]
    t = edit(None, th, pairs, base=t)
    if variant == 'deleted':
        i = t.index(fmt(DELROW_OPEN, th)); j = t.index('</a>', i) + 4
        t = t[:i] + t[j:]
        e = t.rindex('</div>', 0, t.index('</x-dc>'))
        t = t[:e] + fmt(toast('Deleted 47 messages', 'Undo', 'F10-11-Bank-Messages-Settings', 70, bottom=24), th) + t[e:]
    if variant != 'default':
        title = {'auto': 'Bank messages, auto-add', 'off': 'Bank messages, auto-add switched off', 'deleted': 'Bank messages, deleted'}[variant]
        t = re.sub(r'<title>.*?</title>', '<title>%s%s</title>' % (title, '' if th == 'dark' else ', light'), t, count=1)
    return t

for th in ('dark', 'light'):
    write_out('F10-11-Bank-Messages-Settings', th, bank_variant(th, 'default'))
    write_out('F10-11a-Messages-Deleted', th, bank_variant(th, 'deleted'))
    write_out('F10-11c-Auto-Add-On', th, bank_variant(th, 'auto'))
    write_out('F10-11d-Auto-Add-Switched-Off', th, bank_variant(th, 'off'))
changed['F10-11-Bank-Messages-Settings'] = ['mode · "Auto-add the confident ones" opens its state (F10-11c) · Q92 (D10-8)',
                                            'delete · "Delete captured messages" opens the deleted state with a 6-second Undo (F10-11a) · Q89 (D10-5)']

payee_body = ('<div class="ph">' + hd('F7-7-Rules', 'Blinkit') + '<div style="flex:1;min-height:0;overflow:hidden">'
              '<div class="pad" style="padding-top:4px"><div style="font-size:14px;color:@lbl@" data-sec="summary">Blinkit goes to</div>'
              '<div style="font-size:30px;font-weight:500;line-height:1.15;margin-top:2px;color:@ink@">Groceries</div>'
              '<div class="meta" style="margin-top:6px">Picks for you · confirmed 2 times</div></div>'
              + sect('Change the category') +
              '<div class="pad" style="padding-top:8px" data-sec="category"><div class="chips">'
              + ''.join('<a class="chip" aria-pressed="%s" href="~F10-11b-Payee~" style="min-height:44px">%s</a>' % ('true' if n == 'Groceries' else 'false', n)
                        for n in ['Groceries', 'Food', 'Transport', 'Shopping', 'Bills', 'Health', 'Other'])
              + '</div></div>'
              '<div class="pad" style="padding-top:28px" data-sec="forget"><a class="btn2 bad" href="~F7-7-Rules~">Forget this payee</a>'
              '<div class="meta" style="margin-top:6px">Next time, Calc asks you</div></div></div></div>')
for th in ('dark', 'light'):
    write_out('F10-11b-Payee', th, page_text('F10-11-Bank-Messages-Settings', th, 'Learned payee, Blinkit', payee_body))
new_boards += [('F10-11a-Messages-Deleted', '● NEW F10-11a · 4 Bank messages, deleted (Undo)', 844),
               ('F10-11b-Payee', '● NEW F10-11b · 4 A learned payee', 844),
               ('F10-11c-Auto-Add-On', '● NEW F10-11c · 4 Bank messages, Auto-add on', 844),
               ('F10-11d-Auto-Add-Switched-Off', '● NEW F10-11d · 4 Bank messages, Auto-add switched itself off', 844)]
# F7-7 Blinkit row opens the payee page
for th in ('dark', 'light'):
    old = '<a class="rw" href="#" style="align-items:center;min-height:54px;border-top:1px solid @line@"><span class="grow"><b style="font-weight:600">Blinkit</b>'
    new = old.replace('href="#"', 'href="~F10-11b-Payee~"')
    write_out('F7-7-Rules', th, edit('F7-7-Rules', th, [(old, new)]))
changed['F7-7-Rules'] = ['learned-list · the Blinkit row opens its payee page (F10-11b); no other change · Q91 (D10-7)']

# ------------------------------------------------------------------ F3-13 Settings row (Q94)
for th in ('dark', 'light'):
    old = '</a></div></div>\n  </div>\n</div>\n</x-dc>'
    new = ('</a></div><a class="mrow" data-sec="settings-row" href="~F10-9a-Settings~" style="padding:0;margin-top:8px;border-top:1px solid @line@;color:inherit">'
           '<span style="flex:none;display:flex;color:@lbl@">' + icon(ICONS['gear'], 22) + '</span><span class="grow" style="font-size:15px;font-weight:500">Settings</span>' + CH + '</a></div>\n  </div>\n</div>\n</x-dc>')
    write_out('F3-13-Month-Menu-Limits', th, edit('F3-13-Month-Menu-Limits', th, [(old, new)]))
changed['F3-13-Month-Menu-Limits'] = ['also-in-budget · Settings row under the four tiles (opens F10-9a) · Q94 (D10-10)']

# ------------------------------------------------------------------ Flow 11
TOTAL = lambda amt, col: ('font-size:36px;font-weight:500;line-height:1.15;color:@%s@">%s' % (col, amt), 'font-size:36px;font-weight:500;line-height:1.15">%s' % amt)
LINE = lambda since: ('<span class="meta" style="font-size:13px">since the last update, %s</span>' % since,
                      '<span class="meta" style="font-size:13px">in holdings since the last update, %s</span>' % since)
def addbtn(label):
    old = '<a class="btn" href="~F11-4-Update-Old-Values~">%s</a></div>' % label
    new = ('<a class="btn" href="~F11-4-Update-Old-Values~">%s</a><a data-sec="footer" href="~F11-2-Add-Holding~" style="display:flex;align-items:center;justify-content:center;min-height:44px;margin-top:4px;'
           'color:@accT@;font:600 14px \'IBM Plex Sans\',sans-serif;text-decoration:none">Add to net worth</a></div>' % label)
    return (old, new)

TYPED = ('<a data-sec="owe-list" href="~F11-5-Holding~" style="display:flex;align-items:center;gap:12px;padding:10px 18px;min-height:54px;color:inherit;text-decoration:none">'
         '<span class="grow" style="min-width:0"><span style="display:block">Tata Neo card due</span><span class="meta" style="display:block;color:@warn@">Typed by you · not counted, Budget already counts this card</span></span>'
         '<span class="mn" style="font-size:15px;color:@meta@">−₹9,000</span>' + CH + '</a>')

f11 = {
 'F11-3-Net-Worth': [TOTAL('₹18,71,000', 'pos'), LINE('12 Dec'), addbtn('Update 3 values')],
 'F11-3b-Net-Worth-Hidden': [addbtn('Update 3 values')],
 'F11-3c-Net-Worth-Negative': [('font-size:36px;font-weight:500;line-height:1.15;color:@bad@">−₹1,20,000', 'font-size:36px;font-weight:500;line-height:1.15">−₹1,20,000')],
 'F11-3d-Net-Worth-Removed': [TOTAL('₹14,71,000', 'pos'), LINE('12 Dec'), addbtn('Update 2 values'), ('bottom:92px;z-index:5', 'bottom:136px;z-index:5')],
 'F11-3e-Net-Worth-Saved': [TOTAL('₹19,06,000', 'pos'),
                            ('<span class="meta" style="font-size:13px">since the last update, 14 Dec</span>', '<span class="meta" style="font-size:13px">in holdings at the last update, 14 Dec</span>')],
 'F11-3f-Net-Worth-Down': [TOTAL('₹17,23,000', 'pos'), LINE('12 Dec'), addbtn('Update 2 values')],
}
# the F11-3 variant row must hold: check the Tata Neo row ends as assumed (done by edit's count assert)
for stem, pairs in f11.items():
    for th in ('dark', 'light'):
        t = edit(stem, th, pairs)
        if stem == 'F11-3-Net-Worth':
            k = t.index('from Budget · match it to your statement')
            j = t.index('</a>', k) + 4
            t = t[:j] + fmt(TYPED, th) + t[j:]
        write_out(stem, th, t)
changed.update({
 'F11-3-Net-Worth': ['chart · total in plain ink; change line reads "in holdings since the last update" · Q104, Q102',
                     'footer · "Add to net worth" text button under Update · Q97 (D11-1)', 'owe-list · variant row "Tata Neo card due, typed by you, not counted" · Q109 (F11-3#7)'],
 'F11-3b-Net-Worth-Hidden': ['footer · "Add to net worth" text button under Update · Q97 (D11-1); no change line is shown while amounts are hidden, so Q102 does not apply'],
 'F11-3c-Net-Worth-Negative': ['chart · negative total in plain ink (was red) · Q104 (D11-8)'],
 'F11-3d-Net-Worth-Removed': ['chart / footer · plain-ink total, "in holdings since" line, "Add to net worth" under Update; Undo toast raised 44 px · Q104, Q102, Q97'],
 'F11-3e-Net-Worth-Saved': ['chart · plain-ink total; "in holdings at the last update, 14 Dec" · Q104, Q102, Q103 (D11-7)'],
 'F11-3f-Net-Worth-Down': ['chart / footer · plain-ink total, "in holdings since" line, "Add to net worth" under Update · Q104, Q102, Q97'],
})

# F11-2b: type hint + "Pick a type" error (Q105)
SELCHIP = ('<span class="chip" role="radio" aria-checked="true" style="min-height:40px;font-size:13px;padding:0 14px;pointer-events:none;border-color:@acc@;border-width:2px;color:@ink@;background:@surf@;font-weight:500;padding:0 13px 0 10px;">'
           '<span style="color:@acc@;display:flex"><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="flex:none"><path d="M20 6 9 17l-5-5"/></svg></span>Home loan</span>')
pairs = [(SELCHIP, '<span class="chip" role="radio" aria-checked="false" style="min-height:40px;font-size:13px;padding:0 14px;pointer-events:none;">Home loan</span>'),
         ('Type <span style="color:@bad@">*</span></div><div role="radiogroup" aria-label="Type"',
          'Type <span style="color:@bad@">*</span></div><div class="meta" data-sec="type-hint" style="margin:-4px 0 8px;font-size:12px">Pick the one that fits. It decides where the row sits.</div><div role="radiogroup" aria-label="Type"'),
         ('>Other</span></div></div>', '>Other</span></div>' + err('Pick a type') + '</div>')]
for th in ('dark', 'light'):
    write_out('F11-2b-Add-Holding-Error', th, edit('F11-2b-Add-Holding-Error', th, pairs))
changed['F11-2b-Add-Holding-Error'] = ['form-kind · hint under Type; no type picked, so "Pick a type" error under the chips (Home loan no longer pre-picked) · Q105 (D11-9)']
# F11-4b: mark the row (Q105)
pairs = [('<div class="inp mn" style="margin-top:8px;display:flex;align-items:center">₹ 4,35,000</div><div class="meta" style="margin-top:4px;font-size:12px">Up ₹35,000</div>',
          '<div class="inp mn bad" style="margin-top:8px;display:flex;align-items:center">₹ 4,35,000</div><div class="meta" style="margin-top:4px;font-size:12px">Up ₹35,000</div>' + err("This change wasn't saved"))]
for th in ('dark', 'light'):
    write_out('F11-4b-Update-Save-Failed', th, edit('F11-4b-Update-Save-Failed', th, pairs))
changed['F11-4b-Update-Save-Failed'] = ['rows · the changed row (Mirae Asset) is marked with the warning border and "This change wasn\'t saved" · Q105 (D11-9)']
# F11-7: read only (Q106)
for th in ('dark', 'light'):
    t = read_live('F11-7-Past-Values', th)
    p = fmt('<p class="meta pad" style="margin:0 0 4px">Tap a value to correct it or remove it.</p>', th)
    assert t.count(p) == 1
    t = t.replace(p, '')
    n = [0]
    def rep(m):
        n[0] += 1
        return '<div class="rw" style="align-items:center">' + m.group(1) + '</div>'
    t = re.sub(r'<a class="rw" href="#" style="align-items:center">(.*?)<svg [^>]*>.*?</svg></a>', rep, t, flags=re.S)
    assert n[0] == 6, n
    write_out('F11-7-Past-Values', th, t)
changed['F11-7-Past-Values'] = ['value-list · read only: the "Tap a value to correct it" line and the six chevrons are gone, rows no longer tappable · Q106 (D11-10)']

json.dump(dict(changed=changed, new_boards=new_boards), open(SCR + '/out/summary.json', 'w'), indent=1)
print('ok', len(changed), len(new_boards))
