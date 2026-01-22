
import React from 'react';
import { useTheme } from '../context/ThemeContext';
import { ThemeID } from '../types';

interface Props {
    onNavigate: (view: string) => void;
}

const SettingsAppearance: React.FC<Props> = ({ onNavigate }) => {
    const { currentTheme, setTheme, config, updateCustomColors } = useTheme();

    const themes: { id: ThemeID; name: string; icon: string; desc: string; colors: string[] }[] = [
        { id: 'light', name: 'Light Clean', icon: 'fa-sun', desc: 'Minimalista e claro para o dia a dia.', colors: ['#2563eb', '#ffffff', '#f8fafc'] },
        { id: 'dark', name: 'Dark Pro', icon: 'fa-moon', desc: 'Foco total com baixo cansaço visual.', colors: ['#60a5fa', '#1e293b', '#0f172a'] },
        { id: 'earth', name: 'Earth Wellness', icon: 'fa-leaf', desc: 'Orgânico para abordagens holísticas.', colors: ['#166534', '#ffffff', '#fefce8'] },
        { id: 'sunset', name: 'Sunset Modern', icon: 'fa-bolt', desc: 'Vibrante para nutrição esportiva.', colors: ['#be185d', '#ffffff', '#fff1f2'] },
        { id: 'custom', name: 'Identidade Própria', icon: 'fa-palette', desc: 'Use as cores da sua marca.', colors: [config.colors.primary, '#ffffff', '#f8fafc'] },
    ];

    return (
        <div className="max-w-4xl mx-auto animate-fade-in">
            <div className="flex items-center justify-between mb-10">
                <div className="flex items-center">
                    <button onClick={() => onNavigate('dashboard')} className="mr-6 text-brand-muted hover:text-brand-primary p-2">
                        <i className="fas fa-arrow-left text-2xl"></i>
                    </button>
                    <div>
                        <h1 className="text-3xl font-black text-brand-text font-display">Aparência</h1>
                        <p className="text-brand-muted font-medium">Personalize seu ambiente de trabalho.</p>
                    </div>
                </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                {/* Seleção de Temas */}
                <div className="space-y-4">
                    <h2 className="text-lg font-black text-brand-text uppercase tracking-widest mb-6">Selecione um Estilo</h2>
                    {themes.map(t => (
                        <div 
                            key={t.id} 
                            onClick={() => setTheme(t.id)}
                            className={`p-6 rounded-[24px] border-2 cursor-pointer transition-all flex items-center gap-5 glass-card ${currentTheme === t.id ? 'border-brand-primary bg-brand-primary/5 ring-4 ring-brand-primary/10' : 'border-brand-border hover:border-brand-primary/30'}`}
                        >
                            <div className={`w-14 h-14 rounded-2xl flex items-center justify-center text-xl ${currentTheme === t.id ? 'bg-brand-primary text-white' : 'bg-brand-bg text-brand-muted'}`}>
                                <i className={`fas ${t.icon}`}></i>
                            </div>
                            <div className="flex-1">
                                <h3 className="font-bold text-brand-text">{t.name}</h3>
                                <p className="text-xs text-brand-muted leading-relaxed">{t.desc}</p>
                            </div>
                            <div className="flex gap-1">
                                {t.colors.map((c, i) => (
                                    <div key={i} className="w-3 h-3 rounded-full border border-black/5" style={{ backgroundColor: c }}></div>
                                ))}
                            </div>
                        </div>
                    ))}
                </div>

                {/* Personalização de Cores (Só aparece se o tema for Custom ou base) */}
                <div className="bg-brand-surface p-8 rounded-[32px] border border-brand-border glass-card premium-shadow h-fit">
                    <h2 className="text-lg font-black text-brand-text uppercase tracking-widest mb-8">Ajuste Fino</h2>
                    
                    <div className="space-y-8">
                        <div>
                            <label className="block text-sm font-bold text-brand-muted mb-3">Cor da Sua Marca (Primária)</label>
                            <div className="flex items-center gap-4">
                                <input 
                                    type="color" 
                                    value={config.colors.primary} 
                                    onChange={e => updateCustomColors({ primary: e.target.value })}
                                    className="w-16 h-16 rounded-xl border-none cursor-pointer bg-transparent"
                                />
                                <input 
                                    type="text" 
                                    value={config.colors.primary} 
                                    onChange={e => updateCustomColors({ primary: e.target.value })}
                                    className="flex-1 p-4 bg-brand-bg border border-brand-border rounded-xl text-brand-text font-mono font-bold"
                                />
                            </div>
                        </div>

                        <div>
                            <label className="block text-sm font-bold text-brand-muted mb-3">Cor de Destaque (Accent)</label>
                            <div className="flex items-center gap-4">
                                <input 
                                    type="color" 
                                    value={config.colors.accent} 
                                    onChange={e => updateCustomColors({ accent: e.target.value })}
                                    className="w-16 h-16 rounded-xl border-none cursor-pointer bg-transparent"
                                />
                                <input 
                                    type="text" 
                                    value={config.colors.accent} 
                                    onChange={e => updateCustomColors({ accent: e.target.value })}
                                    className="flex-1 p-4 bg-brand-bg border border-brand-border rounded-xl text-brand-text font-mono font-bold"
                                />
                            </div>
                        </div>

                        <div className="pt-6 border-t border-brand-border">
                            <button 
                                onClick={() => {
                                    localStorage.removeItem('dw_custom_colors');
                                    setTheme('light');
                                }}
                                className="w-full py-4 text-sm font-bold text-brand-muted hover:text-brand-text transition"
                            >
                                Restaurar Padrão de Fábrica
                            </button>
                        </div>
                    </div>
                </div>
            </div>

            <div className="mt-12 p-8 bg-brand-primary/5 rounded-[32px] border-2 border-dashed border-brand-primary/20 text-center">
                <h3 className="text-xl font-bold text-brand-primary mb-2">Visualização em Tempo Real</h3>
                <p className="text-brand-muted">As mudanças que você faz aqui são aplicadas instantaneamente em todas as telas do sistema.</p>
            </div>
        </div>
    );
};

export default SettingsAppearance;
