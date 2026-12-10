# Additional sections (moved from README)

## Structure

- `src/dockgrid_core/dock_layout.py`: `*.dock` markers (source of truth), the registry (`herdr-dock-grid.json`), atomic locking, layout policy, snapshots, and management API
  - Read-only calls (`list_docks`, `save_layout_snapshot`, `get_layout_snapshot`) ask herdr outside the registry lock. `ensure_dock_pane`, `reset_dock_state`, and `reconcile_dock_state` still ask herdr while holding the lock, because they must act on the same pane list they check.
- `src/dockgrid_extend/dock_cli.py`: management commands (`list`, `status`, `reconcile`, `reset`, `snapshot`, `policy`). Run one with `python -X utf8 src/dockgrid_extend/dock_cli.py list` on Windows, or `python3 -X utf8 src/dockgrid_extend/dock_cli.py list` on Linux and macOS (same as `herdr-plugin.toml`; Linux and macOS are unverified)
- `src/dockgrid_extend/herdr_api.py`: herdr CLI/socket calls and installed-plugin path lookup
  - CLI calls time out after 10 seconds by default. Set `HERDR_CLI_TIMEOUT_SECONDS` to change it. A value that is not a number, or is 0 or less, falls back to 10 seconds.
  - When a call times out, a `check=True` call raises `HerdrError` ("no response within N s"), and a `check=False` call returns `None`. If herdr does not answer for a long time, expect this error rather than a hang.

## API (`dock_layout`)

| Function | Description |
| --- | --- |
| `ensure_dock_pane(key, cwd)` | Get a dock pane and return `(workspace_id, pane_id)`. Returns the existing pane if already held |
| `release_dock_pane(key)` | Release the allocation and marker (the pane itself is left untouched) |
| `register_dock(key, ...)` | Declare title, default position, minimum size, and entrypoint |
| `reconcile_dock_state()` | Rebuild the registry from markers and live panes |
| `list_docks()` | Report each dock's pane liveness (read-only) |
| `reset_dock_state()` | Clean up markers and allocations whose pane is gone |
| `get_layout_policy()` / `set_layout_policy()` | Layout policy (currently `grid-2x2`, up to 4 slots) |
| `save_layout_snapshot()` / `get_layout_snapshot()` | Save and read the pane topology snapshot |

## Rules

- Markers are the source of truth. The registry is a secondary index rebuilt from markers and live panes. See [docs/design-install-order.md](docs/design-install-order.md).
- Other plugins use this repository through `herdr plugin link`, not a copy. When it is linked, a plugin uses its `dockgrid_core.dock_layout` and `dockgrid_extend.herdr_api`. Change this repository first when shared logic changes.
- Without the `herdr plugin link`, a plugin stops with a message. Multiple dock workspaces and the management actions are available from the linked install.
- When a workspace has 4 blocks, the next block goes to `herdr-dock2`, then `herdr-dock3`, and so on. Empty `herdr-dockN` (N ≥ 2) workspaces are closed by `reset`, not by release. See [docs/design-multi-dock.md](docs/design-multi-dock.md).
- Bump `version` in `herdr-plugin.toml` for every changed plugin.

## Language

- This plugin has no language setting. Its CLI output and messages are in English.
- Each plugin chooses its own language with an environment variable: `HERDR_<NAME>_LANG` (for example `HERDR_TALK_LANG=ko`, `HERDR_TIMEKIT_LANG=ko`). Plugin config files can also set `lang`.
- Adding multi-language support to this plugin is not planned yet. If needed, record it in [docs/common-todo.md](docs/common-todo.md).

## Development

```sh
# Windows
python -X utf8 -m unittest discover -s tests -q
# Linux / macOS
python3 -X utf8 -m unittest discover -s tests -q
```

Status and remaining work: [docs/todo.md](docs/todo.md). Layout restoration is on hold because herdr has no whole-topology setter.

