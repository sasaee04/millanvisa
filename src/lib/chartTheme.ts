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
  colors: ["#1b365d", "#b0893e", "#0f7a4a", "#2c3f78", "#9a5b12", "#1d4f91", "#6b4c7a"],
  bar: "#1b365d",
  barAlt: "#27497a",
  gold: "#b0893e",
  grid: "#d7dee8",
  tick: "#4d5b70",
  tooltipBg: "#ffffff",
  tooltipInk: "#102033",
};

const DARK: ChartTheme = {
  colors: ["#d4b36a", "#8eb6ea", "#7dcea0", "#b7c4ea", "#e0b15a", "#9eb6d8", "#c4a0d4"],
  bar: "#d4b36a",
  barAlt: "#8eb6ea",
  gold: "#e8cf96",
  grid: "#2a3850",
  tick: "#a8b4c7",
  tooltipBg: "#121b2c",
  tooltipInk: "#eef3fb",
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
