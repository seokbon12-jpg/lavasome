"""카페24 스킨용 페이지 만들기 — 버전1 국문(루트)·영문(en/)을 카페24에 올릴 수 있게 바꾼다.

    python3 tools/build-cafe24.py

결과: cafe24/kr/*.html (국문 쇼핑몰 스킨), cafe24/en/*.html (영문 쇼핑몰 스킨)

· 사진·CSS·JS 는 GitHub Pages 에 배포된 파일을 절대 주소로 쓴다(ASSET_BASE).
  카페24에 수십 장의 사진을 따로 올리지 않아도 되고, 사이트를 고치면 푸시만으로 반영된다.
  나중에 카페24 파일 서버로 옮기려면 ASSET_BASE 만 바꾸면 된다.
· 페이지 사이 링크는 카페24 쇼핑몰 주소 기준(/brand.html …)으로 바꾼다.
  국문↔영문 전환은 KR_BASE / EN_BASE 로 다른 쇼핑몰을 가리킨다.
· 머리의 마이페이지·장바구니 아이콘은 카페24 기본 페이지로 연결한다.
· 작업 메모 주석은 뺀다. 원본은 루트의 국문 페이지와 tools/build-en.py 가 만드는 en/ 이다.
"""
import os, re, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ASSET_BASE = 'https://seokbon12-jpg.github.io/lavasome/'
# 국문↔영문 전환 링크가 가리킬 쇼핑몰 주소.
#   미리보기(복사본 확인용): KR_BASE=/skin-skin20 EN_BASE=/shop2/skin-skin21 python3 tools/build-cafe24.py
#   대표 디자인 적용 후:      기본값 그대로(국문 /, 영문 /shop2)
KR_BASE = os.environ.get('KR_BASE', '')
EN_BASE = os.environ.get('EN_BASE', '/shop2')
PAGES = ['index.html', 'brand.html', 'news.html', 'notice.html', 'products.html', 'faq.html', 'event.html']
PAGE_RE = '|'.join(re.escape(p[:-5]) for p in PAGES)

UTIL = {
    'kr': ('마이페이지', '장바구니'),
    'en': ('My page', 'Cart'),
}


def page_url(base, name, frag=''):
    path = '/' if name == 'index' else f'/{name}.html'
    return (base.rstrip('/') + path if base else path) + frag


def convert(src, lang):
    s = open(src, encoding='utf-8').read()
    s = re.sub(r'<!--.*?-->\n?', '', s, flags=re.S)
    own, other = (KR_BASE, EN_BASE) if lang == 'kr' else (EN_BASE, KR_BASE)

    # 1) 사진·CSS·JS → 절대 주소
    s = re.sub(r'((?:src|href|poster|data-src|data-img)=")(?:\.\./)?((?:assets|detail)/)', lambda m: m.group(1) + ASSET_BASE + m.group(2), s)
    s = re.sub(r'(srcset=")([^"]+)"', lambda m: m.group(1) + re.sub(r'(^|,\s*)(?:\.\./)?((?:assets|detail)/)', lambda k: k.group(1) + ASSET_BASE + k.group(2), m.group(2)) + '"', s)
    s = re.sub(r"url\((['\"]?)(?:\.\./)?((?:assets|detail)/)", lambda m: 'url(' + m.group(1) + ASSET_BASE + m.group(2), s)

    # 2) 페이지 링크
    if lang == 'kr':
        s = re.sub(rf'(href="|url=)en/({PAGE_RE})\.html(#[^"]*)?', lambda m: m.group(1) + page_url(other, m.group(2), m.group(3) or ''), s)
    else:
        s = re.sub(rf'(href="|url=)\.\./({PAGE_RE})\.html(#[^"]*)?', lambda m: m.group(1) + page_url(other, m.group(2), m.group(3) or ''), s)
    # 같은 쇼핑몰 안의 링크는 상대 경로로 둔다 — 미리보기(/skin-skinNN/)에서도, 대표 디자인이 된 뒤(/)에도 맞는다

    # 3) 마이페이지 · 장바구니 → 카페24 기본 페이지
    my, cart = UTIL[lang]
    icons = re.findall(r'<span class="util__ico"[^>]*>.*?</span>', s, flags=re.S)
    if len(icons) == 2:
        for ico, (href, label) in zip(icons, [('myshop/index.html', my), ('order/basket.html', cart)]):
            svg = re.search(r'<svg.*?</svg>', ico, flags=re.S).group(0)
            s = s.replace(ico, f'<a class="util__ico" href="{href}" aria-label="{label}" title="{label}">\n        {svg}\n      </a>', 1)

    # 4) 완전한 문서로 감싸기 — 카페24가 <head> 에 공통 스크립트를 넣을 수 있게
    m = re.search(r'\n(?=<(?:a class="skip-link"|header[\s>]|p[\s>]|main[\s>]))', s)
    head, body = (s[:m.start()], s[m.start():]) if m else (s, '')
    html_lang = 'ko' if lang == 'kr' else 'en'
    return f'<!DOCTYPE html>\n<html lang="{html_lang}">\n<head>\n{head.strip()}\n</head>\n<body>\n{body.strip()}\n</body>\n</html>\n'


def main():
    out = {'kr': os.path.join(ROOT, 'cafe24/kr'), 'en': os.path.join(ROOT, 'cafe24/en')}
    for d in out.values():
        os.makedirs(d, exist_ok=True)
    left = []
    for page in PAGES:
        for lang, src in (('kr', os.path.join(ROOT, page)), ('en', os.path.join(ROOT, 'en', page))):
            html = convert(src, lang)
            # 상대 경로가 남았는지 확인
            for ref in re.findall(r'(?:src|href)="(?!https?:|/|#|mailto:|tel:|data:|myshop/|order/|(?:'+PAGE_RE+r')\.html)([^"]+)"', html):
                left.append(f'{lang}/{page}: {ref}')
            open(os.path.join(out[lang], page), 'w', encoding='utf-8').write(html)
    print('완료:', ', '.join(PAGES), '→ cafe24/kr, cafe24/en')
    if left:
        print('상대 경로가 남음:\n  ' + '\n  '.join(left))
        sys.exit(1)


if __name__ == '__main__':
    main()
