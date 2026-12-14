import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type CSSProperties,
  type ReactNode,
} from 'react';
import {
  accentBackground,
  DEFAULT_THEME_COLOR,
  interactionPalette,
  normalizeThemeColor,
  THEME_STORAGE_KEY,
} from './theme';

const ThemeContext = createContext<{
  color: string;
  setColor: (color: string) => void;
  remembered: boolean;
} | null>(null);
function initialColor() {
  try {
    return normalizeThemeColor(localStorage.getItem(THEME_STORAGE_KEY)) ?? DEFAULT_THEME_COLOR;
  } catch {
    return DEFAULT_THEME_COLOR;
  }
}
export function ThemeProvider({ children }: { children: ReactNode }) {
  const [color, updateColor] = useState(initialColor);
  const [remembered, setRemembered] = useState(true);
  const setColor = useCallback((value: string) => {
    const next = normalizeThemeColor(value);
    if (!next) return;
    updateColor(next);
    try {
      localStorage.setItem(THEME_STORAGE_KEY, next);
      setRemembered(true);
    } catch {
      setRemembered(false);
    }
  }, []);
  useEffect(() => {
    const changed = (event: StorageEvent) => {
      if (event.key === THEME_STORAGE_KEY || event.key === null) {
        updateColor(normalizeThemeColor(event.newValue) ?? DEFAULT_THEME_COLOR);
      }
    };
    window.addEventListener('storage', changed);
    return () => window.removeEventListener('storage', changed);
  }, []);
  const palette = useMemo(() => interactionPalette(color), [color]);
  const variables = useMemo(
    () =>
      ({
        '--workbench-primary': palette.solid,
        '--workbench-primary-hover': palette.solidHover,
        '--workbench-primary-active': palette.solidActive,
        '--workbench-on-primary': palette.onSolid,
        '--workbench-primary-border': palette.solidBorder,
        '--workbench-primary-border-hover': palette.solidHoverBorder,
        '--workbench-primary-border-active': palette.solidActiveBorder,
        '--workbench-accent': palette.accent,
        '--workbench-accent-bg': palette.background,
        '--surface': color === DEFAULT_THEME_COLOR ? '#f5f4fb' : accentBackground(color, 0.047),
        '--total-bg': color === DEFAULT_THEME_COLOR ? '#e4def8' : palette.backgroundHover,
        '--nav-bg': color === DEFAULT_THEME_COLOR ? '#e8e3fa' : palette.backgroundHover,
        '--workbench-accent-bg-hover': palette.backgroundHover,
        '--workbench-accent-bg-active': palette.backgroundActive,
      }) as CSSProperties,
    [palette, color],
  );
  useEffect(() => {
    // Ant Design portals also inherit the document-level tokens.
    for (const [name, value] of Object.entries(variables))
      document.documentElement.style.setProperty(name, String(value));
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', color);
  }, [color, variables]);
  const value = useMemo(() => ({ color, setColor, remembered }), [color, setColor, remembered]);

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}
export function useTheme() {
  const context = useContext(ThemeContext);
  if (!context) throw new Error('主题尚未加载');
  return context;
}
