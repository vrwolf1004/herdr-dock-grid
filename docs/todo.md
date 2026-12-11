# herdr-dock-grid 개선 TODO

`herdr-dock-grid`를 2x2 pane 배치 유틸리티에서 공용 도크 관리 계층으로 발전시키기 위한 작업 목록이다.

## P0 - 안정성 및 공용화 기반

- [ ] **공용 모듈 설치와 로드 경로를 확정한다.**
  - 모든 도크 플러그인이 동일한 `herdr-dock-grid` 버전을 사용하도록 설치·업데이트 방식을 정한다.
  - 플러그인별 복사본은 두지 않는다. `herdr plugin link` 로 연결된 원본만 쓰고, 연결 확인 방법과 버전 호환 정책을 문서화한다.
  - GitHub 설치본에서도 공용 플러그인 경로를 안정적으로 찾는 방법을 확인한다.

- [x] **도크 상태 레지스트리를 만든다.**
  - 플러그인이 `plugin_id`, 제목, 기본 위치, 최소 크기, 콘텐츠 진입점을 선언해 등록하도록 한다.
  - 레지스트리에 workspace ID, pane ID, 레이아웃 버전, 마지막 확인 시각을 저장한다.
  - 재시작 시 등록 정보와 실제 `herdr pane list` 결과를 대조해 사라진 pane과 오래된 상태를 정리한다.

- [x] **점유 처리의 경쟁 조건을 제거한다.**
  - 현재의 빈 `*.dock` marker와 대기 시간 기반 순서 제어를 원자적 잠금 또는 단일 상태 갱신 방식으로 교체한다.
  - 동시 실행, 실행 중 강제 종료, marker 파일 손상 시나리오에서 중복 pane 할당이 없어야 한다.
  - pane ID가 현재 도크 워크스페이스에 속하는지 검증한 뒤에만 점유 상태로 인정한다.

- [x] **도크 수명주기 API를 정의한다.**
  - `register`, `ensure`, `release`, `reconcile`의 책임과 오류 처리를 명확히 한다.
  - 플러그인 종료·비활성화 때 pane과 상태를 정리하는 규칙을 정한다.
  - 사용 중인 pane, sidebar pane, 다른 플러그인 pane은 정리 과정에서 절대 변경하지 않는다.

- [ ] **복사본을 없애고 설치본에만 붙는다 (결정: 2026-12-02).**
  - 플러그인의 복사본(`src/dock_layout.py`, `src/herdr_api.py`)은 제거했고(2026-12-10 확인: 어느 저장소에도 없음), `herdr plugin link` 로 연결된 `herdr-dock-grid` 를 `installed_plugin_path` 로 찾아 붙인다.
  - 연결(설치본)이 없으면 설치 안내를 담은 명확한 메시지를 내고 종료한다.
  - 붙이는 로직은 단순하게 둔다. `installed_plugin_path("herdr-dock-grid")` 로 경로를 찾고 `src` 를 `sys.path` 앞에 넣는 것이 전부다. herdr 버전과 herdr-app 버전이 서로 다를 수 있으므로 버전 협상이나 호환 검사 로직은 넣지 않는다. 공개 API 가 바뀌면 메이저 버전으로 알린다.
  - 외부 플러그인도 같은 방식으로 붙을 수 있도록 공개 API 목록과 버전 범위(`>=0.7,<0.8` 같은 형식)를 문서화하고, 공개 API 가 바뀌면 메이저 버전을 올린다.
  - 이 결정은 `docs/common-todo.md` 의 "grid 연결 여부 (선택)" 결정을 뒤집는다. 플러그인 쪽 제거는 아직 하지 않았다(아래 참고).
  - 참고: 연결이 없으면 도크 플러그인은 동작하지 않는다. 2026-12-10 에 `find` 로 확인했을 때 다른 저장소에 dock_layout.py, herdr_api.py 복사본 파일은 없었다.

## P1 - 레이아웃 관리

- [x] **고정 2x2 규칙을 레이아웃 정책으로 분리한다.**
  - 현재 `DOCK_ORDER`와 split 순서를 코드 상수에서 분리한다.
  - 기본 정책은 호환성을 위해 2x2를 유지하되, 등록 순서와 새 플러그인 추가가 복사본 수정 없이 가능해야 한다.
  - 지원 가능한 pane 수를 넘을 때의 동작을 명시한다. 예: 빈 pane 재사용, 새 행/열 생성, 사용자 확인.
  - [x] `dock_cli.py policy set <name>` 추가 (2026-12-11). 모르는 이름과 인자 누락은 거부하며 `tests/test_dock_layout.py` 로 확인했다.
  - [ ] 새 정책을 추가하려면 `LAYOUT_POLICIES` 와 `split_for_layout_policy` 에 분기를 넣는다. 정책 정의를 설정 파일로 옮기는 것은 아직 하지 않았다.

