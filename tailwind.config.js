import forms from '@tailwindcss/forms';
import typography from '@tailwindcss/typography';

/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  
  darkMode: "class", // Enables dark mode manually (via toggling 'class')

  theme: {
    extend: {
      fontFamily: {
        sans: ['"IBM Plex Sans"', 'system-ui', '-apple-system', 'sans-serif'],
        mono: ['"IBM Plex Mono"', 'ui-monospace', 'SFMono-Regular', 'monospace'],
      },
      colors: {
        primary: {
          DEFAULT: "#059669", // apothecary emerald-600
          dark: "#047857",    // emerald-700
        },
        accent: {
          DEFAULT: "#10B981", // emerald-500
          dark: "#059669",
        },
        surface: {
          light: "#FAFAFA",
          card: "#FFFFFF",
          raised: "#F4F4F5",
          dark: "#141415",
          darkCard: "#19191B",
          darkRaised: "#232325",
        },
      },
      transitionTimingFunction: {
        unslop: "cubic-bezier(0.22, 1, 0.36, 1)",
      },
    },
  },

  plugins: [
    forms,
    typography,
  ],
};
