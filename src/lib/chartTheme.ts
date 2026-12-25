"use client";

import { useEffect, useState } from "react";

export type ChartTheme = {
  colors: string[];
  bar: string;
  barAlt: string;
  gold: string;
  grid: string;
  tick: string;
  tooltipBg: string;
  tooltipInk: string;
};

const LIGHT: ChartTheme = {
  colors: ["#4f46e5", "#7c3aed", "#059669", "#0ea5e9", "#d97706", "#e11d48", "#64748b"],
  bar: "#4f46e5",
  barAlt: "#4338ca",
  gold: "#7c3aed",
  grid: "#e2e8f0",
  tick: "#64748b",
  tooltipBg: "#ffffff",
  tooltipInk: "#1e293b",
};

const DARK: ChartTheme = {
  colors: ["#818cf8", "#a78bfa", "#34d399", "#38bdf8", "#fbbf24", "#fb7185", "#94a3b8"],
  bar: "#818cf8",
  barAlt: "#a5b4fc",
  gold: "#a78bfa",
  grid: "#1e293b",
  tick: "#94a3b8",
  tooltipBg: "#0f172a",
  tooltipInk: "#f1f5f9",
};

export function useChartTheme() {
  const [dark, setDark] = useState(false);
  useEffect(() => {
    const sync = () => setDark(document.documentElement.classList.contains("dark"));
    sync();
    const observer = new MutationObserver(sync);
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
    return () => observer.disconnect();
  }, []);
  return dark ? DARK : LIGHT;
}
