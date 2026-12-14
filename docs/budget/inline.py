#!/usr/bin/env python3
"""Make a page self-contained: replace local <link rel=stylesheet> and <script src> with their contents.
Keeps the Google-fonts link alone. Writes <out>; the sources stay editable."""
import os, re, sys

def inline(src, out, base=None):
    base = base or os.path.dirname(os.path.abspath(src))
    html = open(src, encoding='utf-8').read()

    def css(m):
        href = m.group(1)
        if href.startswith('http'):
            return m.group(0)
        p = os.path.join(base, href)
        return '<style>\n/* inlined from %s */\n%s\n</style>' % (href, open(p, encoding='utf-8').read())

    def js(m):
        src_attr = m.group(1)
        if src_attr.startswith('http'):
            return m.group(0)
        p = os.path.join(base, src_attr)
        return '<script>\n/* inlined from %s */\n%s\n</script>' % (src_attr, open(p, encoding='utf-8').read())

    html = re.sub(r'<link[^>]*rel="stylesheet"[^>]*href="([^"]+)"[^>]*>', css, html)
    html = re.sub(r'<script src="([^"]+)"></script>', js, html)
    open(out, 'w', encoding='utf-8').write(html)
    return len(html)

if __name__ == '__main__':
    n = inline(sys.argv[1], sys.argv[2], sys.argv[3] if len(sys.argv) > 3 else None)
    print('%s -> %s (%d bytes)' % (sys.argv[1], sys.argv[2], n))
