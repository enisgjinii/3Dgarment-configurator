# Advanced Theming

This document explains how dark/light theming works in the project and how to extend it.

- Theme provider: The app uses `next-themes` via the wrapper `components/theme-provider.tsx`.
- Root wiring: `app/layout.tsx` wraps the app with `<ThemeProvider attribute="class" defaultTheme="system" />`.
- Toggle: `components/theme-toggle.tsx` toggles the theme using `useTheme()` from `next-themes`.

Extending the theme:

- CSS variables: The global stylesheet (`styles/globals.css` / `app/globals.css`) defines CSS variables for colors (`--background`, `--foreground`, `--card`, `--muted`, etc.). Add more variables for brand colors and reference them in components.
- Component behavior: Use the `dark:` Tailwind classes to apply alternate styles. For programmatic behavior, use `useTheme()`.

Tips:

- To force a theme for a specific part of the app, wrap that subtree with its own `ThemeProvider` and a different `defaultTheme`.
- When rendering to canvas (Babylon/Three), ensure you toggle scene/lighting parameters based on theme for consistent visuals (e.g., lighter `scene.clearColor` for light theme, darker for dark theme).

Example: set scene clear color based on theme

```tsx
import { useTheme } from 'next-themes';

const { theme } = useTheme();
scene.clearColor =
  theme === 'dark' ? new Color4(0.06, 0.06, 0.06, 1) : new Color4(0.95, 0.95, 0.95, 1);
```

---
