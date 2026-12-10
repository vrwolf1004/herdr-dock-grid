# herdr-dock-grid

[English](README.md) | [**한국어**](README.ko.md) | [Русский](README.ru.md) | [Français](README.fr.md) | [Español](README.es.md) | [Deutsch](README.de.md) | [日本語](README.ja.md)

지원 언어: 영어(기본) · 한국어 · 러시아어 · 프랑스어 · 스페인어 · 독일어 · 일본어 (문서만 해당, UI 없음)

herdr 플러그인들이 공용 `herdr-dock` 워크스페이스에서 쓰는 pane 배치와 점유 상태를 관리합니다.
도크 플러그인마다 자리 규칙을 따로 구현할 필요 없이, 레이아웃 정책·점유 상태·정리 로직을 이 플러그인 한 곳에서 관리합니다.

## 설치

```sh
herdr plugin install vrwolf1004/herdr-dock-grid
```

다른 플러그인은 복사본이 아니라 `herdr plugin link` 로 연결한 herdr-dock-grid 를 씁니다. 연결되어 있으면 플러그인은 `dockgrid_core.dock_layout` 과 `dockgrid_extend.herdr_api` 를 씁니다. 연결이 없으면 플러그인은 안내 후 종료합니다.

## 액션

| 액션 | 기능 |
| --- | --- |
| `list` | 도크 목록과 pane 생존 여부 확인 |
| `reset` | 사라진 도크 정리 |
| `snapshot` | 현재 레이아웃 스냅샷 저장 |

Windows에서는 각 액션 ID 뒤에 `-windows`를 붙입니다. 예:

```sh
herdr plugin action invoke list-windows --plugin herdr-dock-grid
```

## 요구 사항

- herdr 0.9.0 이상
- Windows, Linux, macOS (Windows에서만 테스트; Linux·macOS 는 미검증)
- Python 3.9 이상

## 문서

- [docs/mod-usage.ko.md](docs/mod-usage.ko.md): herdr-app mod 사용법 (미니맵, 카드, mod 아이콘과 이름)
- [docs/design-install-order.md](docs/design-install-order.md): 설치와 실행 순서, marker 기준 규칙
- [docs/design-multi-dock.md](docs/design-multi-dock.md): 여러 도크 워크스페이스
- [docs/migration-guide.md](docs/migration-guide.md): 각 플러그인을 이 모듈로 옮기는 방법
- [docs/common-todo.md](docs/common-todo.md): 플러그인 공통 결정과 작업
- [docs/todo.md](docs/todo.md): 이 플러그인의 상태
- [추가 항목](docs/readme-extras.ko.md): README에서 옮긴 항목

## 프로젝트 응원하기

프로젝트가 도움이 되셨다면 커피 한 잔으로 개발을 응원해 주세요.

[![Ko-fi에서 응원하기](https://img.shields.io/badge/Ko--fi-%EC%9D%91%EC%9B%90%ED%95%98%EA%B8%B0-FF5E5B?style=for-the-badge&logo=buymeacoffee&logoColor=white)](https://ko-fi.com/dev_ohyt)
