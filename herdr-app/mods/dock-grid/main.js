// herdr-app view for herdr-dock-grid: the mod icon (minimap of the docks) and the card with installed mods.

import { View, div, image, svg } from "gpui-kit";
import { v_flex, h_flex, ScrollHandle, InputState, Input } from "gpui-base";
import { exec, theme, props, closeOverlay, openOverlay, shared, setShared, pickFiles } from "herdr";

const REPO = "C:/work/app/herdr-dock-grid";
// Identifies this herdr-app run (its process start time); changes on every restart.
let session = "";

// Mods shown as a popup over the card (their mod.json overlay), not as a draggable window.
const POPUP_MODS = [];

// Opens the mod as a window, or closes it if this mod icon opened it before (the id is kept in shared state).
// herdr-talk: open the chat window directly (no talk card first). Same terminal and window as the talk mod's Open chat.
const TALK_ROOT = "C:/work/app/herdr-talk";
const TALK_PY = ["-X", "utf8", TALK_ROOT + "/python/src/talk.py"];
const HC = "C:/Users/user/AppData/Local/Programs/herdr-core/hc.exe";
const CHAT = "herdr-talk-chat";
function openTalkChat() {
  exec(HC, ["get", CHAT, "--json"], { timeout: 15000 }).catch(() => ({ stdout: "" })).then(async (got) => {
    let id = null;
    try { const t = JSON.parse(got.stdout); if (t.state === "live") id = t.address; } catch { /* not running yet */ }
    if (!id) {
      const r = await exec(HC, ["run", "--bg", "--json", "--name", CHAT, "--no-parent", "--cwd", TALK_ROOT, "python", ...TALK_PY, "run"], { timeout: 30000 })
        .catch((e) => ({ code: 1, stdout: "", stderr: String(e) }));
      try { id = JSON.parse(r.stdout).address; } catch { id = null; }
      if (!id) return;
    }
    openOverlay({ kind: "window", key: "herdr-talk-chat", layout: { id: "root", type: "column", children: [
        { id: "bar", type: "block", size: { px: 26 }, window_drag: true, content: { mod: "talk-bar" } },
        { id: "chat", type: "block", content: { terminal: id } },
      ] }, width: 640, height: 420 });
  });
}

function toggleMod(name) {
  if (name === "herdr-talk") return openTalkChat();
  const key = "mod-open:" + name;
  const id = shared(key);
  if (id) {
    closeOverlay(id);
    setShared(key, null);
    return;
  }
  // A window (draggable) keyed by this herdr-app run: moves are remembered within the run; a new run starts centred.
  setShared(key, openOverlay({ mod: name, kind: POPUP_MODS.includes(name) ? "popup" : "window", key: `mod-win:${name}:${session}` }));
}

// Icon file per mod (mods/dock-grid/<name>.svg); mods not listed use box.svg.
const SVG_ICON = { "dock-grid": "grid", "herdr-radio": "radio", "herdr-tetris": "tetris", "herdr-stockpulse": "stockpulse", "herdr-devrun": "devrun" };
// Lucide glyphs in herdr-app's icon set (the files tagged "lucide"); the right-click picker offers only these.
const LUCIDE = ["activity", "agent", "alarm-clock", "anchor", "apple", "arrow-down", "arrow-down-left", "arrow-left", "arrow-right", "arrow-up", "arrow-up-right", "at-sign", "atom", "ban", "battery", "battery-full", "beef", "beer", "bell", "bell-off", "bluetooth", "bolt", "book", "book-open", "bookmark", "bot", "box", "box-select", "boxes", "braces", "brackets", "brain", "briefcase", "bug", "building", "building-2", "cake", "calendar", "calendar-days", "car", "carrot", "chart-bar", "chart-line", "chart-pie", "check", "check-check", "chevron-down", "chevron-left", "chevron-right", "chevron-up", "circle", "circle-alert", "circle-check", "circle-dot", "circle-x", "clipboard", "clipboard-copy", "clipboard-list", "clock", "code", "code-xml", "coffee", "command", "compass", "contact", "copy", "corner-down-right", "cpu", "download", "earth", "external-link", "factory", "file", "file-archive", "file-audio", "file-code", "file-image", "file-json", "file-text", "file-video", "filter", "flag", "flask-conical", "folder", "frown", "gauge", "git-branch", "git-commit", "git-fork", "git-merge", "git-pull-request", "globe", "hammer", "hard-drive", "hash", "heart", "home", "hospital", "hourglass", "htop", "id-card", "keyboard-music", "landmark", "laptop", "layers", "lazygit", "leaf", "less", "lightbulb", "list", "list-ordered", "mail", "make", "map", "map-pin", "meh", "memory-stick", "message-circle", "message-square", "messages", "messages-square", "microscope", "minus", "monitor", "moon", "mountain", "nano", "navigation", "notebook", "notepad-text", "package", "package-open", "paintbrush", "palette", "panel-bottom", "panel-left", "panel-right", "panel-top", "pause", "phone", "phone-call", "pin", "pin-off", "pizza", "play", "plus", "printer", "program", "redo", "refresh", "refresh-cw", "repeat", "rg", "rotate-ccw", "rotate-cw", "route", "save", "scan", "school", "scissors", "search", "send", "server", "settings", "shell", "shield", "shield-check", "shuffle", "sidebar", "skip-back", "skip-forward", "sliders-horizontal", "smartphone", "smile", "sparkles", "speaker", "square", "square-pen", "ssh", "star", "store", "sun", "sun-dim", "tablet", "terminal", "terminal-square", "thumbs-down", "thumbs-up", "timer", "trash", "trash-2", "tree-pine", "trees", "trending-down", "trending-up", "trophy", "truck", "undo", "upload", "usb", "user", "user-check", "user-plus", "users", "volume-2", "volume-x", "wand", "warehouse", "watch", "waves", "wifi", "wifi-off", "wine", "wrench", "x", "zap"];
const HERDR_APP = "C:/Users/user/AppData/Local/Programs/herdr-app/herdr-app.exe";


