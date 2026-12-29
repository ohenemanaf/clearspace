"""Native Windows Edge WebView2 window launcher for ClearSpace."""

from __future__ import annotations

from pathlib import Path
import sys

from clearspace.config import APP_NAME, IS_WINDOWS
from clearspace.db import ClearSpaceDB
from clearspace.webui.api import ClearSpaceAPI

if getattr(sys, "frozen", False) and hasattr(sys, "_MEIPASS"):
    ASSETS_DIR = Path(sys._MEIPASS) / "clearspace" / "webui" / "assets"
else:
    ASSETS_DIR = Path(__file__).resolve().parent / "assets"


def create_window(
    start_in_demo: bool = False,
    db: ClearSpaceDB | None = None,
    quarantine_dir: Path | None = None,
    demo_dir: Path | None = None,
):
    import webview

    api = ClearSpaceAPI(
        db=db,
        quarantine_dir=quarantine_dir,
        demo_dir=demo_dir,
        start_in_demo=start_in_demo,
    )
    theme = api.get_theme()
    bg_color = "#0D0F14" if theme == "Dark" else "#F6F7FB"

    index_path = ASSETS_DIR / "index.html"
    window = webview.create_window(
        title=f"{APP_NAME} — Storage & File Organization",
        url=str(index_path),
        js_api=api,
        width=1320,
        height=840,
        min_size=(1060, 680),
        background_color=bg_color,
        text_select=True,
    )

    def _on_shown() -> None:
        api.attach_window(window)

    def _on_closed() -> None:
        api.close()

    window.events.shown += _on_shown
    window.events.closed += _on_closed
    return window, api


def launch_webui(
    start_in_demo: bool = False,
    db: ClearSpaceDB | None = None,
    quarantine_dir: Path | None = None,
    demo_dir: Path | None = None,
    debug: bool = False,
) -> None:
    import webview

    create_window(
        start_in_demo=start_in_demo,
        db=db,
        quarantine_dir=quarantine_dir,
        demo_dir=demo_dir,
    )
    if IS_WINDOWS:
        webview.start(
            gui="edgechromium",
            http_server=True,
            debug=debug,
        )
    else:
        webview.start(
            http_server=True,
            debug=debug,
        )
