"""제품 카드 이미지 — 클라이언트가 준 누끼컷(투명 PNG)을 그대로 앉힌다. (2026.10.21_1 피드백 03)

AI 로 다시 그린 컷은 병이 길어지거나(맞춤형 앰플) 모양이 달라지고(선크림)
용량 표기가 바뀌는(녹차 클렌저 295ml → 300) 문제가 있어 실물 누끼로 되돌렸다.
누끼에 들어 있는 그림자는 그대로 쓰고, 바탕만 카드색 하나로 맞춘다.

사용: python3 tools/product-cutouts.py <누끼 폴더> assets/img/products
  누끼 파일 이름 → 출력: cut-calming.png → calming-50.jpg 처럼 아래 MAP 대로
"""
import sys
from PIL import Image

SRC, OUT = sys.argv[1], sys.argv[2]
BG = (238, 237, 236, 255)     # = .pcar__shot 배경 #EEEDEC
W, H = 1000, 1250
MAP = {                        # 누끼 → (출력 이름, 제품 높이 비율)
    'cut-calming.png':  ('calming-50', .56),
    'cut-pdrn.png':     ('pdrn-1k', .56),
    'cut-glu.png':      ('glutathione-20k', .56),
    'cut-ha90.png':     ('ha90', .56),
    'cut-sun.png':      ('sunscreen', .58),
    'cut-cleanser.png': ('green-tea-cleanser', .70),
}

for f, (name, frac) in MAP.items():
    im = Image.open(f'{SRC}/{f}').convert('RGBA')
    a = im.getchannel('A')
    body = a.point(lambda v: 255 if v > 200 else 0).getbbox()   # 그림자 빼고 제품만
    whole = a.point(lambda v: 255 if v > 4 else 0).getbbox()    # 그림자까지
    s = H * frac / (body[3] - body[1])
    im = im.crop(whole)
    im = im.resize((round(im.size[0] * s), round(im.size[1] * s)), Image.LANCZOS)
    # 제품 몸통 가로 가운데를 카드 가운데에, 바닥을 카드 높이 83% 에
    bx = ((body[0] + body[2]) / 2 - whole[0]) * s
    by = (body[3] - whole[1]) * s
    can = Image.new('RGBA', (W, H), BG)
    can.alpha_composite(im, (round(W / 2 - bx), round(H * .83 - by)))
    can.convert('RGB').save(f'{OUT}/{name}.jpg', quality=88, optimize=True, progressive=True)
    print(name, im.size)
