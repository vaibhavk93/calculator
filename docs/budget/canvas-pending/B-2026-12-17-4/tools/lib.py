import re, os, glob, shutil, json
SCR = '/private/tmp/claude-502/-Users-vaibhavkumawat-Desktop-Personal-Cowork-Calculator/bf733ef5-a8cf-4948-b4f2-0bf4a816b1b1/scratchpad'
LIVE = SCR + '/artifact-files/7da6a07f-03ac-4f3e-99a7-d2762a993c6e/project/'
OUT = SCR + '/out/'
OUTP = OUT + 'project/'
VDIR = '/Users/vaibhavkumawat/Desktop/Personal/Cowork/Calculator/docs/budget/canvas-versions/'
os.makedirs(OUTP, exist_ok=True)

PAL = {
 'dark': dict(bg='#081020', ink='#F0F5FE', meta='#999FA8', lbl='#B8BEC8', surf='#10192A', line='#2C3648', trk='#192334',
              acc='#1F7E91', accT='#59E4F3', warn='#F2B966', bad='#EA6660', pos='#7BE495', onacc='#001E2B', sum2='#8FE5F2', bar2='#174B5A'),
 'light': dict(bg='#FAFCFE', ink='#111B28', meta='#5B6777', lbl='#4A5666', surf='#F0F5FB', line='#DADEE5', trk='#E9EEF5',
              acc='#045E8C', accT='#045E8C', warn='#6B4200', bad='#C52B30', pos='#0B7A3B', onacc='#FFFFFF', sum2='#045E8C', bar2='#B5D3E4'),
}

def fmt(s, theme):
    p = PAL[theme]
    s = re.sub(r'@(\w+)@', lambda m: p[m.group(1)], s)
    suf = '' if theme == 'dark' else '-Light'
    s = re.sub(r'~([A-Za-z0-9\-]+)~', lambda m: m.group(1) + suf + '.dc.html', s)
    return s

def stem_for(stem, theme):
    return stem if theme == 'dark' else stem + '-Light'

def read_live(stem, theme):
    return open(LIVE + stem_for(stem, theme) + '.dc.html').read()

def write_out(stem, theme, text):
    open(OUTP + stem_for(stem, theme) + '.dc.html', 'w').write(text)

def cur_version(stem):
    """version number of the live board (dark and light must share it) and whether snapshots are missing"""
    res = []
    for theme in ('dark', 'light'):
        name = stem_for(stem, theme)
        txt = open(LIVE + name + '.dc.html').read()
        snaps = {}
        for f in glob.glob(VDIR + name + '@v*.dc.html'):
            snaps[int(re.search(r'@v(\d+)\.', f).group(1))] = f
        hit = None
        for n in sorted(snaps, reverse=True):
            if open(snaps[n]).read() == txt:
                hit = n; break
        res.append((hit, max(snaps) + 1 if snaps else 1))
    return res

# ---- snippets (use @tokens@ and ~links~) ----
WARN_SVG = '<svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="flex:none;margin-top:3px"><path d="M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z"/><path d="M12 9v4M12 17h.01"/></svg>'
CHEV = '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" aria-hidden="true" style="color:@meta@;flex:none"><path d="M9 6l6 6-6 6" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>'
CHECK = '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m5 12 5 5 9-10"/></svg>'

def icon(inner, size=19):
    return ('<svg viewBox="0 0 24 24" width="%d" height="%d" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" '
            'stroke-linejoin="round" aria-hidden="true">%s</svg>' % (size, size, inner))

ICONS = dict(
 numbers='<path d="M4 9h16M4 15h16M10 3 8 21M16 3l-2 18"/>',
 lock='<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>',
 clock='<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
 moon='<path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z"/>',
 bell='<path d="M6 9.5a6 6 0 0 1 12 0c0 5.5 2 6.5 2 6.5H4s2-1 2-6.5Z"/><path d="M10 19.5a2 2 0 0 0 4 0"/>',
 eyeoff='<path d="M17.9 17.9A10 10 0 0 1 12 20C5 20 1 12 1 12a18 18 0 0 1 5.1-5.9M9.9 4.2A9 9 0 0 1 12 4c7 0 11 8 11 8a18 18 0 0 1-2.2 3.2"/><path d="m1 1 22 22"/>',
 gear='<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>',
 trash='<path d="M3 6h18"/><path d="M8 6V4h8v2"/><path d="m6 6 1 14h10l1-14"/>',
 shield='<path d="M12 3l8 3v6c0 4.5-3.2 8-8 9-4.8-1-8-4.5-8-9V6z"/><path d="m9 12 2 2 4-4"/>',
)

