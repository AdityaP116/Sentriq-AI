import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    screens: {
      sm: "360px",
      md: "600px",
      lg: "1024px",
    },
    extend: {
      fontFamily: {
        sans: ["var(--font-inter)", "var(--font-devanagari)", "system-ui", "sans-serif"],
      },
      colors: {
        primary: "var(--color-primary)",
        secondary: "var(--color-secondary)",
        bg: "var(--color-bg)",
        surface: "var(--color-surface)",
        "surface-muted": "var(--color-surface-muted)",
        border: "var(--color-border)",
        fg: "var(--color-fg)",
        "fg-muted": "var(--color-fg-muted)",
        accent: "var(--color-accent)",
        "accent-fg": "var(--color-accent-fg)",
        safe: "var(--color-safe)",
        "safe-bg": "var(--color-safe-bg)",
        warn: "var(--color-warn)",
        "warn-bg": "var(--color-warn-bg)",
        danger: "var(--color-danger)",
        "danger-bg": "var(--color-danger-bg)",
        neutral: "var(--color-neutral)",
        "neutral-bg": "var(--color-neutral-bg)",
      },
    },
  },
  plugins: [],
};

export default config;
