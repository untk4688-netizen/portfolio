# Euntaek Bae — Portfolio

배은택 공간디자인 포트폴리오 웹사이트입니다. 화면 한 장이 스케치북 한 장이고, **한 장씩 넘겨 보는** 구조입니다. 빌드 도구 없이 HTML · CSS · JS만으로 동작하는 정적 사이트라서 GitHub Pages에 그대로 올리면 됩니다.

## 구조

```
index.html            스케치북 전체 (표지 → Intro → Contents → RE:SENSE → Prometheus's Forge → VEX → Node:M → Waypoint → Others → Contact)
assets/
  css/style.css       디자인 (색 토큰은 맨 위 :root)
  js/sketch.js        넘김 엔진 (모서리 말림 효과, 클릭·드래그·휠·키보드, 목차 이동, 확대 보기)
  img/<project>/      이미지
```

## 넘기는 방법

- **클릭**: 화면 아무 곳이나 클릭하면 다음 장으로 넘어갑니다. 오른쪽 아래 모서리부터 들려 왼쪽 위로 말려 올라갑니다.
- **드래그**: 누른 채 왼쪽 위로 끌면 모서리가 손을 따라옵니다. 오른쪽 아래로 끌면 앞 장이 다시 내려옵니다.
- **키보드·휠**: ← → 키와 마우스 휠로도 넘길 수 있습니다. Home은 표지, End는 마지막 장으로 갑니다.
- **바로 가기**: 상단 메뉴(Works · Resume · Contact)와 목차 항목을 누르면 해당 장으로 바로 넘어갑니다.
- **모바일**: 탭하거나 옆으로 밀어서 넘깁니다. 내용이 긴 장은 위아래로 스크롤됩니다.
- **이미지 크게 보기**: 이미지에 마우스를 올렸을 때 나오는 돋보기 버튼을 누릅니다. 클릭은 넘김에 쓰입니다.
- **주소**: 지금 보는 장이 주소에 `#vex`, `#s21`처럼 남습니다. 이 주소를 공유하면 그 장이 바로 열립니다.

## 수정 방법

- 장 하나가 `index.html` 안의 `<section class="sheet">` 하나입니다. 순서대로 넘어갑니다.
- 프로젝트는 `<div class="chapter" data-name data-no data-cat>`로 묶여 있습니다. 이 값으로 좌우 세로 라벨과 오른쪽 아래 장 표시가 자동으로 생성됩니다.
- 크기 단위는 기준 화면 1440 × 820을 1로 하는 `calc(n * var(--u))`입니다.
  - 데스크톱에서는 화면 크기에 맞춰 같은 비율로 커지고 줄어듭니다.
  - 모바일(폭 760px 이하 또는 세로 화면)에서는 한 장 안에서 세로로 쌓입니다.
- **이미지 교체**: `assets/img/<project>/` 안의 같은 파일명으로 덮어쓰면 됩니다.
- **확대 가능하게 하기**: 요소에 `data-zoom`을 붙이면 돋보기 버튼이 자동으로 생깁니다.

## GitHub Pages 배포

1. GitHub에 새 저장소를 만들고(Public) 이 폴더의 내용을 push합니다.
2. 저장소의 **Settings → Pages → Build and deployment**에서 다음과 같이 지정합니다.
   - Source: `Deploy from a branch`
   - Branch: `main` / `/ (root)`
3. 1–2분 뒤 `https://<아이디>.github.io/<저장소명>/`에서 확인합니다.
