
import React, { createContext, useContext, useEffect, useState, ReactNode } from 'react';
import { ThemeID, ThemeConfig, ThemeColors } from '../types';

interface ThemeContextType {
    currentTheme: ThemeID;
    isDark: boolean;
    config: ThemeConfig;
    setTheme: (id: ThemeID) => void;
    updateCustomColors: (colors: Partial<ThemeColors>) => void;
}

const THEMES: Record<ThemeID, ThemeConfig> = {
    light: {
        id: 'light',
        dark: false,
        colors: {
            primary: '#2563eb', // Blue 600
            secondary: '#4b5563', // Gray 600
            accent: '#10b981', // Emerald 500
            background: '#f8fafc', // Slate 50
            surface: '#ffffff',
            textPrimary: '#1e293b', // Slate 800
            textSecondary: '#64748b', // Slate 500
            border: '#e2e8f0', // Slate 200
        }
    },
    dark: {
        id: 'dark',
        dark: true,
        colors: {
            primary: '#60a5fa', // Blue 400
            secondary: '#94a3b8', // Slate 400
            accent: '#34d399', // Emerald 400
            background: '#0f172a', // Slate 900
            surface: '#1e293b', // Slate 800
            textPrimary: '#f1f5f9', // Slate 100
            textSecondary: '#94a3b8', // Slate 400
            border: '#334155', // Slate 700
        }
    },
    earth: {
        id: 'earth',
        dark: false,
        colors: {
            primary: '#166534', // Green 800
            secondary: '#78350f', // Amber 900
            accent: '#d97706', // Amber 600
            background: '#fefce8', // Yellow 50
            surface: '#ffffff',
            textPrimary: '#064e3b', // Green 900
            textSecondary: '#451a03', // Amber 950
            border: '#fde68a', // Amber 200
        }
    },
    sunset: {
        id: 'sunset',
        dark: false,
        colors: {
            primary: '#be185d', // Pink 700
            secondary: '#7c3aed', // Violet 600
            accent: '#f59e0b', // Amber 500
            background: '#fff1f2', // Rose 50
            surface: '#ffffff',
            textPrimary: '#4c0519', // Rose 950
            textSecondary: '#4c1d95', // Violet 900
            border: '#fecdd3', // Rose 200
        }
    },
    custom: {
        id: 'custom',
        dark: false,
        colors: {
            primary: '#2563eb',
            secondary: '#4b5563',
            accent: '#10b981',
            background: '#f8fafc',
            surface: '#ffffff',
            textPrimary: '#1e293b',
            textSecondary: '#64748b',
            border: '#e2e8f0',
        }
    }
};

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

export const ThemeProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
    const [currentTheme, setCurrentTheme] = useState<ThemeID>(() => {
        return (localStorage.getItem('dw_theme') as ThemeID) || 'light';
    });
    
    const [customColors, setCustomColors] = useState<ThemeColors>(() => {
        const saved = localStorage.getItem('dw_custom_colors');
        return saved ? JSON.parse(saved) : THEMES.light.colors;
    });

    const activeConfig = currentTheme === 'custom' 
        ? { ...THEMES.custom, colors: customColors }
        : THEMES[currentTheme];

    useEffect(() => {
        const root = document.documentElement;
        const colors = activeConfig.colors;

        // Injeção de Variáveis CSS
        root.style.setProperty('--dw-primary', colors.primary);
        root.style.setProperty('--dw-secondary', colors.secondary);
        root.style.setProperty('--dw-accent', colors.accent);
        root.style.setProperty('--dw-bg', colors.background);
        root.style.setProperty('--dw-surface', colors.surface);
        root.style.setProperty('--dw-text-primary', colors.textPrimary);
        root.style.setProperty('--dw-text-secondary', colors.textSecondary);
        root.style.setProperty('--dw-border', colors.border);

        // Dark Mode class para Tailwind
        if (activeConfig.dark) {
            root.classList.add('dark');
        } else {
            root.classList.remove('dark');
        }

        localStorage.setItem('dw_theme', currentTheme);
    }, [currentTheme, customColors]);

    const updateCustomColors = (newColors: Partial<ThemeColors>) => {
        const updated = { ...customColors, ...newColors };
        setCustomColors(updated);
        localStorage.setItem('dw_custom_colors', JSON.stringify(updated));
        setCurrentTheme('custom');
    };

    return (
        <ThemeContext.Provider value={{ 
            currentTheme, 
            isDark: activeConfig.dark, 
            config: activeConfig,
            setTheme: setCurrentTheme,
            updateCustomColors
        }}>
            {children}
        </ThemeContext.Provider>
    );
};

export const useTheme = () => {
    const context = useContext(ThemeContext);
    if (!context) throw new Error('useTheme must be used within ThemeProvider');
    return context;
};
