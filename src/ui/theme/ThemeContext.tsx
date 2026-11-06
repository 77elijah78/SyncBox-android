import React, { createContext, useContext, useMemo } from 'react';
import { useColorScheme } from 'react-native';
import { useSettingsStore } from '@/modules/settings/useSettingsStore';
import { DARK_THEME, LIGHT_THEME, type ThemeColors } from './tokens';

const ThemeContext = createContext<ThemeColors>(DARK_THEME);

export const SyncBoxThemeProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const themePreference = useSettingsStore((s) => s.theme);
  const systemScheme = useColorScheme();

  const resolvedTheme = useMemo<ThemeColors>(() => {
    if (themePreference === 'dark') return DARK_THEME;
    if (themePreference === 'light') return LIGHT_THEME;
    return systemScheme === 'light' ? LIGHT_THEME : DARK_THEME;
  }, [themePreference, systemScheme]);

  return (
    <ThemeContext.Provider value={resolvedTheme}>{children}</ThemeContext.Provider>
  );
};

export function useTheme(): ThemeColors {
  return useContext(ThemeContext);
}
