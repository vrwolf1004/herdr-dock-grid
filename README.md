# herdr-dock-grid

[**English**](README.md) | [한국어](README.ko.md) | [Русский](README.ru.md) | [Français](README.fr.md) | [Español](README.es.md) | [Deutsch](README.de.md) | [日本語](README.ja.md)

Languages: English (default) · Korean · Russian · French · Spanish · German · Japanese (documentation only; no UI)

Shared pane allocation and state management for the `herdr-dock` workspace used by herdr plugins.
Dock plugins no longer need their own slot rules: this plugin keeps the layout policy, the
occupancy state, and the cleanup logic in one place.

## Installation

```sh
herdr plugin install vrwolf1004/herdr-dock-grid
```

Other plugins use this repository through `herdr plugin link`, not a copy. When herdr-dock-grid is linked, a plugin uses its `dockgrid_core.dock_layout` and `dockgrid_extend.herdr_api`. Without the link, the plugin stops with a message.

## herdr-app

The dock view is also available as a herdr-app mod in `herdr-app/mods/dock-grid/`. It shows the docks as a 2x2 minimap, lists the installed `herdr-*` mods, and lets you change each mod's icon and name.

1. Copy `herdr-app/mods/dock-grid` to `~/.config/herdr-app/mods/dock-grid`.
2. Open the command palette and choose "Dock grid: open".

The mod reads the docks from `herdr-app ls`, so it works without the standalone herdr server. It does not run `src/dockgrid_extend/dock_cli.py`. Usage is in [docs/mod-usage.md](docs/mod-usage.md) ([한국어](docs/mod-usage.ko.md)).

### Pane grid script (copy)

`scripts/start-pane-mod.bat` and `scripts/start-pane-mod.ps1` build a pane grid below the cmd pane and pick a mod for each pane. These scripts are Windows only (cmd and PowerShell); there is no Linux or macOS equivalent. The `open-*.bat` scripts here open the herdr-ai-feedbag mod and its TUI as panes or in the current window.

## Actions

| Action | What it does |
| --- | --- |
| `list` | List docks and whether their panes are alive |
| `reset` | Clean up stale docks |
| `snapshot` | Save the current layout snapshot |

On Windows, append `-windows` to each action ID. Example:

```sh
herdr plugin action invoke list-windows --plugin herdr-dock-grid
```

## Requirements

- herdr 0.9.0 or later
- Windows, Linux, or macOS (tested only on Windows; Linux and macOS are not verified)
- Python 3.9 or later

## Documentation

- [docs/mod-usage.md](docs/mod-usage.md): herdr-app mod usage (minimap, card, mod icons and names) ([한국어](docs/mod-usage.ko.md))
- [docs/design-install-order.md](docs/design-install-order.md): install and start order, marker-based rules
- [docs/design-multi-dock.md](docs/design-multi-dock.md): multiple dock workspaces
- [docs/migration-guide.md](docs/migration-guide.md): moving each plugin to this module
- [docs/common-todo.md](docs/common-todo.md): decisions and work shared across plugins
- [docs/todo.md](docs/todo.md): this plugin's status
- [Additional sections](docs/readme-extras.md): sections moved out of this README

## Support the project

If this project is useful to you, consider buying the developer a coffee.

[![Support on Ko-fi](https://img.shields.io/badge/Ko--fi-Support-FF5E5B?style=for-the-badge&logo=buymeacoffee&logoColor=white)](https://ko-fi.com/dev_ohyt)
