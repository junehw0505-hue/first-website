# Mare House · AI 공간 제작 스터디

[Mare House 데모](index.html)는 해안 주택을 브라우저에서 1인칭으로 둘러보는 실습입니다. [콘셉트 이미지](assets/concept.jpg), 1층 평면도, 걸어 다닐 수 있는 3D 모델을 한 페이지에 담았습니다.

## 영상에서 다룬 제작 흐름

유튜브 원본 재생이 차단되어 장면이나 자막을 직접 확인할 수 없었습니다. 아래 내용은 해당 영상을 분석한 다세해뉴스 기사에 근거합니다. [원본 영상](https://www.youtube.com/watch?v=nbXjNFnKa94) · [영상 분석 기사](https://dasehe.com/article/ai/87)

| 단계 | 영상에서 시도한 작업 | Mare House에서 구현한 작업 |
| --- | --- | --- |
| 콘셉트 잡기 | 이미지 생성 모델에 해안 주택 외관과 여러 시점의 실내 이미지를 요청 | 이미지 한 장에서 석재, 목재, 통유리, 바다 쪽 수영장이라는 시각적 기준을 정함 |
| 구조 정리 | 주택 평면도를 생성하고, 여러 이미지와 함께 Codex에 입력 | 벽, 현관, 테라스 출입구, 수영장의 위치를 좌표로 정의하고 평면도에 표시 |
| 브라우저에서 탐색 | 렌더링 영상에 이어 사용자가 이동할 수 있는 뷰어를 제작 | Three.js로 가구와 건물을 만들고 1인칭 이동, 충돌 처리, 위치 표시와 공간 바로가기를 연결 |

여러 장의 콘셉트 이미지를 만들 때는 창밖 조망이나 문 위치가 시점에 따라 달라지기 쉽습니다. 한 장의 이미지에서도 실측 치수와 사각지대는 알 수 없습니다. 이 데모에서는 이미지에 보이는 재료와 분위기를 참고하고, 치수와 출입구의 위치는 가상의 1층 평면으로 설계했습니다. 예를 들어 거실 통유리 벽에 빈 구간을 두고, 평면도와 충돌 계산에서 같은 개구부를 사용합니다.

## 실행과 조작

폴더 안의 `index.html`을 Chrome이나 Safari로 여세요. 3D 실행에는 WebGL을 지원하는 브라우저가 필요합니다. 라이브러리와 이미지를 같은 폴더에 포함했으므로 설치, 로그인, API 키가 필요 없습니다.

- **바로 보기** · 오른쪽 목록에서 현관, 거실·주방, 오션 테라스, 인피니티 풀을 선택합니다.
- **직접 걷기** · 3D 화면을 한 번 클릭해 활성화한 뒤 `W A S D`로 이동합니다. `↑ ↓`로도 전후 이동할 수 있습니다.
- **둘러보기** · 화면을 드래그하거나 `← →` 키를 누릅니다. 터치에서는 화면의 화살표를 누른 채 이동하고 화면을 드래그해 시선을 바꿉니다.
- **처음으로** · 3D 화면 오른쪽 위의 되돌리기 버튼을 누르면 오션 테라스로 돌아갑니다.

처음 체험할 때는 **현관 → 거실 → 오션 테라스** 순서로 직접 걸어보세요. 창문에 막힐 때 평면도에서 거실과 테라스 사이의 열린 구간을 찾아보면 이동과 충돌이 어떻게 맞물리는지 확인할 수 있습니다.

## 코드에서 볼 곳

| 파일 | 역할 |
| --- | --- |
| [world.js](world.js) | 주택, 출입구, 수영장 좌표와 3D 모델, 광원, 수면을 정의합니다. |
| [tour.js](tour.js) | 화면과 키 입력을 연결하고, 카메라 위치와 방향으로 평면도에 점과 시야를 그립니다. |
| [index.html](index.html) · [style.css](style.css) | 데스크톱과 모바일에서 뷰어, 평면도, 제작 노트를 배치합니다. |

`world.js`의 `site.places`에서 `eye`의 `[x, z]`는 바로가기 위치이며 `target`의 `[x, z, y]`는 도착했을 때 바라볼 지점입니다. 예를 들어 오션 테라스의 `target`에서 `z`값을 줄이고 브라우저를 새로고침하면 시야가 바다 쪽으로 바뀝니다.

## 이미지 생성에 사용한 프롬프트

OpenAI의 내장 이미지 생성 도구로 만든 원본 콘셉트입니다. 데모에 사용하는 JPEG는 [assets/concept.jpg](assets/concept.jpg)에 저장했습니다.

> Landscape 3:2 editorial photograph for a refined architecture studio study. Original fictional one-story coastal villa on a Korean island, warm pale travertine cantilevered flat roof with a thin fascia, a long walnut slat accent, dark bronze glazing frames, warm minimalist lounge visible through sliding glass, a rectangular teal infinity pool on the pale stone terrace oriented toward a distant slightly mountainous sea horizon, small olive tree and coastal grasses, left side of frame house and right side sea. Camera at eye level from the outdoor deck at an oblique angle, delicate real-world textures, soft late-afternoon sunlight, warm ivories and slate-blue horizon, restrained palette, high-end contemporary architecture photography. No text, no logos, no people.

라이브러리 · [Three.js](https://threejs.org/docs/) r160.1 · [MIT 라이선스](vendor/THREE-LICENSE.txt).
