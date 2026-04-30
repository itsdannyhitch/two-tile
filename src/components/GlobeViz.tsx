"use client";
// The actual three/globe.gl dependency lives only in this file. Other
// components import it via next/dynamic so the heavy 3D bundle never lands
// on the critical path.
import { useEffect, useMemo, useRef, useState } from "react";
import type { GlobeStats } from "@/lib/types";
import { COUNTRY_LATLNG } from "@/lib/country-coords";
import { countryName } from "@/lib/countries";

type GlobeInstance = InstanceType<typeof import("globe.gl").default>;

type Props = {
  stats: GlobeStats;
  myAnswer: boolean | null;
  myCountry: string | null;
};

export default function GlobeViz({ stats, myAnswer, myCountry }: Props) {
  const containerRef = useRef<HTMLDivElement>(null);
  const globeRef = useRef<GlobeInstance | null>(null);
  const [size, setSize] = useState({ w: 0, h: 0 });

  // Convert country aggregates → point markers placed at country centroids.
  const points = useMemo(() => {
    return stats.countries
      .map((c) => {
        const ll = COUNTRY_LATLNG[c.country_code];
        if (!ll) return null;
        const total = c.yes_count + c.no_count;
        const yesShare = total === 0 ? 0 : c.yes_count / total;
        return {
          code: c.country_code,
          lat: ll[0],
          lng: ll[1],
          yes: c.yes_count,
          no: c.no_count,
          total,
          yesShare,
        };
      })
      .filter(Boolean) as Array<{
        code: string;
        lat: number;
        lng: number;
        yes: number;
        no: number;
        total: number;
        yesShare: number;
      }>;
  }, [stats.countries]);

  // Keep the canvas sized to its container.
  useEffect(() => {
    if (!containerRef.current) return;
    const ro = new ResizeObserver((entries) => {
      for (const e of entries) {
        const { width, height } = e.contentRect;
        setSize({ w: Math.floor(width), h: Math.floor(height) });
      }
    });
    ro.observe(containerRef.current);
    return () => ro.disconnect();
  }, []);

  // Lazy-import globe.gl on the client only.
  useEffect(() => {
    let disposed = false;
    if (!containerRef.current || size.w === 0 || size.h === 0) return;

    (async () => {
      const Globe = (await import("globe.gl")).default;
      if (disposed || !containerRef.current) return;
      if (!globeRef.current) {
        globeRef.current = new Globe(containerRef.current)
          .backgroundColor("rgba(0,0,0,0)")
          .showAtmosphere(true)
          .atmosphereColor("#5b8cff")
          .atmosphereAltitude(0.18)
          .globeImageUrl(
            "https://unpkg.com/three-globe/example/img/earth-night.jpg",
          )
          .pointAltitude((d: object) =>
            Math.min(0.55, 0.04 + Math.log10(((d as { total: number }).total) + 1) * 0.18),
          )
          .pointColor((d: object) => {
            const yesShare = (d as { yesShare: number }).yesShare;
            // green = mostly yes, red = mostly no, mixed = amber
            const r = Math.round(255 * (1 - yesShare));
            const g = Math.round(220 * yesShare);
            return `rgb(${r}, ${g}, 120)`;
          })
          .pointRadius(0.5)
          .pointLabel((d: object) => {
            const p = d as {
              code: string;
              yes: number;
              no: number;
              total: number;
              yesShare: number;
            };
            return `<div style="
              padding: 6px 10px; border-radius: 8px;
              background: rgba(0,0,0,.85); color: #fff;
              font-family: ui-sans-serif, system-ui;
              font-size: 12px; line-height: 1.4;
              border: 1px solid rgba(255,255,255,.15);
            ">
              <div style="font-weight:600">${countryName(p.code)}</div>
              <div>${Math.round(p.yesShare * 100)}% Yes · ${p.total} answers</div>
            </div>`;
          })
          .pointsTransitionDuration(900);
      }
      const g = globeRef.current!;
      g.width(size.w).height(size.h);
      g.pointsData(points);

      // Auto-rotate slowly. Pause if user has interacted.
      type Controls = {
        autoRotate?: boolean;
        autoRotateSpeed?: number;
        enableZoom?: boolean;
      };
      const controls = (g as unknown as { controls(): Controls }).controls();
      if (controls) {
        controls.autoRotate = true;
        controls.autoRotateSpeed = 0.3;
        controls.enableZoom = true;
      }

      // Focus the user's country if known.
      if (myCountry && COUNTRY_LATLNG[myCountry]) {
        const [lat, lng] = COUNTRY_LATLNG[myCountry];
        g.pointOfView({ lat, lng, altitude: 2.2 }, 1500);
      }
    })();

    return () => {
      disposed = true;
    };
  }, [points, size.w, size.h, myCountry]);

  return (
    <div
      ref={containerRef}
      role="img"
      aria-label={`Globe showing ${stats.total_yes} Yes and ${stats.total_no} No answers worldwide`}
      className="relative h-[420px] w-full overflow-hidden rounded-3xl border border-white/[0.06] bg-gradient-to-b from-[#0a0a0c] via-[#070708] to-[#040405] shadow-[0_30px_80px_-20px_rgba(0,0,0,0.7)] sm:h-[560px]"
    >
      {/* Top-left score readout */}
      <div className="pointer-events-none absolute left-4 top-4 flex flex-col gap-1.5">
        <div className="flex items-center gap-3 rounded-xl border border-white/[0.08] bg-black/45 px-3.5 py-2 text-[13px] text-zinc-100 backdrop-blur-md">
          <span className="inline-flex items-center gap-1.5">
            <span aria-hidden className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
            <span className="text-zinc-400">Yes</span>
            <span className="tabular font-medium text-zinc-50">
              {stats.total_yes.toLocaleString()}
            </span>
          </span>
          <span aria-hidden className="h-3 w-px bg-white/10" />
          <span className="inline-flex items-center gap-1.5">
            <span aria-hidden className="h-1.5 w-1.5 rounded-full bg-rose-400" />
            <span className="text-zinc-400">No</span>
            <span className="tabular font-medium text-zinc-50">
              {stats.total_no.toLocaleString()}
            </span>
          </span>
        </div>
        {myAnswer != null && (
          <div className="rounded-xl border border-white/[0.08] bg-black/45 px-3 py-1.5 text-[11px] tracking-wide text-zinc-400 backdrop-blur-md">
            you answered{" "}
            <span
              className={
                myAnswer
                  ? "font-medium text-emerald-300"
                  : "font-medium text-rose-300"
              }
            >
              {myAnswer ? "Yes" : "No"}
            </span>
          </div>
        )}
      </div>
    </div>
  );
}
