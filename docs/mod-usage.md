# herdr-app mod usage (dock-grid)

The `dock-grid` mod is the herdr-app view of the dock workspace. It has two parts:

- **Minimap icon**: a 64px tile that shows the 2x2 dock grid. Click it to open the card.
- **Card**: lists the installed `herdr-*` mods as tiles. Click a tile to open that mod, right-click it to change its icon and name.

Docks come from herdr-app itself (its spaces), so the mod works without the standalone herdr server.

## Reading the minimap

Each of the four squares is one dock, in the order of the spaces herdr-app lists.

| Look | Meaning |
| --- | --- |
| Accent colour, full opacity | Live: a terminal in this dock has an agent status other than idle |
| Foreground colour, 80% | Dock exists, nothing is running in it |
| Foreground colour, 30% | Empty slot |

The minimap refreshes when the mod loads. Reopen the card (collapse, then click the icon again) to see a new state.

## Opening the card

1. Click the minimap icon. The card replaces it.
2. Click the chevron at the top right (or press Escape) to collapse the card back to the icon.

## Opening a mod

- Left-click a mod tile to open that mod as a window. The tile stays pressed while the window is open.
- Click the same tile again to close the window.
- `herdr-talk` opens its chat window directly, without its card.

Only mods whose folder name starts with `herdr-` are listed. `dock-grid` itself is not listed.

## Changing a mod's icon and name

Right-click a mod tile. The card changes to the editor:

- **Name field** (top): the current label is filled in. Type a new name and press **Enter** to save it. Empty input and Enter restore the default label, which is the folder name without its `herdr-` prefix.
- **Icon grid** (below): Lucide icons, 5 per row, 4 rows visible. Scroll for more. Click an icon to use it for this mod.
- **Close**: leaves the editor without saving the name. An icon you already clicked stays set.

Names and icons are saved as herdr-app shared state, so they survive restarts of herdr-app.

The icon you pick is drawn in the text colour. Other pictures (PNG, etc.) keep their own colours.

## Keyboard

| Key | Action |
| --- | --- |
| Escape | Closes the dock-grid overlay (when it is open as an overlay) |
| Enter (name field) | Saves the name |

## Troubleshooting

- **The card shows no mods**: the mod reads `~/.config/herdr-app/mods`. Check that the mod folders start with `herdr-` and that herdr-app has been restarted or the mod reopened after adding one.
- **All four squares are faint or empty**: herdr-app did not return any spaces. Run `herdr-app ls` in a terminal to check.
- **A name or icon did not change**: the label is read when the card renders. Collapse and reopen the card, or reopen the mod.
- **Changes to `main.js` do not show**: herdr-app loads the mod from `~/.config/herdr-app/mods/dock-grid`, not from this repository. Copy the file there (see the [README](../README.md#herdr-app)) and reopen the mod.
