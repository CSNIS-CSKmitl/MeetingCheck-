import type { Config } from "tailwindcss";

export default {
  content: ["./src/**/*.{html,js,svelte,ts}"],
  theme: {
    extend: {
      fontFamily: {
        sans: ["Prompt", "Segoe UI", "Tahoma", "system-ui", "sans-serif"],
      },
    },
  },
  plugins: [],
} satisfies Config;
