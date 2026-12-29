"""Apple-inspired minimal + Windows 11 Fluent color tokens and font helpers."""

from __future__ import annotations

import customtkinter as ctk

# Color tuples are (light_mode, dark_mode) for seamless CustomTkinter theme switching
COLORS = {
    "bg_window": ("#F5F6F8", "#111317"),
    "bg_sidebar": ("#ECEEF2", "#171A20"),
    "bg_card": ("#FFFFFF", "#1D2129"),
    "bg_card_alt": ("#F8F9FB", "#232833"),
    "bg_hover": ("#E5E8EF", "#2A303D"),
    "bg_selected": ("#E3EEFF", "#1E3252"),
    "bg_input": ("#FFFFFF", "#161920"),
    "border": ("#E2E5EC", "#2C323F"),
    "border_strong": ("#CDD3DF", "#3A4252"),
    "text_primary": ("#16191F", "#F1F3F7"),
    "text_secondary": ("#5A6373", "#A0A8B8"),
    "text_muted": ("#858E9F", "#727B8C"),
    "accent": ("#0066CC", "#4C9AFF"),
    "accent_hover": ("#0052A3", "#6BADFF"),
    "accent_soft": ("#E8F1FD", "#1A2E4D"),
    "success": ("#178A50", "#3DD68C"),
    "success_soft": ("#E6F6ED", "#153226"),
    "warning": ("#B56500", "#F5A623"),
    "warning_soft": ("#FEF3E2", "#3A2B14"),
    "danger": ("#C93434", "#FF6B6B"),
    "danger_hover": ("#A82828", "#FF5252"),
    "danger_soft": ("#FDECEC", "#3A1C1F"),
    "purple": ("#6D4AFF", "#9B82FF"),
    "teal": ("#0D8A8A", "#38C6C6"),
    "progress_track": ("#E6EAF0", "#2A303C"),
    "demo_bg": ("#FFF6E5", "#332611"),
    "demo_text": ("#9A5600", "#F5B84B"),
}

CATEGORY_COLORS = {
    "Documents": ("#0066CC", "#4C9AFF"),
    "Images": ("#0D8A8A", "#38C6C6"),
    "Videos": ("#6D4AFF", "#9B82FF"),
    "Audio": ("#C2418A", "#F070B8"),
    "Archives": ("#B56500", "#F5A623"),
    "Installers": ("#C93434", "#FF6B6B"),
    "Other": ("#687385", "#9AA5B8"),
}

RADIUS_CARD = 12
RADIUS_BUTTON = 8
RADIUS_BADGE = 6

FONT_FAMILY = "Manrope"


def font(size: int = 13, weight: str = "normal") -> ctk.CTkFont:
    return ctk.CTkFont(family=FONT_FAMILY, size=size, weight=weight)