export default class DockGrid extends View {
  init(_props, cx) {
    this.handle = cx.focus_handle();
    this.rows = null;
    this.collapsed = true; // minimap tile until the person opens the card (the layout places it)
    this.mods = []; // installed mods (herdr-* folders)
    this.pickScroll = ScrollHandle.new(); // the Lucide picker's scroll position (created here, not during render)
    this.label = InputState.new({ placeholder: "Name" }); // the label under a mod's icon (edited in the picker)
    this.label.on("submit", (_e, cx) => this.saveLabel(cx));
    cx.spawn(async (cx) => {
      const r = await exec("powershell", ["-NoProfile", "-Command", "(Get-Process herdr-app | Select-Object -First 1).StartTime.Ticks"], { timeout: 15000 }).catch(() => ({ stdout: "" }));
      session = r.stdout.trim() || String(Date.now());
    });
    this.loadDocks(cx);
    cx.spawn(async (cx) => {
      // Mods the person added (herdr-*, not this mod); Herdr's own built-in mods are left out.
      const r = await exec("powershell", ["-NoProfile", "-Command", "(Get-ChildItem -Directory -Path (Join-Path $env:USERPROFILE '.config/herdr-app/mods')).Name"], { timeout: 15000 })
        .catch(() => ({ stdout: "" }));
      this.mods = r.stdout.split(/\r?\n/).map((n) => n.trim()).filter((n) => n.startsWith("herdr-") && n !== "dock-grid").sort();
      cx.notify();
    });
  }

  // Gear: pick a picture from this PC; it becomes the mod icon (saved as shared state).
  // Lucide icon grid for the mod in this.picking, 5 per row and 4 rows (20) visible; the rest scroll.
  // The header shows the total and the range on screen; a wheel event re-renders it with the new offset.
  // Enter in the name field saves it; an empty name goes back to the default label.
  saveLabel(cx) {
    const v = this.label.value().trim();
    setShared("mod-label:" + this.picking, v || null);
    this.picking = null;
    cx.notify();
  }

  picker(cx) {
    const ROW = 51; // 43px tile + 8px gap
    const rows = [];
    for (let i = 0; i < LUCIDE.length; i += 5) rows.push(LUCIDE.slice(i, i + 5));
    const first = Math.floor(this.pickScroll.offset().y / ROW) * 5;
    const start = Math.min(first + 1, LUCIDE.length);
    const end = Math.min(first + 20, LUCIDE.length);
    return v_flex().gap(8)
      .child(h_flex().on_mouse_down("left", (_e, cx) => cx.stop_propagation())
        .child(Input.new(this.label).h(32).flex_1().px(10).rounded(8).border_1().border_color(theme().accent).bg(theme().background).text_size(12).text_color(theme().foreground)))
      .child(h_flex().items_center().justify_between()
      .child(div().text_size(12).font_semibold().text_color("#32343b").child(this.picking + " - " + start + "-" + end + " / " + LUCIDE.length))
      .child(h_flex().gap(8).items_center()
        .child(div().id("dock-grid-pick-back").px(8).h(24).rounded(8).flex().items_center().bg("#e8e9ed").text_color("#555a64")
          .on_click((_e, cx) => { this.picking = null; cx.notify(); }).child("Close"))))
      .child(v_flex().id("dock-grid-pick-list").h(4 * ROW).gap(8).overflow_y_scroll().track_scroll(this.pickScroll)
        .on_scroll_wheel((_e, cx) => cx.notify())
        .children(rows.map((row) => h_flex().gap(8).children(row.map((n) =>
          div().id("dock-grid-pick-" + n).size(43).rounded(10).flex().items_center().justify_center()
            .bg("#f2f3f8").border(1).border_color("#e7e8ef").text_color("#32343b")
            .on_click((_e, cx) => {
              setShared("mod-icon:" + this.picking, "C:/Users/user/.config/herdr-app/icons/lucide/" + n + ".svg");
              this.picking = null;
              cx.notify();
            })
            .child(svg("icons/lucide/" + n + ".svg").size(22)))))));
  }

  async pickIcon() {
    const picked = await pickFiles({ prompt: "Choose a mod icon image", multiple: false }).catch(() => null);
    if (picked?.[0]) setShared("dock-grid-icon-file", picked[0]);
  }

