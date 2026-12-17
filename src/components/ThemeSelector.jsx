import React, { useState, useRef, useEffect } from 'react';
import { useApp } from '../context/AppContext';
import { Sparkles, Moon, Sun } from 'lucide-react';

export const THEMES = [
  {
    id: 'light',
    name: 'Light Mode',
    subtitle: 'Crisp Campus Paper Minimal',
    icon: Sun,
    accent: 'bg-amber-500',
    border: 'border-amber-400/40',
    gradient: 'from-amber-100 via-orange-50 to-yellow-100',
    colorHex: '#f59e0b',
    description: 'Clean university light portal with crisp contrast'
  },
  {
    id: 'dark',
    name: 'Dark Mode',
    subtitle: 'High Contrast Modern Dark',
    icon: Moon,
    accent: 'bg-indigo-500',
    border: 'border-indigo-500/40',
    gradient: 'from-slate-950 via-slate-900 to-indigo-950',
    colorHex: '#6366f1',
    description: 'Deep sleek dark theme with glowing neon accents'
  }
];

export const ThemeSelector = ({ compact = false }) => {
  const { theme, setTheme } = useApp();
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef(null);

  const currentThemeObj = THEMES.find(t => t.id === theme) || THEMES[1];
  const Icon = currentThemeObj.icon;

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setIsOpen(false);
      }
    };
    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [isOpen]);

  const isLight = theme === 'light' || theme === 'academic';

  return (
    <div className="relative inline-block" ref={dropdownRef}>
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        title="Switch Portal Theme (Light / Dark)"
        className={`flex items-center gap-2 px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
          isLight
            ? 'bg-slate-100 hover:bg-slate-200 text-slate-800 border border-slate-300 shadow-xs'
            : 'bg-slate-900 hover:bg-slate-800 text-white border border-slate-700 shadow-md'
        }`}
      >
        <span className={`w-2 h-2 rounded-full ${currentThemeObj.accent} shadow-xs animate-pulse`} />
        <Icon className={`w-3.5 h-3.5 ${isLight ? 'text-amber-500' : 'text-indigo-400'}`} />
        {!compact && (
          <span className="hidden sm:inline-block font-semibold">
            {currentThemeObj.name}
          </span>
        )}
      </button>

      {isOpen && (
        <div className="fixed sm:absolute left-3 right-3 sm:left-auto sm:right-0 top-[68px] sm:top-full mt-0 sm:mt-2 sm:w-80 rounded-2xl bg-slate-900 text-white border border-slate-700 shadow-2xl p-3 z-50 animate-in fade-in zoom-in-95 backdrop-blur-xl">
          <div className="flex items-center justify-between pb-2.5 mb-2 border-b border-slate-800">
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-amber-400" />
              <span className="text-xs font-bold tracking-tight text-white">Theme Mode</span>
            </div>
            <span className="text-[10px] uppercase font-mono px-2 py-0.5 rounded bg-slate-800 text-slate-400">
              Active: {currentThemeObj.name}
            </span>
          </div>

          <div className="space-y-1.5">
            {THEMES.map((t) => {
              const TIcon = t.icon;
              const isSelected = (theme === t.id) || (t.id === 'light' && theme === 'academic') || (t.id === 'dark' && (theme === 'emerald' || theme === 'sapphire' || theme === 'midnight'));
              return (
                <button
                  key={t.id}
                  onClick={() => {
                    setTheme(t.id);
                    setIsOpen(false);
                  }}
                  className={`w-full text-left p-2.5 rounded-xl transition-all flex items-center justify-between gap-3 cursor-pointer ${
                    isSelected
                      ? 'bg-gradient-to-r from-slate-800 to-slate-800/60 border border-slate-600 ring-1 ring-slate-500 shadow-sm'
                      : 'hover:bg-slate-800/50 border border-transparent'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 border ${t.border} bg-gradient-to-tr ${t.gradient}`}>
                      <TIcon className={`w-4 h-4 ${t.id === 'light' ? 'text-amber-500' : 'text-indigo-400'}`} />
                    </div>
                    <div className="truncate">
                      <div className="flex items-center gap-1.5">
                        <span className="text-xs font-bold text-white truncate">{t.name}</span>
                        {isSelected && (
                          <span className="text-[9px] bg-emerald-500 text-slate-950 font-black px-1.5 py-0.2 rounded-full uppercase">
                            Active
                          </span>
                        )}
                      </div>
                      <p className="text-[10px] text-slate-400 truncate">{t.description}</p>
                    </div>
                  </div>

                  <span className={`w-3 h-3 rounded-full shrink-0 ${t.accent}`} />
                </button>
              );
            })}
          </div>

          <div className="mt-2.5 pt-2 border-t border-slate-800 text-[10px] text-slate-400 flex items-center justify-between font-mono">
            <span>Presentation Display</span>
            <span className="text-emerald-400 font-bold">✓ Light & Dark Ready</span>
          </div>
        </div>
      )}
    </div>
  );
};
