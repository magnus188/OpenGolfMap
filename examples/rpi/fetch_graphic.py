#!/usr/bin/env python3
"""Fetch an OpenGolfMap asset using only the Python standard library."""

from __future__ import annotations

import argparse
import json
import os
import re
import tempfile
from pathlib import Path
from urllib.error import HTTPError, URLError
from urllib.request import Request, urlopen


def arguments() -> argparse.Namespace:
    parser = argparse.ArgumentParser(
        description="Build and download a golf graphic from OpenGolfMap"
    )
    parser.add_argument("--course", required=True, help="Course name or stored slug")
    parser.add_argument(
        "--api",
        default=os.environ.get("OPENGOLFMAP_URL", "http://localhost:3000"),
        help="OpenGolfMap base URL (or set OPENGOLFMAP_URL)",
    )
    parser.add_argument("--style", default="garmin")
    parser.add_argument(
        "--distance-unit",
        choices=("yards", "meters"),
        default="yards",
    )
    parser.add_argument(
        "--color",
        action="append",
        default=[],
        metavar="KEY=#RRGGBB",
        help="Semantic colour override; may be repeated",
    )
    parser.add_argument(
        "--file-type",
        choices=("svg", "png", "json", "zip"),
        default="png",
    )
    parser.add_argument(
        "--asset-format",
        choices=("svg", "png"),
        default="svg",
        help="Encoding inside a ZIP",
    )
    parser.add_argument(
        "--scope",
        choices=("hole", "course", "bundle"),
        default="hole",
    )
    parser.add_argument("--hole", type=int, default=1)
    parser.add_argument("--width", type=int, default=480)
    parser.add_argument("--transparent", action="store_true")
    parser.add_argument("--output", type=Path)
    return parser.parse_args()


def response_filename(content_disposition: str, fallback: str) -> str:
    match = re.search(r'filename="([^"]+)"', content_disposition)
    return match.group(1) if match else fallback


def color_overrides(items: list[str]) -> dict[str, str]:
    colors: dict[str, str] = {}
    for item in items:
        key, separator, value = item.partition("=")
        if not separator or not key or not value:
            raise SystemExit(f"Invalid --color {item!r}; expected KEY=#RRGGBB")
        colors[key] = value
    return colors


def main() -> int:
    args = arguments()
    payload = {
        "course": args.course,
        "style": args.style,
        "distanceUnit": args.distance_unit,
        "colors": color_overrides(args.color),
        "fileType": args.file_type,
        "assetFormat": args.asset_format,
        "scope": args.scope,
        "hole": args.hole,
        "width": args.width,
        "transparent": args.transparent,
    }
    request = Request(
        f"{args.api.rstrip('/')}/api/v1/graphics",
        data=json.dumps(payload).encode("utf-8"),
        headers={"Content-Type": "application/json"},
        method="POST",
    )

    try:
        with urlopen(request, timeout=120) as response:
            content = response.read()
            fallback = f"golf-graphic.{args.file_type}"
            filename = response_filename(
                response.headers.get("Content-Disposition", ""),
                fallback,
            )
    except HTTPError as error:
        detail = error.read().decode("utf-8", errors="replace")
        raise SystemExit(f"OpenGolfMap returned HTTP {error.code}: {detail}") from error
    except URLError as error:
        raise SystemExit(f"Could not reach OpenGolfMap: {error.reason}") from error

    destination = (args.output or Path(filename)).expanduser().resolve()
    destination.parent.mkdir(parents=True, exist_ok=True)
    with tempfile.NamedTemporaryFile(
        dir=destination.parent,
        prefix=f".{destination.name}.",
        delete=False,
    ) as temporary:
        temporary.write(content)
        temporary_path = Path(temporary.name)
    os.replace(temporary_path, destination)
    print(destination)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
