# 추가 항목 (README에서 옮김)

## 구성

- `src/dockgrid_core/dock_layout.py`: `*.dock` marker(정본), 레지스트리(`herdr-dock-grid.json`), 원자적 잠금, 레이아웃 정책, 스냅샷, 조작 API
  - 조회만 하는 호출(`list_docks`, `save_layout_snapshot`, `get_layout_snapshot`)은 herdr에 묻는 부분을 레지스트리 잠금 밖에서 합니다. `ensure_dock_pane`, `reset_dock_state`, `reconcile_dock_state`는 확인하는 pane 목록과 같은 순간의 목록이 필요해서 잠금을 쥔 채 herdr에 묻습니다.
- `src/dockgrid_extend/dock_cli.py`: 관리 명령 (`list`, `status`, `reconcile`, `reset`, `snapshot`, `policy`). 실행은 Windows에서 `python -X utf8 src/dockgrid_extend/dock_cli.py list`, Linux·macOS에서 `python3 -X utf8 src/dockgrid_extend/dock_cli.py list` 입니다(`herdr-plugin.toml`과 같은 명령. Linux·macOS는 미검증)
- `src/dockgrid_extend/herdr_api.py`: herdr CLI/socket 호출, 설치된 플러그인 경로 탐색
  - CLI 호출은 기본 10초가 지나면 제한 시간에 걸립니다. 환경 변수 `HERDR_CLI_TIMEOUT_SECONDS`로 바꿀 수 있습니다. 숫자가 아니거나 0 이하면 10초를 씁니다.
  - 제한 시간이 지나면 `check=True` 호출은 `HerdrError`("no response within N s")를 내고, `check=False` 호출은 `None`을 돌려줍니다. herdr가 오래 응답하지 않으면 멈추는 대신 이 오류가 납니다.

## API (`dock_layout`)

| 함수 | 설명 |
| --- | --- |
| `ensure_dock_pane(key, cwd)` | 도크 pane을 확보해 `(workspace_id, pane_id)` 반환. 이미 점유했으면 그대로 반환 |
| `release_dock_pane(key)` | 점유와 marker 해제 (pane 자체는 건드리지 않음) |
| `register_dock(key, ...)` | 제목·기본 위치·최소 크기·진입점 선언 |
| `reconcile_dock_state()` | marker와 실제 pane으로 레지스트리 재구성 |
| `list_docks()` | 도크별 pane 생존 여부 조회 (읽기 전용) |
| `reset_dock_state()` | 사라진 pane의 marker·할당 정리 |
| `get_layout_policy()` / `set_layout_policy()` | 레이아웃 정책 (현재 `grid-2x2`, 최대 4칸) |
| `save_layout_snapshot()` / `get_layout_snapshot()` | pane topology 스냅샷 저장·조회 |

## 규칙

- marker가 정본입니다. 레지스트리는 marker와 실제 pane에서 재구성되는 보조 인덱스입니다. 자세한 내용은 [docs/design-install-order.md](docs/design-install-order.md)를 참고하세요.
- 다른 플러그인은 복사본이 아니라 `herdr plugin link` 로 연결한 이 저장소를 씁니다. 연결되면 플러그인은 `dockgrid_core.dock_layout` 과 `dockgrid_extend.herdr_api` 를 씁니다. 공용 로직을 바꿀 때는 이 저장소를 먼저 고칩니다.
- `herdr plugin link` 연결이 없으면 플러그인은 안내 후 종료합니다. 다중 워크스페이스와 관리 기능은 연결된 설치본에서 쓸 수 있습니다.
- 블록이 4개 차면 다음 블록은 `herdr-dock2`, 그다음은 `herdr-dock3` 순서로 배치합니다. 빈 `herdr-dockN`(N ≥ 2)은 release 가 아니라 `reset` 에서 닫습니다. 자세한 내용은 [docs/design-multi-dock.md](docs/design-multi-dock.md)를 참고하세요.
- 바뀐 플러그인은 `herdr-plugin.toml`의 version을 올립니다.

## 언어

- 이 플러그인에는 언어 설정이 없습니다. CLI 출력과 메시지는 영문입니다.
- 각 플러그인은 환경 변수 `HERDR_<이름>_LANG`으로 언어를 고릅니다(예: `HERDR_TALK_LANG=ko`, `HERDR_TIMEKIT_LANG=ko`). 플러그인 설정 파일의 `lang` 도 쓸 수 있습니다.
- 이 플러그인의 다국어 지원은 아직 계획에 없습니다. 필요하면 [docs/common-todo.md](docs/common-todo.md)에 적습니다.

## 개발

```sh
# Windows
python -X utf8 -m unittest discover -s tests -q
# Linux / macOS
python3 -X utf8 -m unittest discover -s tests -q
```

상태와 남은 일은 [docs/todo.md](docs/todo.md)를 참고하세요. 레이아웃 복원은 herdr에 전체 topology setter가 없어 보류 중입니다.