def hd(back, title):
    return '<div class="hd"><a class="bk" href="~%s~" aria-label="Back">←</a><h1 class="t grow">%s</h1></div>' % (back, title)

def sect(title, pad_top=28):
    return ('<div style="display:flex;align-items:baseline;gap:8px;padding:%dpx 18px 4px"><h2 style="margin:0;font-size:16px;font-weight:600" '
            'class="grow">%s</h2><span class="meta"></span></div>' % (pad_top, title))

def switch(on, href=None):
    if on:
        sw = ('<span role="switch" aria-checked="true" style="width:52px;height:32px;border-radius:16px;position:relative;flex:none;box-sizing:border-box;'
              'border:2px solid @acc@;background:@acc@"><i style="position:absolute;right:3px;top:3px;width:22px;height:22px;border-radius:50%;background:#fff;'
              'display:flex;align-items:center;justify-content:center;color:@acc@">' + CHECK + '</i></span>')
    else:
        sw = ('<span role="switch" aria-checked="false" style="width:52px;height:32px;border-radius:16px;position:relative;flex:none;box-sizing:border-box;'
              'border:2px solid @meta@;background:none"><i style="position:absolute;left:3px;top:3px;width:22px;height:22px;border-radius:50%;background:@meta@"></i></span>')
    return '<span style="display:flex;align-items:center;gap:8px;flex:none;min-height:44px">' + sw + '</span>'

def tile(ic):
    return ('<span style="flex:none;display:flex"><span class="mono-t" aria-hidden="true" style="width:34px;height:34px;border-radius:10px;background:@surf@">'
            + icon(ICONS[ic]) + '</span></span>')

def row(ic, title, meta, right='', href=None, sec=None):
    inner = (tile(ic) + '<span class="grow" style="min-width:0"><span style="display:block;font-size:15px">%s</span>'
             '<span class="meta" style="display:block">%s</span></span>' % (title, meta) + right)
    st = 'display:flex;align-items:center;gap:12px;padding:13px 18px;min-height:56px'
    ds = ' data-sec="%s"' % sec if sec else ''
    if href:
        return '<a%s href="~%s~" style="color:inherit;text-decoration:none;%s">%s</a>' % (ds, href, st, inner)
    return '<div%s style="%s">%s</div>' % (ds, st, inner)

def err(text):
    return '<p class="err" role="alert" style="padding:4px 0 0">' + WARN_SVG + '<span>%s</span></p>' % text

def toast(text, link_label, link_href, pct, bottom=24):
    return ('<div style="position:absolute;left:18px;right:18px;bottom:%dpx;z-index:5;display:flex;align-items:center;gap:12px;overflow:hidden;min-height:48px;'
            'padding:0 11px;border-radius:10px;background:@surf@;border:1px solid @line@;color:@ink@;font:400 13px \'IBM Plex Sans\',sans-serif">'
            '<span class="grow">%s</span>%s<i style="position:absolute;left:0;bottom:0;height:3px;width:%d%%;background:@acc@"></i></div>' % (
                bottom, text,
                ('<a href="~%s~" style="font-weight:600;color:@accT@;min-height:44px;display:flex;align-items:center;padding:0 4px;text-decoration:none">%s</a>' % (link_href, link_label)) if link_label else '',
                pct))

def page_text(template_stem, theme, title, body, h=844):
    """new board: helmet of an existing board, new <title> and body"""
    t = read_live(template_stem, theme)
    head = t.split('</helmet>')[0] + '</helmet>\n\n\n'
    head = re.sub(r'<title>.*?</title>', '<title>%s</title>' % (title + ('' if theme == 'dark' else ', light')), head, flags=re.S)
    if h != 844:
        head = head.replace('height:844px;box-sizing:border-box', 'height:%dpx;box-sizing:border-box' % h, 1)
    tail = t[t.index('</x-dc>'):]
    return head + fmt(body, theme) + '\n' + tail

def edit(stem, theme, pairs, base=None):
    """apply (old,new) token strings on a live (or given) file text; returns new text"""
    t = base if base is not None else read_live(stem, theme)
    for old, new in pairs:
        o, n = fmt(old, theme), fmt(new, theme)
        c = t.count(o)
        assert c == 1, (stem, theme, c, old[:90])
        t = t.replace(o, n)
    return t
