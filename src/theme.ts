import {loadFont} from "@remotion/google-fonts/Inter";

const inter = loadFont("normal", {weights: ["700", "800", "900"], subsets: ["latin"]});

export const theme = {
  ink: "#070b12",
  ink2: "#0d1420",
  paper: "#f4f7fb",
  muted: "#8fa3bd",
  teal: "#35e0c8",
  blue: "#5aa9ff",
  amber: "#ffb347",
  crimson: "#ff5c7a",
  green: "#4ade80",
  gold: "#f5c451",
  sans: `${inter.fontFamily}, system-ui, sans-serif`,
  mono: "ui-monospace, 'JetBrains Mono', 'DejaVu Sans Mono', monospace",
  caption: {
    fontFamily: `${inter.fontFamily}, system-ui, sans-serif`,
    fontWeight: 900,
    fontSize: 54,
    color: "#ffffff",
    textAlign: "center" as const,
    textShadow: "0 6px 26px rgba(0,0,0,.8), 0 2px 4px rgba(0,0,0,.9)",
    maxWidth: "86%",
    lineHeight: 1.12,
    letterSpacing: "-0.01em",
  },
  palette: ["#070b12", "#0d1420", "#35e0c8", "#ffb347"],
};
