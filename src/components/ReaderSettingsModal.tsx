import React from 'react';
import { ReaderSettings, ReaderTheme, ReaderFontFamily, ReadingMode } from '../types';
import {
  X,
  Type,
  Sun,
  Moon,
  Palette,
  AlignLeft,
  AlignJustify,
  Sliders,
  Columns,
  BookOpen,
  Sparkles,
} from 'lucide-react';
import { motion } from 'motion/react';

interface ReaderSettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  settings: ReaderSettings;
  onUpdateSettings: (newSettings: Partial<ReaderSettings>) => void;
}

export const ReaderSettingsModal: React.FC<ReaderSettingsModalProps> = ({
  isOpen,
  onClose,
  settings,
  onUpdateSettings,
}) => {
  if (!isOpen) return null;

  const themes: { id: ReaderTheme; label: string; bg: string; text: string; border: string }[] = [
    { id: 'light', label: 'Paper White', bg: 'bg-stone-50', text: 'text-stone-900', border: 'border-stone-300' },
    { id: 'sepia', label: 'Warm Sepia', bg: 'bg-[#fbf0d9]', text: 'text-[#433422]', border: 'border-[#dfd0b5]' },
    { id: 'slate', label: 'Twilight Slate', bg: 'bg-[#1e293b]', text: 'text-slate-200', border: 'border-slate-700' },
    { id: 'forest', label: 'Forest Green', bg: 'bg-[#1c2e26]', text: 'text-[#d6e5dd]', border: 'border-[#2d493d]' },
    { id: 'navy', label: 'Midnight Navy', bg: 'bg-[#0f172a]', text: 'text-sky-100', border: 'border-slate-800' },
    { id: 'oled', label: 'OLED Black', bg: 'bg-black', text: 'text-stone-200', border: 'border-stone-800' },
  ];

  const fonts: { id: ReaderFontFamily; label: string; sample: string; css: string }[] = [
    { id: 'serif', label: 'Serif (Classic)', sample: 'Ag', css: 'font-serif' },
    { id: 'sans', label: 'Sans-Serif (Modern)', sample: 'Ag', css: 'font-sans' },
    { id: 'dyslexic', label: 'Accessible (Spaced)', sample: 'Ag', css: 'font-sans tracking-wide' },
    { id: 'mono', label: 'Monospace (Clean)', sample: 'Ag', css: 'font-mono' },
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-stone-950/40 backdrop-blur-xs transition-opacity"
        onClick={onClose}
      />

      <motion.div
        id="reader-settings-card"
        initial={{ opacity: 0, scale: 0.95, y: 10 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95 }}
        className="relative w-full max-w-md bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 shadow-2xl rounded-2xl overflow-hidden p-5 z-10 space-y-5 text-stone-800 dark:text-stone-200"
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-stone-200 dark:border-stone-800 pb-3">
          <div className="flex items-center gap-2">
            <Sliders className="w-4 h-4 text-amber-500" />
            <h3 className="font-bold text-base text-stone-900 dark:text-stone-100">
              Reader Appearance
            </h3>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-lg text-stone-400 hover:text-stone-700 dark:hover:text-stone-200 hover:bg-stone-100 dark:hover:bg-stone-800"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Theme Palette */}
        <div className="space-y-2">
          <label className="text-xs font-bold uppercase tracking-wider text-stone-400 dark:text-stone-500">
            Reading Palette
          </label>
          <div className="grid grid-cols-3 gap-2">
            {themes.map((t) => (
              <button
                key={t.id}
                onClick={() => onUpdateSettings({ theme: t.id })}
                className={`p-2.5 rounded-xl border flex flex-col items-center gap-1.5 transition-all cursor-pointer ${
                  t.bg
                } ${t.text} ${
                  settings.theme === t.id
                    ? 'ring-2 ring-amber-500 border-amber-500 scale-[1.02] shadow-sm font-semibold'
                    : `${t.border} opacity-85 hover:opacity-100`
                }`}
              >
                <span className="text-xs">{t.label}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Font Family */}
        <div className="space-y-2">
          <label className="text-xs font-bold uppercase tracking-wider text-stone-400 dark:text-stone-500">
            Typography
          </label>
          <div className="grid grid-cols-2 gap-2">
            {fonts.map((f) => (
              <button
                key={f.id}
                onClick={() => onUpdateSettings({ fontFamily: f.id })}
                className={`p-2 rounded-lg border text-left flex items-center justify-between text-xs transition-all cursor-pointer ${
                  settings.fontFamily === f.id
                    ? 'bg-amber-500/10 border-amber-500 text-amber-700 dark:text-amber-300 font-semibold'
                    : 'border-stone-200 dark:border-stone-700 hover:bg-stone-100 dark:hover:bg-stone-800'
                }`}
              >
                <span>{f.label}</span>
                <span className={`text-base font-bold ${f.css}`}>{f.sample}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Font Size & Line Spacing */}
        <div className="space-y-3.5 pt-1 border-t border-stone-200 dark:border-stone-800">
          <div className="flex items-center justify-between text-xs">
            <span className="text-stone-600 dark:text-stone-400 font-medium">Font Size</span>
            <div className="flex items-center gap-3">
              <button
                onClick={() => onUpdateSettings({ fontSize: Math.max(14, settings.fontSize - 1) })}
                className="w-7 h-7 rounded-md bg-stone-100 dark:bg-stone-800 hover:bg-stone-200 dark:hover:bg-stone-700 font-bold"
              >
                -
              </button>
              <span className="font-mono text-sm w-8 text-center">{settings.fontSize}px</span>
              <button
                onClick={() => onUpdateSettings({ fontSize: Math.min(30, settings.fontSize + 1) })}
                className="w-7 h-7 rounded-md bg-stone-100 dark:bg-stone-800 hover:bg-stone-200 dark:hover:bg-stone-700 font-bold"
              >
                +
              </button>
            </div>
          </div>

          <div className="flex items-center justify-between text-xs">
            <span className="text-stone-600 dark:text-stone-400 font-medium">Line Spacing</span>
            <div className="flex items-center gap-1.5">
              {[1.5, 1.75, 2.0].map((lh) => (
                <button
                  key={lh}
                  onClick={() => onUpdateSettings({ lineHeight: lh })}
                  className={`px-2.5 py-1 rounded-md text-xs font-mono transition-all ${
                    settings.lineHeight === lh
                      ? 'bg-amber-500 text-stone-950 font-bold'
                      : 'bg-stone-100 dark:bg-stone-800 hover:bg-stone-200 dark:hover:bg-stone-700'
                  }`}
                >
                  {lh}x
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center justify-between text-xs">
            <span className="text-stone-600 dark:text-stone-400 font-medium">Margin Width</span>
            <div className="flex items-center gap-1.5">
              {(['compact', 'normal', 'wide'] as const).map((m) => (
                <button
                  key={m}
                  onClick={() => onUpdateSettings({ marginWidth: m })}
                  className={`px-2.5 py-1 rounded-md text-xs capitalize transition-all ${
                    settings.marginWidth === m
                      ? 'bg-amber-500 text-stone-950 font-bold'
                      : 'bg-stone-100 dark:bg-stone-800 hover:bg-stone-200 dark:hover:bg-stone-700'
                  }`}
                >
                  {m}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Reading Mode & Toggles */}
        <div className="space-y-2 pt-2 border-t border-stone-200 dark:border-stone-800 text-xs">
          <div className="flex items-center justify-between">
            <span className="text-stone-600 dark:text-stone-400 font-medium">Reading Mode</span>
            <div className="flex items-center gap-1 bg-stone-100 dark:bg-stone-800 p-0.5 rounded-lg">
              <button
                onClick={() => onUpdateSettings({ readingMode: 'continuous' })}
                className={`px-2.5 py-1 rounded-md transition-all ${
                  settings.readingMode === 'continuous'
                    ? 'bg-white dark:bg-stone-700 font-semibold shadow-xs text-stone-900 dark:text-stone-100'
                    : 'text-stone-500'
                }`}
              >
                Scroll
              </button>
              <button
                onClick={() => onUpdateSettings({ readingMode: 'paginated' })}
                className={`px-2.5 py-1 rounded-md transition-all ${
                  settings.readingMode === 'paginated'
                    ? 'bg-white dark:bg-stone-700 font-semibold shadow-xs text-stone-900 dark:text-stone-100'
                    : 'text-stone-500'
                }`}
              >
                Paged
              </button>
            </div>
          </div>

          <label className="flex items-center justify-between cursor-pointer pt-1">
            <span className="text-stone-600 dark:text-stone-400 font-medium">Highlight Saved Words</span>
            <input
              type="checkbox"
              checked={settings.highlightSavedWords}
              onChange={(e) => onUpdateSettings({ highlightSavedWords: e.target.checked })}
              className="accent-amber-500 rounded cursor-pointer w-4 h-4"
            />
          </label>
        </div>
      </motion.div>
    </div>
  );
};
