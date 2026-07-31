"use client";

import Link from "next/link";
import { useState } from "react";
import type { RenderModel } from "@/lib/renderer/RenderModel";
import { SvgRenderer } from "@/lib/renderer/SvgRenderer";
import {
  DEFAULT_THEME_ID,
  getTheme,
  themeList,
} from "@/lib/renderer/themes";

interface Props {
  model: RenderModel;
}

const miniPreviewStyles = `
  .landing-preview-theme-row {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 0.75rem;
    border-bottom: 1px solid #e7e7e3;
    padding: 0.55rem 0.78rem;
  }

  .landing-preview-theme-label {
    flex: 0 0 auto;
    color: #77777a;
    font-size: 0.68rem;
    font-weight: 700;
    letter-spacing: 0.045em;
    text-transform: uppercase;
  }

  .landing-preview-theme-buttons,
  .landing-preview-hole-buttons {
    display: flex;
    flex-wrap: wrap;
    gap: 0.3rem;
  }

  .landing-preview-theme-buttons {
    justify-content: flex-end;
  }

  .landing-preview-theme-button,
  .landing-preview-hole-button {
    cursor: pointer;
    border: 1px solid #d8d8d4;
    border-radius: 5px;
    background: #fff;
    color: #5e5e62;
    font: inherit;
    font-weight: 650;
    transition: border-color 150ms ease, background 150ms ease, color 150ms ease;
  }

  .landing-preview-theme-button {
    padding: 0.31rem 0.47rem;
    font-size: 0.69rem;
  }

  .landing-preview-hole-button {
    min-width: 1.78rem;
    padding: 0.31rem 0.38rem;
    font-size: 0.7rem;
  }

  .landing-preview-theme-button:hover,
  .landing-preview-hole-button:hover {
    border-color: #7ec488;
    background: #f2faf3;
    color: #246e32;
  }

  .landing-preview-theme-button[aria-pressed="true"],
  .landing-preview-hole-button[aria-pressed="true"] {
    border-color: #358940;
    background: #358940;
    color: #fff;
  }

  .landing-preview-canvas {
    height: clamp(390px, 42vw, 540px);
    min-height: 0;
    padding: 0.6rem;
  }

  .landing-mini-map {
    display: block;
    width: 100%;
    height: 100%;
    min-height: 0;
  }

  .landing-preview-meta {
    border-top: 0;
  }

  .landing-preview-meta div {
    min-width: 0;
  }

  .landing-preview-meta span {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .landing-preview-holes {
    display: flex;
    align-items: center;
    gap: 0.75rem;
    border-top: 1px solid #e7e7e3;
    padding: 0.62rem 0.78rem;
  }

  .landing-preview-holes > span {
    flex: 0 0 auto;
    color: #77777a;
    font-size: 0.68rem;
    font-weight: 700;
    letter-spacing: 0.045em;
    text-transform: uppercase;
  }

  .landing-preview-hole-buttons {
    justify-content: flex-end;
  }

  @media (max-width: 600px) {
    .landing-preview-theme-row,
    .landing-preview-holes {
      align-items: flex-start;
      flex-direction: column;
      gap: 0.5rem;
      padding-inline: 0.65rem;
    }

    .landing-preview-theme-buttons,
    .landing-preview-hole-buttons {
      justify-content: flex-start;
    }

    .landing-preview-canvas {
      height: 352px;
    }

    .landing-mini-map {
      height: 340px;
      min-height: 340px;
    }
  }
`;

export function HomePreview({ model }: Props) {
  const [themeId, setThemeId] = useState(DEFAULT_THEME_ID);
  const [holeIndex, setHoleIndex] = useState(0);
  const hole = model.holes[holeIndex];
  const theme = getTheme(themeId);

  if (!hole) return null;

  return (
    <section className="landing-preview" aria-label="Oslo Golfklubb mini demo">
      <style>{miniPreviewStyles}</style>
      <div className="landing-preview-toolbar">
        <span>Oslo Golfklubb · Hole {hole.number}</span>
        <Link href={`/course/${model.course.slug}`}>
          Open full course <span aria-hidden="true">→</span>
        </Link>
      </div>

      <div className="landing-preview-theme-row">
        <span className="landing-preview-theme-label">Color theme</span>
        <div className="landing-preview-theme-buttons" role="group" aria-label="Color theme">
          {themeList.map((item) => (
            <button
              key={item.id}
              type="button"
              className="landing-preview-theme-button"
              aria-pressed={item.id === themeId}
              onClick={() => setThemeId(item.id)}
            >
              {item.name}
            </button>
          ))}
        </div>
      </div>

      <div className="landing-preview-canvas" style={{ background: theme.background }}>
        <SvgRenderer
          hole={hole}
          theme={theme}
          distanceUnit="yards"
          className="landing-mini-map"
        />
      </div>

      <div className="landing-preview-meta">
        <div>
          <strong>Hole {hole.number} · Par {hole.par ?? "—"}</strong>
          <span>{model.course.name}</span>
        </div>
        <span>Interactive course preview</span>
      </div>

      <div className="landing-preview-holes">
        <span>Holes</span>
        <div className="landing-preview-hole-buttons" role="group" aria-label="Choose a hole">
          {model.holes.map((item, index) => (
            <button
              key={item.number}
              type="button"
              className="landing-preview-hole-button"
              aria-label={`Hole ${item.number}`}
              aria-pressed={index === holeIndex}
              onClick={() => setHoleIndex(index)}
            >
              {item.number}
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}