- [ ] **레이아웃 저장·복원과 마이그레이션을 구현한다.**
  - [x] 현재 pane topology를 버전 관리 스냅샷으로 저장·조회한다.
  - [ ] 전체 레이아웃 setter가 제공되면 스냅샷 복원과 안전한 마이그레이션을 구현한다.
  - 워크스페이스별 레이아웃과 레이아웃 버전을 저장한다.
  - 버전 변경 시 기존 pane을 안전하게 이전하고, 실패하면 검증된 마지막 레이아웃으로 복원한다.
  - 사용자가 조정한 pane 위치와 크기를 기본 정책보다 우선한다.

- [x] **도크 조작 API를 추가한다.** (`list_docks`, `reset_dock_state`, `release_dock_pane`, `src/dock_cli.py`, herdr 액션 `list`/`reset`/`snapshot`)
  - `close`/`move`는 다른 플러그인 pane에 영향을 줄 수 있어 제외했다. 소유 플러그인이 자기 pane을 닫도록 `release_dock_pane`만 제공한다.
  - 플러그인과 UI가 사용할 열기, 닫기, 표시/숨김, 이동, 초기화 API를 제공한다.
  - API 호출 실패는 성공처럼 처리하지 말고 원인을 포함해 호출자에게 반환한다.

## P2 - 플러그인 이전 및 UX

- [ ] **기존 플러그인을 공용 등록 모델로 이전한다.**
  - 우선 `herdr-timekit`, `herdr-simple-git`, `herdr-talk`을 이전한다.
  - 이후 이전 방식이 다른 `radio`, `ai-feedbag`, `stockpulse`을 이전한다.
  - 각 플러그인에서 중복된 도크 배치·marker 관리 코드를 제거한다.

- [ ] **talk 도크 블록 클릭 시 대화창 포커스를 실제 herdr 에서 확인한다.**
  - 유지 정책(10분 무활동 후 블록 제거)은 `docs/common-todo.md` 에서 결정됐다.

- [ ] **관리 UI 필요성을 검토한다.**
  - 등록된 도크 목록, 표시/숨김, 위치 초기화, 레이아웃 초기화를 최소 기능으로 검토한다.
  - UI는 공용 상태 레지스트리와 수명주기 API가 안정화된 뒤에 추가한다.

## 결정 기록 (2026-12-11)

- [x] **`--no-focus` 적용 범위 (결정: 기본값 유지, 호출처 변경 없음)**: `grid_split`, `split_for_layout_policy`, `ensure_dock_pane` 의 `focus` 기본값은 `True`(기존 포커스 이동)로 둔다. 7개 호출처(`radio.py:545`, `timekit.py:337`, `simple-git dock.py:377`, `feedbag.py:187`, `stockpulse.py:211`, `talk.py:195`, `tetris plugin.py:162`)는 바꾸지 않는다.
- [ ] **재결정 조건**: 실제 herdr 에서 `pane split --no-focus` 가 포커스를 유지하는지 확인한 뒤 호출처 적용을 다시 정한다. 확인 방법: 도크 블록을 `focus=False` 로 띄운 뒤 입력 중이던 pane 에 포커스가 남는지 본다.

## 검증 기준

- [ ] 공용 모듈 설치본 사용과 fallback 경로 각각에서 도크 플러그인을 동시에 시작해도 pane이 겹치지 않는다.
- [ ] 플러그인 강제 종료와 herdr 재시작 후 오래된 점유 상태가 복구된다.
- [ ] 존재하지 않거나 다른 워크스페이스에 속한 pane ID는 재사용하지 않는다.
- [ ] 사용자 조정 레이아웃이 재시작과 레이아웃 마이그레이션 뒤에도 보존된다.
- [ ] 이전한 모든 플러그인이 기존 단위 테스트와 실제 `herdr plugin action invoke` 점검을 통과한다.

## 개선 제안 (2026-10-23)

공용 모듈이므로 항목은 공용 동작 중심이다. 2026-10-23 당시 복사본을 쓰던 플러그인은

