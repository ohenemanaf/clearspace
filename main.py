"""Entry point for ClearSpace — Windows Storage & File Organization Assistant."""

from __future__ import annotations

import argparse
import sys


def main() -> None:
    parser = argparse.ArgumentParser(description="ClearSpace — Windows Storage & File Organization Assistant")
    parser.add_argument(
        "--demo",
        action="store_true",
        help="Start ClearSpace in the isolated Demo Sandbox mode.",
    )
    parser.add_argument(
        "--classic",
        action="store_true",
        help="Launch the classic CustomTkinter interface instead of the modern WebView2 UI.",
    )
    parser.add_argument(
        "--debug",
        action="store_true",
        help="Enable WebView2 developer tools for debugging.",
    )
    args = parser.parse_args()

    if args.classic:
        from clearspace.ui.app import ClearSpaceApp

        app = ClearSpaceApp(start_in_demo=args.demo)
        app.mainloop()
        return

    from clearspace.webui.server import launch_webui

    launch_webui(start_in_demo=args.demo, debug=args.debug)


if __name__ == "__main__":
    sys.exit(main())
