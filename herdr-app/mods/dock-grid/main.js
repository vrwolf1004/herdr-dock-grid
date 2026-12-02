// herdr-app view for herdr-dock-grid: the mod icon (minimap of the docks) and the card with installed mods.

import { View, div, image, svg } from "gpui-kit";
import { v_flex, h_flex } from "gpui-base";
import { exec, theme, props, closeOverlay, openOverlay, shared, setShared, pickFiles } from "herdr";

const REPO = "C:/work/app/herdr-dock-grid";
// Identifies this herdr-app run (its process start time); changes on every restart.
let session = "";

// Opens the mod as a window, or closes it if this mod icon opened it before (the id is kept in shared state).
function toggleMod(name) {
  const key = "mod-open:" + name;
  const id = shared(key);
  if (id) {
    closeOverlay(id);
    setShared(key, null);
    return;
  }
  // A window (draggable) keyed by this herdr-app run: moves are remembered within the run; a new run starts centred.
  setShared(key, openOverlay({ mod: name, kind: "window", key: `mod-win:${name}:${session}` }));
}

// Icon file per mod (mods/dock-grid/<name>.svg); mods not listed use box.svg.
const SVG_ICON = { "dock-grid": "grid", "herdr-radio": "radio", "herdr-tetris": "tetris" };
const HERDR_APP = "C:/Users/user/AppData/Local/Programs/herdr-app/herdr-app.exe";


export default class DockGrid extends View {
  init(_props, cx) {
    this.handle = cx.focus_handle();
    this.rows = null;
    this.collapsed = true; // minimap tile until the person opens the card (the layout places it)
    this.mods = []; // installed mods (herdr-* folders)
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
  async pickIcon() {
    const picked = await pickFiles({ prompt: "mod 아이콘 이미지 선택", multiple: false }).catch(() => null);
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
        // Live rooms glow in the accent colour; empty ones are a faint outline so the layout still reads.
        return d?.live
          ? div().size(23).rounded(5).bg(t.accent).shadow_md()
          : div().size(23).rounded(5).bg(t.foreground).opacity(d?.registered ? 0.55 : 0.12);
      };
      // Herdr already draws the frame around a floating block, so the icon adds no box of its own.
      const body = file
        ? image(file).rounded(12)
        : v_flex().gap(2).children([0, 2].map((r) => h_flex().gap(2).children([room(r), room(r + 1)])));
      return div().id("dock-grid-icon").w(64).h(64).p(8).rounded(14).bg(t.popover).border(1).border_color(t.border)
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
      const face = pic ? image(pic) : svg(`mods/dock-grid/${SVG_ICON[name] ?? "box"}.svg`).size(18);
      // Clicking a mod icon opens that mod as its own modal; clicking it again closes it.
      return tile("dock-grid-mod-" + name, face, name, name === "dock-grid").on_click(() => toggleMod(name));
    });
    const gear = tile("dock-grid-gear", svg("mods/dock-grid/gear.svg").size(18), "설정", false).on_click(() => this.pickIcon());
    return v_flex()
      .id("dock-grid")
      .track_focus(this.handle)
      .on_key_down((e) => { if (e.key === "escape") return closeOverlay(props().overlay); })
      .w_full()
      .p(10)
      .gap(8)
      .text_size(12)
      .child(h_flex().items_center().justify_between()
        .child(div().font_bold().text_size(13).text_color(INK).child("herdr-dock"))
        .child(div().id("dock-grid-collapse").size(30).rounded(9).flex().items_center().justify_center()
          .bg("#e8e9ed").text_color("#555a64").text_size(16)
          .on_click((_e, cx) => { this.collapsed = true; cx.notify(); }).child(svg("mods/dock-grid/chevron.svg").size(16))))
      // Settings (gear) tile hidden; pickIcon() stays for when it comes back.
      .child(h_flex().gap(12).items_start().children(modIcons));
  }
}