- [x] herdr CLI 호출 제한 시간(`cli()`, `HERDR_CLI_TIMEOUT_SECONDS`). 같은 문제가 남은 경로는 아래 소스 분석 1번에 있다.
- [x] 레지스트리 잠금 안의 herdr 호출은 의도된 설계다. 배정·초기화·정리는 같은 순간의 목록이 필요해 잠금 안에서 부르고, 보고(`list_docks`)와 스냅샷 저장은 잠금 밖에서 부른다.
- [x] `wait_for_earlier` 삭제(호출자 없음 확인).
- [x] 복사본과 원본 비교: `tools/check_copies.py` (같으면 0, 다르면 1).
- [ ] (취소: 링크 방식으로 바꾸면서 `tools/check_copies.py` 와 그 테스트를 2026-12-10 에 삭제했다.)

## herdr-app 버전 개선점 (mod: `herdr-app/mods/dock-grid`)

herdr-app 에서 도크를 보여 주는 mod(미니맵 아이콘 + 카드)의 남은 작업이다. 라디오 등 다른 mod 와 맞춘다.

- [ ] **우측하단 고정 위치를 확실히 한다.**
  - 미니맵 아이콘을 드래그하면 Herdr 가 위치를 저장해 레이아웃 설정(`align: "end"`)보다 우선한다. 재시작해도 가운데·위쪽에 남는 문제가 있다.
  - `layouts/.state/my-layout.json` 과 `view.json` 어디에 저장되는지 확인하고, 초기화 방법을 정한다.
  - 드래그 자체를 막을지(현재 `stopPropagation` 으로 막음) 실제로 막히는지 확인한다.
- [ ] **미니맵 칸 색을 실제 도크 상태와 맞춘다.**
  - 지금은 herdr-app 의 space 와 터미널 `status` 로 `live` 를 판정한다(`idle` 이 아닌 상태). 원래 기준(dock 마커와 레지스트리)과 다르므로 실제 도크를 켠 상태에서 색이 맞는지 확인한다.
  - herdr 서버가 꺼져 있을 때 `dock_cli.py` 대신 herdr-app 기준으로 동작하는지 확인한다.
- [ ] **카드(모달) 열기·닫기를 정리한다.**
  - 개별 mod 아이콘 클릭은 `openOverlay` 로 열고 저장된 id 로 닫는다. Esc 로 닫히면 저장된 id 가 남아 다음 클릭이 한 번 헛돈다. 이 상태를 정리한다.
  - 모달은 드래그로 옮기고, herdr-app 을 다시 켜면 가운데에서 연다(세션 키 방식). 실제로 확인한다.
  - 대화상자 안의 버튼 클릭이 창 드래그와 충돌하지 않는지 확인한다.
- [ ] **저장된 창이 재시작 때 되살아나는 문제를 막는다.**
  - 열린 창의 위치가 `windows.json` `places` 에 남아 재시작 뒤 다시 뜬다. 그래서 `windows.json` 을 비우는 수동 작업이 필요했다. 자동으로 정리되는 방법을 찾는다.
- [ ] **mod 줄과 설정 버튼을 정리한다.**
  - 설정(⚙) 버튼은 지금 숨겨 두었다(`pickIcon` 은 남김). 다시 보일지 정한다.
  - mod 가 많아질 때 한 줄이 카드 너비를 넘으면 어떻게 할지 정한다(줄바꿈 또는 스크롤). 설치된 `herdr-*` mod 는 4개다.
  - mod 목록은 `~/.config/herdr-app/mods` 의 `herdr-*` 폴더 기준이다. 이름 규칙이 바뀌면 필터도 바꾼다.
- [ ] **디자인을 맞춘다.**
  - `toolbar_ui.html` 의 흰 패널·연한 타일·라벨·눌린 상태 스타일을 적용했다. 그라데이션 강조 타일과 호버 효과는 넣지 않았다.
  - SVG 아이콘은 `dock-grid`, `herdr-radio`, `herdr-tetris`, 기본 `box`, `gear`, `chevron` 이다. `herdr-ai-feedbag`, `herdr-simple-git` 아이콘은 아직 없다.
  - 아이콘 박스와 여백은 줄였다. 실제 화면에서 간격과 라벨 말줄임이 맞는지 확인한다.
- [ ] **라디오와 동작을 맞춘다.**
  - 라디오의 `—` 는 ♫ 아이콘으로 접는다(드래그 고정 방식). 카드 모달을 드래그로 옮기는 방식과 맞출지 정한다.
