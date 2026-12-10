// Pure logic of the dock-grid mod: data and functions with no herdr-app, window or drawing calls.
// main.js does the drawing and the herdr-app calls and uses these.

// Icon file per mod (mods/dock-grid/<name>.svg); mods not listed use box.svg.
export const SVG_ICON = { "dock-grid": "grid", "herdr-radio": "radio", "herdr-tetris": "tetris", "herdr-stockpulse": "stockpulse", "herdr-devrun": "devrun" };
// Lucide glyphs in herdr-app's icon set (the files tagged "lucide"); the right-click picker offers only these.
export const LUCIDE = ["activity", "agent", "alarm-clock", "anchor", "apple", "arrow-down", "arrow-down-left", "arrow-left", "arrow-right", "arrow-up", "arrow-up-right", "at-sign", "atom", "ban", "battery", "battery-full", "beef", "beer", "bell", "bell-off", "bluetooth", "bolt", "book", "book-open", "bookmark", "bot", "box", "box-select", "boxes", "braces", "brackets", "brain", "briefcase", "bug", "building", "building-2", "cake", "calendar", "calendar-days", "car", "carrot", "chart-bar", "chart-line", "chart-pie", "check", "check-check", "chevron-down", "chevron-left", "chevron-right", "chevron-up", "circle", "circle-alert", "circle-check", "circle-dot", "circle-x", "clipboard", "clipboard-copy", "clipboard-list", "clock", "code", "code-xml", "coffee", "command", "compass", "contact", "copy", "corner-down-right", "cpu", "download", "earth", "external-link", "factory", "file", "file-archive", "file-audio", "file-code", "file-image", "file-json", "file-text", "file-video", "filter", "flag", "flask-conical", "folder", "frown", "gauge", "git-branch", "git-commit", "git-fork", "git-merge", "git-pull-request", "globe", "hammer", "hard-drive", "hash", "heart", "home", "hospital", "hourglass", "htop", "id-card", "keyboard-music", "landmark", "laptop", "layers", "lazygit", "leaf", "less", "lightbulb", "list", "list-ordered", "mail", "make", "map", "map-pin", "meh", "memory-stick", "message-circle", "message-square", "messages", "messages-square", "microscope", "minus", "monitor", "moon", "mountain", "nano", "navigation", "notebook", "notepad-text", "package", "package-open", "paintbrush", "palette", "panel-bottom", "panel-left", "panel-right", "panel-top", "pause", "phone", "phone-call", "pin", "pin-off", "pizza", "play", "plus", "printer", "program", "redo", "refresh", "refresh-cw", "repeat", "rg", "rotate-ccw", "rotate-cw", "route", "save", "scan", "school", "scissors", "search", "send", "server", "settings", "shell", "shield", "shield-check", "shuffle", "sidebar", "skip-back", "skip-forward", "sliders-horizontal", "smartphone", "smile", "sparkles", "speaker", "square", "square-pen", "ssh", "star", "store", "sun", "sun-dim", "tablet", "terminal", "terminal-square", "thumbs-down", "thumbs-up", "timer", "trash", "trash-2", "tree-pine", "trees", "trending-down", "trending-up", "trophy", "truck", "undo", "upload", "usb", "user", "user-check", "user-plus", "users", "volume-2", "volume-x", "wand", "warehouse", "watch", "waves", "wifi", "wifi-off", "wine", "wrench", "x", "zap"];

// Rows for the dock list from `herdr-app ls` output: one row per space, live when a terminal has an agent status.
// Bad output gives no rows (the card shows nothing instead of the raw error).
export function docksFromLs(stdout) {
  try {
    const spaces = JSON.parse(stdout).spaces ?? [];
    return spaces.map((s) => {
      const terms = s.tabs.flatMap((tab) => tab.terminals);
      return { key: s.name, live: terms.some((x) => x.status && x.status !== "idle"), registered: true, pane_id: terms[0]?.pane ?? "-" };
    });
  } catch {
    return [];
  }
}

// The installed mods from the folder listing: herdr-* folders except this mod, sorted.
export function installedMods(stdout) {
  return stdout.split(/\r?\n/).map((n) => n.trim()).filter((n) => n.startsWith("herdr-") && n !== "dock-grid").sort();
}

// The Lucide picker's rows of `perRow` icons.
export function pickerRows(names, perRow) {
  const rows = [];
  for (let i = 0; i < names.length; i += perRow) rows.push(names.slice(i, i + perRow));
  return rows;
}

// The 1-based range of icons on screen for a scroll offset (rows of `rowHeight` px, 5 icons per row, 20 visible).
export function pickerWindow(offsetY, rowHeight, total) {
  const first = Math.floor(offsetY / rowHeight) * 5;
  return { start: Math.min(first + 1, total), end: Math.min(first + 20, total) };
}

// The label under a mod's icon when none was set: the name without the herdr- prefix.
export function modLabel(name) {
  return name.replace(/^herdr-/, "");
}
