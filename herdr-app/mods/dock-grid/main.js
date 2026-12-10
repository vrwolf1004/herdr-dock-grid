// herdr-app view for herdr-dock-grid: the mod icon (minimap of the docks) and the card with installed mods.

import { View, div, image, svg } from "gpui-kit";
import { v_flex, h_flex, ScrollHandle, InputState, Input } from "gpui-base";
import { exec, theme, props, closeOverlay, openOverlay, shared, setShared, pickFiles } from "herdr";
import { SVG_ICON, LUCIDE, docksFromLs, installedMods, pickerRows, pickerWindow, modLabel } from "./core.js";

const REPO = "C:/work/app/herdr-dock-grid";
// Identifies this herdr-app run (its process start time); changes on every restart.
let session = "";

// Mods shown as a popup over the card (their mod.json overlay), not as a draggable window.
const POPUP_MODS = [];

// Opens the mod as a window, or closes it if this mod icon opened it before (the id is kept in shared state).
// herdr-talk: open the chat window directly (no talk card first). Same terminal and window as the talk mod's Open chat.
const TALK_ROOT = "C:/work/app/herdr-talk";
const TALK_SCRIPT = TALK_ROOT + "/python/src/extend/talk.py";
const TALK_PY = ["-X", "utf8", TALK_SCRIPT];
const HC = "C:/Users/user/AppData/Local/Programs/herdr-core/hc.exe";
const CHAT = "herdr-talk-chat";
// The chat window's id (from openOverlay) is kept here while the window is open. The talk-bar ✕ (dev3) should clear it.
const TALK_KEY = "mod-open:herdr-talk";
// A chat terminal is reusable only when it is live, has not exited (exit_code null), and runs this repo's talk.py now.
// Same rule as herdr-talk's mod (reusable in its main.js).
function reusable(t) {
  if (!t || t.state !== "live" || t.exit_code !== null) return false;
  return Array.isArray(t.argv) && t.argv.some((a) => String(a).replace(/\\/g, "/") === TALK_SCRIPT);
}
function openTalkChat() {
  exec(HC, ["get", CHAT, "--json"], { timeout: 15000 }).catch(() => ({ stdout: "" })).then(async (got) => {
    let id = null;
    let old = null;
    try { old = JSON.parse(got.stdout); } catch { /* no terminal with that name */ }
    if (reusable(old)) {
      id = old.address;
    } else if (old && old.address) {
      // an exited terminal, or one that runs an old talk.py path: its window would stay empty
      await exec(HC, ["kill", CHAT], { timeout: 15000 }).catch(() => null);
      await exec(HC, ["rm", CHAT], { timeout: 15000 }).catch(() => null);
    }
    if (!id) {
      const r = await exec(HC, ["run", "--bg", "--json", "--name", CHAT, "--no-parent", "--cwd", TALK_ROOT, "python", ...TALK_PY, "run"], { timeout: 30000 })
        .catch((e) => ({ code: 1, stdout: "", stderr: String(e) }));
      try { id = JSON.parse(r.stdout).address; } catch { id = null; }
      if (!id) return;
    }
    setShared(TALK_KEY, openOverlay({ kind: "window", key: "herdr-talk-chat", layout: { id: "root", type: "column", children: [
        { id: "bar", type: "block", size: { px: 26 }, window_drag: true, content: { mod: "talk-bar" } },
        { id: "chat", type: "block", content: { terminal: id } },
      ] }, width: 640, height: 420 }));
  });
}

function toggleMod(name) {
  if (name === "herdr-talk") {
    // The chat window is open (its id is in shared state): don't open another one, only ask the person to close it with ✕.
    if (shared(TALK_KEY)) return setShared("talk-notice", Date.now());
    return openTalkChat();
  }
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
      this.mods = installedMods(r.stdout);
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
    const rows = pickerRows(LUCIDE, 5);
    const { start, end } = pickerWindow(this.pickScroll.offset().y, ROW, LUCIDE.length);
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
      this.rows = docksFromLs(r.stdout);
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
      const label = shared("mod-label:" + name) ?? modLabel(name);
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
