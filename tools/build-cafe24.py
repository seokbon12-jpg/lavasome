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
KR_BASE = os.environ.get('KR_BASE', 'https://lavasome.co.kr')
EN_BASE = os.environ.get('EN_BASE', 'https://lavasomest01.cafe24.com/shop2')
PAGES = ['index.html', 'brand.html', 'news.html', 'notice.html', 'products.html', 'faq.html', 'event.html']
PAGE_RE = '|'.join(re.escape(p[:-5]) for p in PAGES)

GLUTATHIONE_20K = 91   # 카페24 상품번호(글루타티온 20K 앰플 30ml)

# 로그인 상태에 따라 카페24가 한쪽만 보여 준다(module="Layout_stateLogoff/Logon")
MEMBER = {
    'kr': ('로그인', '회원가입', '로그아웃'),
    'en': ('Log in', 'Join', 'Log out'),
}
MEMBER_CSS = '''<style>
.util__mem { display: flex; gap: 14px; font-size: 13px; white-space: nowrap; }
.util__mem a { color: inherit; opacity: .85; }
.util__mem a:hover { opacity: 1; text-decoration: underline; text-underline-offset: 3px; }
a.util__ico { cursor: pointer; color: inherit; }
@media (max-width: 760px) { .util__mem { gap: 10px; font-size: 12px; } }
</style>'''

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

    # 2-1) 공식몰 링크 → 이 쇼핑몰(국문 /, 영문 /shop2/) 기준. 상품은 번호로 연결해 언어별 상품 페이지가 뜨게 한다
    # (언어 전환 링크보다 먼저 바꿔야 한다 — 국문몰 주소가 lavasome.co.kr 이라 뒤에서 바꾸면 전환 링크까지 바뀐다)
    shop = '/' if lang == 'kr' else '/shop2/'
    s = re.sub(r'https://lavasome\.co\.kr/product/search\.html\?keyword=%EA%B8%80%EB%A3%A8%ED%83%80%ED%8B%B0%EC%98%A8', f'{shop}product/detail.html?product_no={GLUTATHIONE_20K}', s)
    s = re.sub(r'https://lavasome\.co\.kr/product/[^"]*?/(\d+)/', lambda m: f'{shop}product/detail.html?product_no={m.group(1)}', s)
    s = s.replace('https://lavasome.co.kr/', shop)
    # 홈 제품 카드의 글루타티온 20K → 상품 페이지(91)
    s = s.replace('<a class="pcar__card" href="products.html#glutathione-20k">', f'<a class="pcar__card" href="{shop}product/detail.html?product_no={GLUTATHIONE_20K}">')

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
    li, jo, lo = MEMBER[lang]
    mem = (f'<div class="util__mem" module="Layout_stateLogoff"><a href="member/login.html">{li}</a><a href="member/agreement.html">{jo}</a></div>'
           f'<div class="util__mem" module="Layout_stateLogon"><a href="exec/front/Member/logout/">{lo}</a></div>\n      ')
    s = s.replace('<a class="util__ico" href="myshop/index.html"', mem + '<a class="util__ico" href="myshop/index.html"', 1)

    # 4) 완전한 문서로 감싸기 — 카페24가 <head> 에 공통 스크립트를 넣을 수 있게
    m = re.search(r'\n(?=<(?:a class="skip-link"|header[\s>]|p[\s>]|main[\s>]))', s)
    head, body = (s[:m.start()], s[m.start():]) if m else (s, '')
    html_lang = 'ko' if lang == 'kr' else 'en'
    return f'<!DOCTYPE html>\n<html lang="{html_lang}">\n<head>\n{head.strip()}\n{MEMBER_CSS}\n</head>\n<body>\n{body.strip()}\n</body>\n</html>\n'


def main():
    out = {'kr': os.path.join(ROOT, 'cafe24/kr'), 'en': os.path.join(ROOT, 'cafe24/en')}
    for d in out.values():
        os.makedirs(d, exist_ok=True)
    left = []
    for page in PAGES:
        for lang, src in (('kr', os.path.join(ROOT, page)), ('en', os.path.join(ROOT, 'en', page))):
            html = convert(src, lang)
            # 상대 경로가 남았는지 확인
            for ref in re.findall(r'(?:src|href)="(?!https?:|/|#|mailto:|tel:|data:|myshop/|order/|member/|exec/|(?:'+PAGE_RE+r')\.html)([^"]+)"', html):
                left.append(f'{lang}/{page}: {ref}')
            open(os.path.join(out[lang], page), 'w', encoding='utf-8').write(html)
    print('완료:', ', '.join(PAGES), '→ cafe24/kr, cafe24/en')
    if left:
        print('상대 경로가 남음:\n  ' + '\n  '.join(left))
        sys.exit(1)


if __name__ == '__main__':
    main()
