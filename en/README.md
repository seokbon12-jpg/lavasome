# 영어 버전 (en/)

이 폴더의 페이지는 **자동으로 만든 것**입니다. 직접 고치지 마세요 — 다시 만들면 덮어씁니다.

- 원본: 저장소 맨 위의 국문 페이지(index.html, brand.html …)
- 번역: `tools/i18n/en.json` (국문 문구 → 영문 문구)
- 만들기: `python3 tools/build-en.py`
  - 국문에 새 문구를 넣었는데 번역이 없으면, 빠진 문구 목록을 보여 주고 멈춥니다.
    `en.json` 에 한 줄씩 추가한 뒤 다시 실행하세요.
- 글자가 들어간 쿠폰 이미지는 `node tools/render-coupon.mjs` 가 국문·영문을 함께 만듭니다.