  // Docks come from herdr-app itself (its spaces), so this works without the standalone herdr server.
  // A dock is live when one of its space's terminals has an agent status.
  loadDocks(cx) {
    cx.spawn(async (cx) => {
      const r = await exec(HERDR_APP, ["ls"], { timeout: 15000 }).catch((e) => ({ stdout: "", stderr: String(e) }));
      try {
        const spaces = JSON.parse(r.stdout).spaces ?? [];
        this.rows = spaces.map((s) => {
          const terms = s.tabs.flatMap((tab) => tab.terminals);
          return { key: s.name, live: terms.some((x) => x.status && x.status !== "idle"), registered: true, pane_id: terms[0]?.pane ?? "-" };
        });
      } catch {
        this.rows = []; // no list: show nothing instead of the raw error
      }
      cx.notify();
    });
  }


  render(cx) {
    const t = theme();
    const file = shared("dock-grid-icon-file"); // picture chosen with the gear, or null for the minimap
    if (this.collapsed) {
      // Mod icon: a game-style minimap, the 2x2 dock grid with one room per dock.
      // live = accent, registered = foreground, empty = muted (dim, so the empty map still reads).
      const room = (i) => {
        const d = this.rows?.[i];
        const fill = d?.live ? t.accent : t.foreground;
        return div().size(24).rounded(3).bg(fill).opacity(d?.live ? 1 : d?.registered ? 0.8 : 0.3);
      };
      // Herdr already draws the frame around a floating block, so the icon adds no box of its own.
      const body = file
        ? image(file)
        : v_flex().gap(4).children([0, 2].map((r) => h_flex().gap(4).children([room(r), room(r + 1)])));
      return div().id("dock-grid-icon").w(64).h(64).p(8).bg(t.popover)
        .on_mouse_down("left", (_e, cx) => cx.stop_propagation()) // stops the window from being dragged
        .on_click((_e, cx) => { this.collapsed = false; cx.notify(); })
        .child(body);
    }
    // Installed mods as a row of icons (first letter of the name), then a gear that picks this icon's picture.
    // toolbar_ui.html look: white panel, pale rounded tiles with a muted label, the current mod pressed (blue),
    // a chevron that turns when collapsed, and a grid of six per row.
    const TILE = "#f2f3f8", EDGE = "#e7e8ef", INK = "#32343b", MUTED = "#727681", PRESSED = "#e6ebff", PRESSED_EDGE = "#c7d2ff";
    const tile = (id, face, label, pressed) => v_flex().id(id).w(48).items_center().gap(7).child(
      div().size(43).rounded(10).flex().items_center().justify_center()
        .bg(pressed ? PRESSED : TILE).border(1).border_color(pressed ? PRESSED_EDGE : EDGE).text_color(INK).text_size(22)
        .shadow_md().child(face)
    ).child(div().w_full().text_size(11).text_color(MUTED).truncate().text_center().child(label));
    // Each installed mod: its picture if one was set, else the default icon (▣). This mod is shown pressed.
    const modIcons = this.mods.map((name) => {
      const pic = shared("mod-icon:" + name);
      // A Lucide pick is a stroke icon (currentColor): draw it as svg so it takes the tile colour; other pictures stay images.
      const face = pic?.includes("/icons/") ? svg(pic.slice(pic.indexOf("icons/"))).size(22)
        : pic ? image(pic) : svg(`mods/dock-grid/${SVG_ICON[name] ?? "box"}.svg`).size(18);
      // Clicking a mod icon opens that mod as its own modal; clicking it again closes it.
      const label = shared("mod-label:" + name) ?? name.replace(/^herdr-/, "");
      return tile("dock-grid-mod-" + name, face, label, name === "dock-grid").on_click(() => toggleMod(name))
        // Right-click: pick this mod's icon from the Lucide list and edit its name.
        .on_mouse_down("right", (_e, cx) => {
          this.picking = name;
          this.label.set_value(label);
          this.label.focus();
          cx.notify();
        });
    });
    const gear = tile("dock-grid-gear", svg("mods/dock-grid/gear.svg").size(18), "Settings", false).on_click(() => this.pickIcon());
    const header = h_flex().items_center().justify_between()
        .child(div().font_bold().text_size(13).text_color(INK).child("herdr-dock"))
        .child(div().id("dock-grid-collapse").size(30).rounded(9).flex().items_center().justify_center()
          .bg("#e8e9ed").text_color("#555a64").text_size(16)
          .on_click((_e, cx) => { this.collapsed = true; cx.notify(); }).child(svg("mods/dock-grid/chevron.svg").size(16)));
    return v_flex()
      .id("dock-grid")
      .track_focus(this.handle)
      .on_key_down((e) => { if (e.key === "escape") return closeOverlay(props().overlay); })
      .w_full()
      .p(10)
      .gap(8)
      .text_size(12)
      .child(this.picking ? div().h(0) : header)
      // Settings (gear) tile hidden; pickIcon() stays for when it comes back.
      .child(this.picking ? this.picker(cx) : h_flex().gap(12).items_start().children(modIcons));
  }
}
