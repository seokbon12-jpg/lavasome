"""영어 버전(en/) 만들기 — 국문 페이지를 그대로 복사해 글자만 영어로 바꾼다.

    python3 tools/build-en.py

· 번역은 tools/i18n/en.json (국문 → 영문). 국문 페이지에서 문구를 고치거나 새로 넣었으면
  여기에 한 줄 추가하고 다시 실행한다. 번역이 없는 한글이 남으면 마지막에 목록을 찍는다.
· 레이아웃·사진·스크립트는 국문과 같은 파일을 쓴다(경로만 ../assets 로).
· 글자가 들어간 이미지(웰컴 쿠폰)는 영문판 이미지(-en)로 바꿔 끼운다.
· 국문 페이지가 원본이다. en/*.html 을 직접 고치지 말 것 — 다시 만들면 덮어쓴다.
"""
import json, os, re, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PAGES = ['index.html', 'brand.html', 'news.html', 'notice.html', 'products.html', 'faq.html', 'event.html']
T = {re.sub(r'\s+', ' ', k).strip(): v for k, v in json.load(open(os.path.join(ROOT, 'tools/i18n/en.json'), encoding='utf-8')).items()}
HANGUL = re.compile(r'[가-힣]')
IMG_SWAP = {
    'assets/img/event/welcome-coupon.jpg': 'assets/img/event/welcome-coupon-en.jpg',
    'assets/img/event/welcome-coupon-card.jpg': 'assets/img/event/welcome-coupon-card-en.jpg',
}

GLOBE = '<svg class="lang-sw__ico" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8.5" fill="none" stroke="currentColor" stroke-width="1.3"/><path d="M3.5 12h17M12 3.5c2.4 2.3 3.6 5.1 3.6 8.5s-1.2 6.2-3.6 8.5c-2.4-2.3-3.6-5.1-3.6-8.5S9.6 5.8 12 3.5Z" fill="none" stroke="currentColor" stroke-width="1.3"/></svg>'

def lang_menu(page):
    # 국문 페이지의 언어 전환(지구본 + KO / EN)을 영문 기준으로 바꾼다
    return (f'<nav class="lang-sw" aria-label="Language / 언어">\n        {GLOBE}\n'
            f'        <a href="../{page}" lang="ko" hreflang="ko" title="한국어">KO</a>\n'
            f'        <a href="{page}" lang="en" hreflang="en" aria-current="true" title="English">EN</a>\n      </nav>')

missing = {}

def tr_text(m):
    raw = m.group(1)
    key = re.sub(r'\s+', ' ', raw).strip()
    if not HANGUL.search(key):
        return m.group(0)
    if key in T:
        lead = raw[:len(raw) - len(raw.lstrip())]
        tail = raw[len(raw.rstrip()):]
        return '>' + lead + T[key] + tail + '<'
    missing.setdefault(key, page)
    return m.group(0)

def tr_attr(m):
    name, val = m.group(1), m.group(2)
    key = re.sub(r'\s+', ' ', val).strip()
    if HANGUL.search(key):
        if key in T:
            return f'{name}="{T[key]}"'
        missing.setdefault(key, page + ' @' + name)
    return m.group(0)

os.makedirs(os.path.join(ROOT, 'en'), exist_ok=True)
for page in PAGES:
    s = open(os.path.join(ROOT, page), encoding='utf-8').read()
    s = re.sub(r'<!--.*?-->\n?', '', s, flags=re.S)                     # 국문 작업 메모는 뺀다
    s = s.replace('<html lang="ko">', '<html lang="en">')
    s = re.sub(r'<nav class="lang-sw".*?</nav>', lambda m: lang_menu(page), s, flags=re.S)
    for a, b in IMG_SWAP.items():
        s = s.replace(a, b)
    # 스크립트·스타일 안은 건드리지 않고 나머지만 번역
    parts = re.split(r'(<(?:script|style)\b.*?</(?:script|style)>)', s, flags=re.S)
    for i in range(0, len(parts), 2):
        p = parts[i]
        p = re.sub(r'\b(alt|aria-label|aria-roledescription|title|content|placeholder)="([^"]*)"', tr_attr, p)
        p = re.sub(r'>([^<>]+)<', tr_text, p)
        parts[i] = p
    s = ''.join(parts)
    # 국문 옆에 붙어 있던 영문 보조 표기는 번역문과 겹치므로 뺀다
    #  · 효능 라벨 "미백 <em>Brightening</em>", 박스 설명 태그 "핵심 성분 <em>Active Ingredient</em>"
    #  · 국문 제목 아래 영문 부제(bhero__en · chap__en · prin__en)
    #  · 원료 이름과 같은 원료명 줄(spec__en)
    s = re.sub(r'(<p class="pcar__ben">[^<]*?)\s*<em>[^<]*</em>', r'\1', s)
    s = re.sub(r'(<span class="blayer__tag">[^<]*?)\s*<em>[^<]*</em>', r'\1', s)
    s = re.sub(r'\s*<p class="(?:bhero__en|chap__en|prin__en)[^"]*"[^>]*>.*?</p>', '', s, flags=re.S)
    s = re.sub(r'(<h3>([^<]+)</h3>)\s*<p class="spec__en">\2</p>', r'\1', s)
    # 경로: 같은 assets 를 한 단계 위에서
    s = re.sub(r'(\b(?:src|href|srcset|content)=")assets/', r'\1../assets/', s)
    # 국문 ↔ 영문 대응 표시
    s = s.replace('</title>', f'</title>\n<link rel="alternate" hreflang="ko" href="../{page}">\n<link rel="alternate" hreflang="en" href="{page}">', 1)
    open(os.path.join(ROOT, 'en', page), 'w', encoding='utf-8').write(s)

if missing:
    print('번역 없음 — tools/i18n/en.json 에 추가:')
    for k, v in missing.items():
        print(f'  [{v}] {k}')
    sys.exit(1)
print('ok —', ', '.join('en/' + p for p in PAGES))
