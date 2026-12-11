"""Dock management commands: python dock_cli.py <list|status|reconcile|reset|snapshot|policy [set <name>]>."""

import json
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))  # src/: dockgrid_core and dockgrid_extend are packages there

from dockgrid_core import dock_layout
from dockgrid_extend import herdr_api

COMMANDS = ("list", "status", "reconcile", "reset", "snapshot", "policy")


def run(command, args=()):
    if command in ("list", "status"):
        return dock_layout.list_docks()
    if command == "reconcile":
        return dock_layout.reconcile_dock_state()
    if command == "reset":
        return {"removed": dock_layout.reset_dock_state()}
    if command == "snapshot":
        return dock_layout.save_layout_snapshot()
    if args[:1] == ("set",) and len(args) == 2:
        return {"layout_policy": dock_layout.set_layout_policy(args[1])}
    if args:
        raise ValueError("usage: dock_cli.py policy [set <name>]")
    return {"layout_policy": dock_layout.get_layout_policy()}


def main(argv):
    if len(argv) < 2 or argv[1] not in COMMANDS:
        print(f"usage: dock_cli.py <{'|'.join(COMMANDS)}> [set <name>]", file=sys.stderr)
        return 2
    try:
        print(json.dumps(run(argv[1], argv[2:]), ensure_ascii=False, indent=2))
    except (herdr_api.HerdrError, ValueError) as error:
        print(f"error: {error}", file=sys.stderr)
        return 1
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv))
