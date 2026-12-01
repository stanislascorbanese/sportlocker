import type { Config } from 'tailwindcss'
import preset from '@sportlocker/config/tailwind/preset'

const config: Config = {
  presets: [preset as Config],
  content: ['./src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      // Même police de titres que le site (sportlocker.fr) depuis décembre 2026.
      fontFamily: {
        display: ['"Bricolage Grotesque"', '"DM Sans"', 'system-ui', 'sans-serif'],
      },
    },
  },
}
export default config