- [ ] **검증한다.**
  - `herdr-app check mods/dock-grid` 는 통과한다. 카드를 실제로 열어 mod 줄, 아이콘 클릭 열기·닫기, 설정 숨김, 디자인을 화면에서 확인한 적은 아직 없다.

## 소스 분석 개선점 (2026-12-02)

`src/` 와 `tests/` 를 직접 읽고 찾은 문제다. 단위 테스트는 `python -m pytest tests` 로 34개 통과, 2개 실패(아래 5번)다.

### 1. herdr 호출 제한 시간이 빠진 경로가 두 곳 있음 (우선순위 높음)

- **현상**:
  - `installed_plugin_path` 의 `subprocess.run([herdr_bin(), "plugin", "list"], ...)` 에 `timeout` 이 없다(`src/herdr_api.py:165`). herdr 가 멈추면 끝나지 않는다.
  - Windows named pipe 요청(`_exchange_pipe`)은 `SOCKET_TIMEOUT_SECONDS` 를 쓰지 않는다. `request()` 는 그 값을 `_exchange_unix` 에만 건다(`src/herdr_api.py:101`). 파이프의 쓰기와 `_read_line` 이 응답 없이 기다리면 `ensure_dock_pane` 등 호출자 전체가 멈춘다.
- **개선안**:
  - `installed_plugin_path` 는 `cli_timeout()` 을 쓰고, 시간 초과는 `None` 을 돌려준다(함수의 기존 계약).
  - named pipe 는 읽기·쓰기를 제한 시간으로 감싸 `HerdrError` 로 바꾼다. 구현이 어려우면 unix 경로와 같은 기준을 문서에 적고 나중에 맞춘다.
- **범위**: `src/dockgrid_extend/herdr_api.py` (`installed_plugin_path`, `_exchange_pipe`, `request`)
- **확인**: 응답하지 않는 가짜 `HERDR_BIN_PATH` 와 읽기만 하는 named pipe 서버로 제한 시간 안에 `None` 또는 `HerdrError` 가 나는지 본다. 실행하지 않았다(확인 필요).

### 2. 잠금 유효 시간이 herdr 호출 시간과 겹쳐 잠금을 뺏길 수 있음 (우선순위 높음)

- **현상**: `registry_lock` 은 잠금 디렉터리의 mtime 이 `DOCK_MARKER_STALE_SECONDS`(10초) 를 넘으면 오래된 잠금으로 보고 지운다(`src/dock_layout.py:153-172`). mtime 은 `mkdir` 때 한 번만 정해지고 갱신되지 않는다. 그런데 잠금을 쥔 채 부르는 herdr 호출 하나의 제한 시간이 10초(`CLI_TIMEOUT_SECONDS`)이고, `ensure_dock_pane` 은 `workspace list`, `pane list`, `agent list`, `pane split` 등을 연달아 부른다. 느린 herdr 에서는 정상 작업 중에도 10초가 지나 다른 프로세스가 잠금을 지우고 같은 자리를 배정할 수 있다. 1번의 제한 시간 도입이 이 위험을 키울 수 있다.
- **개선안**: 잠금 소유자가 살아 있는 동안 mtime 을 갱신하거나(작업 단위마다 `os.utime`), 잠금 안에 PID·시작 시각을 적고 소유자 프로세스가 죽었을 때만 지운다. 잠금 유효 시간은 herdr 호출 상한의 합보다 길게 잡는다.
- **범위**: `src/dock_layout.py` (`registry_lock`), 잠금을 쥐는 모든 함수
- **확인**: herdr 호출을 11초 이상 지연시키는 가짜 실행 파일로 `ensure_dock_pane` 을 두 프로세스에서 동시에 불러 같은 pane 이 두 번 배정되지 않는지 본다. 실행하지 않았다(확인 필요).

### 3. 공용 모듈의 socket 요청 id 가 `timekit` 으로 고정됨

- **현상**: `request()` 가 `"id": f"timekit:{time.time_ns()}"` 를 쓴다(`src/herdr_api.py:140`). 공용 모듈인데 한 플러그인 이름이 들어가 있어 herdr 로그에서 요청 출처가 잘못 보인다. 복사본 일곱 개에 같은 값이 있다.
- **개선안**: 중립 이름(`"dock-grid"` 등)으로 바꾸거나 호출자가 정하게 인자로 받는다.
- **범위**: `src/dockgrid_extend/herdr_api.py` (`request`)
- **확인**: herdr 로그에서 요청 id 를 본다. 실행하지 않았다(확인 필요).

