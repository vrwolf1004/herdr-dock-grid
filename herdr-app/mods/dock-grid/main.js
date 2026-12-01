// herdr-app view for herdr-dock-grid: runs src/dock_cli.py and shows its output.
// Set DOCK_CLI to this repo's src/dock_cli.py (absolute path).
// shortcut: the herdr CLI behind it is the standalone herdr server, not herdr-core, so herdr-app-only layouts are not reflected.

import { View, div } from "gpui-kit";
import { v_flex, h_flex } from "gpui-base";
import { exec, run, theme, props, closeOverlay } from "herdr";

const REPO = "C:/work/app/herdr-dock-grid";
const DOCK_CLI = REPO + "/src/dock_cli.py";
// Pane command for the herdr-dock space: a shell in the repo that prints the dock list first.
const PANE_ARGV = ["powershell", "-NoExit", "-Command", "python -X utf8 src/dock_cli.py list"];
const COMMANDS = ["list", "reset", "snapshot"];

// Creates the herdr-dock space: four panes (2x2), like the standalone herdr dock.
async function makeDockSpace() {
  await run("space.new", { name: "herdr-dock", folder: REPO, argv: PANE_ARGV });
  await run("pane.split", { direction: "right", argv: ["powershell", "-NoExit"] });
  await run("pane.split", { direction: "down", argv: ["powershell", "-NoExit"] });
  await run("pane.go", { direction: "left" });
  await run("pane.split", { direction: "down", argv: ["powershell", "-NoExit"] });
}

export default class DockGrid extends View {
  init(_props, cx) {
    this.handle = cx.focus_handle();
    this.out = "";
    this.rows = null;
    this.run("list", cx);
  }

  run(command, cx) {
    this.out = "running…";
    this.rows = null;
    cx.notify();
    cx.spawn(async (cx) => {
      const r = await exec("python", ["-X", "utf8", DOCK_CLI, command], { timeout: 30000 })
        .catch((e) => ({ stdout: "", stderr: String(e) }));
      this.out = (r.stdout + r.stderr).trim() || "(no output)";
      // list prints JSON; show it as rows, anything else as plain text
      try { const parsed = JSON.parse(r.stdout); if (Array.isArray(parsed)) this.rows = parsed; } catch {}
      cx.notify();
    });
  }

  body(t) {
    if (!this.rows) {
      return div().flex_1().min_h(0).overflow_y_scroll().font_family("JetBrains Mono")
        .text_color(t.foreground).child(this.out);
    }
    if (this.rows.length === 0) return div().text_color(t.muted).child("no docks");
    return v_flex().gap(6).children(this.rows.map((d) =>
      h_flex().gap(12).items_center()
        .child(div().w(170).font_semibold().text_color(t.foreground).child(d.key))
        .child(div().w(70).text_color(d.live ? t.accent : t.muted).child(d.live ? "live" : "stopped"))
        .child(div().w(90).text_color(t.muted).child(d.registered ? "registered" : "-"))
        .child(div().text_color(t.muted).child(d.pane_id || "-"))
    ));
  }

  render(cx) {
    const t = theme();
    return v_flex()
      .id("dock-grid")
      .track_focus(this.handle)
      .on_key_down((e) => { if (e.key === "escape") return closeOverlay(props().overlay); })
      .size_full()
      .min_h(0)
      .p(16)
      .gap(10)
      .bg(t.popover)
      .text_size(12)
      .child(
        h_flex().gap(8).children([...COMMANDS, "space"].map((c) =>
          div().px(10).py(4).rounded(6).bg(t.muted).text_color(t.foreground)
            .id(`dock-${c}`).on_click((_e, cx) => c === "space" ? makeDockSpace() : this.run(c, cx)).child(c === "space" ? "herdr-dock space" : c)
        ))
      )
      .child(div().flex_1().min_h(0).overflow_y_scroll().child(this.body(t)));
  }
}
