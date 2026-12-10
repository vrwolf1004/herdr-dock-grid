# 인수인계: 도크 공용 모듈 적용 (Copilot 용)

## 목적
herdr-dock 워크스페이스의 2x2 배치와 자리 규칙을 한 곳(`herdr-dock-grid/src/dockgrid_core/dock_layout.py`)에서 관리한다.
herdr-dock-grid 를 `herdr plugin link` 로 연결하면 그 원본을 쓴다. 연결이 없으면 plugin 은 안내 후 종료한다.

## 현재 상태 (커밋 안 됨)

| 항목 | 상태 |
|---|---|
| herdr-dock-grid | 0.7.1. 다중 워크스페이스(`herdr-dock`, `herdr-dock2`, ...) 구현 완료. 죽은 pane 의 표시 파일도 `ensure`/`reconcile` 때 정리. 단위 테스트 19개 통과. 마지막 커밋 `cd29f5f`(0.6.1) 이후 변경은 커밋하지 않았다. |
| 플러그인 복사본 | 복사 방식은 2026-12-10 에 없앴다. 플러그인은 `herdr plugin link` 로 연결한 dock-grid 를 쓴다(복사본 없음) |
| 설치 | `herdr-dock-grid` 는 local link 로 설치됨(연결이 필요하다: 연결이 없으면 plugin 은 안내 후 종료하며, 다중 워크스페이스와 관리 기능은 연결된 설치본에서만 쓸 수 있다). 액션 `list`, `reset`, `snapshot`(`*-windows` 포함) 사용 가능 |

## 실제 herdr 검증 결과

- 5번째 블록(stockpulse 대시보드)이 `herdr-dock2` 에 뜨고 레지스트리에 `workspace_id` 가 기록된다. 기존 4개 블록과 겹치지 않는다.
- 블록이 없는 `herdr-dock2` 는 `reset` 에서 닫힌다. 사이드바 pane 은 빈 자리 검사에서 제외한다. 첫 `herdr-dock` 은 닫지 않는다.
- stockpulse pane 을 강제로 닫으면(`herdr pane close`) 다음 `ensure_dock_pane` 호출 때 레지스트리 항목과 표시 파일이 정리된다(0.7.1). `reset` 은 필요 없다.
- `herdr-dock-grid/src/dockgrid_core/dock_layout.py`: 원본.
- `herdr-dock-grid/src/dockgrid_extend/herdr_api.py`:
- 각 plugin: 복사본 없음. `dockgrid_core.dock_layout`, `dockgrid_extend.herdr_api` 를 연결된 원본에서 import 한다.
- 각 plugin 의 `load_dock_layout()`: 연결된 설치본을 찾아 쓰고, 없으면 안내 후 종료. 모듈 `dock` 으로 불러 쓴다.

## 규칙 (반드시 지킬 것)
1. 공용 로직을 바꾸려면 **원본(herdr-dock-grid)** 을 먼저 고친다. 다른 plugin 은 `herdr plugin link` 로 이 원본을 읽으므로 따로 맞출 파일이 없다.
2. 공용 모듈은 모든 `*.dock` marker를 동적으로 읽는다. 새 플러그인은 고정 순서 목록을 수정하지 않고 marker와 `ensure_dock_pane()`으로 점유를 등록한다.
3. 바뀐 plugin 은 `herdr-plugin.toml` 의 version 을 올린다.
4. herdr 플러그인끼리 모듈을 공유하지 않는다는 원칙은 그대로다. 설치본 참조는 `herdr plugin list` 에 경로가 보이는 local 설치에만 된다.

## 남은 일 (우선순위 순)
완료: 레지스트리/락/마커 우선 정합, 배치 정책, 레이아웃 스냅샷 저장·조회, `list`/`reset`/`snapshot` 동작과 CLI(`src/dock_cli.py`), 다중 워크스페이스, 한영 README, 플러그인 6개 복사본 동기화, 실제 herdr 확인.
1. **stockpulse 강제 닫기**: 결정 완료. 다음 `ensure_dock_pane` 호출 때 정리한다(`common-todo.md`).
2. **레이아웃 복원**: herdr 에 전체 배치 설정 API 가 없어 보류. 스냅샷 저장·조회만 가능.
3. **프로토콜 버전 불일치 경고**: 옛 버전 플러그인의 동작을 확인한 뒤 결정.
4. **소개 칸(`ensure_intro`)**: timekit, simple-git 에만 있다. 공용 모듈에는 넣지 않기로 했다. 소개 내용은 plugin 별로 둔다.
5. **GitHub 설치본 경로**: `herdr plugin list` 가 GitHub 설치본의 폴더를 보여 주지 않으면 연결 경로를 찾지 못한다. 이 경우 plugin 은 안내 후 종료한다. 실제 설치본 경로를 찾는 방법을 확인할 것.

## 알려진 문제
- talk 도크 블록: 자동 종료 유지로 결정됐다. 블록은 10분 무활동 후 사라진다.
- talk 블록 클릭 시 대화창 포커스: 실제 herdr 에서 확인하지 않았다.
- simple-git: 상태 폴더 환경변수가 없으면 표시 파일 위치가 timekit 과 달라진다. herdr 가 항상 환경변수를 주는지 확인할 것.
- simple-git 에이전트가 25초 넘게 등록되지 않은 적이 있었다(이후 재실행 때는 정상). 원인 미확인.
- 정지 후 simple-git 의 이전 pane 이 빈 pane 으로 남은 적이 있다. 원인 미확인.

## 테스트 명령
```
cd <plugin 폴더>
python -m py_compile src/*.py
python -m unittest discover -s tests -q
```
herdr 동작 확인은 `herdr plugin action invoke <action> --plugin <id>` 로 하고, 결과는 `herdr pane list`, `herdr agent list`, `%LOCALAPPDATA%\herdr\plugins\*.dock` 로 본다.