### 4. `cli()` 의 JSON 파싱 오류가 `HerdrError` 가 아님

- **현상**: `cli()` 는 `json.loads(output)` 실패를 `ValueError` 로 올린다(`src/herdr_api.py:81`). `dock_cli.py` 는 `ValueError` 도 잡지만, 플러그인 쪽 호출자는 `HerdrError` 만 잡는 경우가 많아 잘못된 응답 하나가 처리되지 않은 예외가 된다.
- **개선안**: 파싱 실패를 `HerdrError` 로 감싸 "실패는 `HerdrError` 하나로 온다"는 계약을 지킨다.
- **범위**: `src/dockgrid_extend/herdr_api.py` (`cli`)
- **확인**: 잘못된 JSON 을 내는 가짜 실행 파일로 `cli()` 를 불러 예외 종류를 본다. 실행하지 않았다(확인 필요).

### 5. 단위 테스트 2개가 실행 중인 herdr 서버를 요구함

- **현상**: `python -m pytest tests` 에서 `tests/test_dock_layout.py::DockOperationTests::test_list_docks_reports_liveness` 와 `test_reset_removes_only_dead_markers` 가 실패한다. 오류는 `HerdrError: herdr workspace list: server_not_running ... no herdr server is running` 이다. 두 테스트가 herdr 를 가짜로 바꾸지 않고 실제 CLI 를 부른다. herdr 가 꺼져 있으면 실패하고, 켜져 있으면 실제 워크스페이스 상태에 따라 결과가 달라진다.
- **개선안**: `herdr_api.cli` 와 `herdr_api.request` 를 테스트 안에서 가짜 응답으로 바꾼다(`unittest.mock.patch`). 실제 herdr 확인은 별도 점검 스크립트로 분리한다.
- **범위**: `tests/test_dock_layout.py`
- **확인**: herdr 를 끈 상태에서 `pytest tests` 가 모두 통과하는지 본다.

## 결정 기록

- **플러그인 로더 중복 유지 (결정: 2026-12-02)**: 일곱 플러그인의 `herdr plugin list` 로더(약 12줄)는 중복으로 둔다. 로더는 grid 를 찾기 전에 실행되어야 해서 공용 모듈로 뺄 수 없다. herdr 가 링크된 grid 경로를 환경변수로 넘겨주면 그때 로더를 지운다.

## 2026-12-11 점검 반영 (worker 회신 기준)

- [x] **herdr CLI 호출 제한 시간**: `herdr_api.cli()` 와 `installed_plugin_path()` 모두 `CLI_TIMEOUT_SECONDS`(10초) 제한이 있다. 이전 메모의 "제한 없음" 은 낡은 내용이다.
- [x] **레지스트리 잠금 stale 기준 분리**: 잠금 stale 기준이 CLI 제한 시간과 같아(10초) 살아 있는 잠금을 뺏길 수 있었다. `REGISTRY_LOCK_STALE_SECONDS = 30`, `DOCK_WAIT_SECONDS = 15` 로 분리했다. 실제 herdr 부하에서는 확인하지 않았다.
- [x] **도크 pane 분할 포커스 옵션 (공용 함수)**: `grid_split(anchor, cwd, focus=True)`, `split_for_layout_policy(..., focus=True)`, `ensure_dock_pane(key, cwd, focus=True)` 에 옵션을 추가했다. `focus=False` 면 split 에 `--no-focus` 를 붙인다 (`src/dockgrid_core/dock_layout.py`). 기본값은 기존 동작(포커스 이동)이다. 근거 테스트: `GridSplitFocusTests` 3개 (`tests/test_dock_layout.py`). 34 tests OK.
  - 미확인: 실제 herdr 에서 `pane split --no-focus` 가 포커스를 유지하는지. 확인 방법: 도크 블록을 `focus=False` 로 띄운 뒤 입력 중이던 pane 에 포커스가 남는지 본다.
  - 호출처 적용은 아래 "결정 필요" 절.

- [ ] **플러그인 쪽 복사본 정리**: radio·timekit·simple-git·feedbag 의 `ensure_intro`, `keep_at_bottom`, `is_sidebar` 중복은 아직 남아 있다 (각 저장소 todo 에 파일:줄 기재).
