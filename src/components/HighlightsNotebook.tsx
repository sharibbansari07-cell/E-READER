import React, { useState } from 'react';
import { SavedHighlight, HighlightColor, Book } from '../types';
import {
  X,
  Search,
  Highlighter,
  Trash2,
  Download,
  Copy,
  Check,
  BookOpen,
  ArrowRight,
  Edit3,
  Sparkles,
  Tag,
  Filter,
  Share2,
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface HighlightsNotebookProps {
  isOpen: boolean;
  onClose: () => void;
  highlights: SavedHighlight[];
  currentBook: Book;
  onJumpToHighlight: (chapterId: string, text: string) => void;
  onDeleteHighlight: (bookId: string, highlightId: string) => void;
  onUpdateNote: (bookId: string, highlightId: string, note: string, color?: HighlightColor) => void;
}

const COLOR_MAP: Record<HighlightColor, { label: string; bg: string; border: string; text: string; dot: string }> = {
  yellow: {
    label: 'Yellow',
    bg: 'bg-amber-100 dark:bg-amber-950/60',
    border: 'border-amber-300 dark:border-amber-800/80',
    text: 'text-amber-900 dark:text-amber-100',
    dot: 'bg-amber-400',
  },
  green: {
    label: 'Green',
    bg: 'bg-emerald-100 dark:bg-emerald-950/60',
    border: 'border-emerald-300 dark:border-emerald-800/80',
    text: 'text-emerald-900 dark:text-emerald-100',
    dot: 'bg-emerald-500',
  },
  pink: {
    label: 'Pink',
    bg: 'bg-rose-100 dark:bg-rose-950/60',
    border: 'border-rose-300 dark:border-rose-800/80',
    text: 'text-rose-900 dark:text-rose-100',
    dot: 'bg-rose-500',
  },
  blue: {
    label: 'Blue',
    bg: 'bg-sky-100 dark:bg-sky-950/60',
    border: 'border-sky-300 dark:border-sky-800/80',
    text: 'text-sky-900 dark:text-sky-100',
    dot: 'bg-sky-500',
  },
  purple: {
    label: 'Purple',
    bg: 'bg-purple-100 dark:bg-purple-950/60',
    border: 'border-purple-300 dark:border-purple-800/80',
    text: 'text-purple-900 dark:text-purple-100',
    dot: 'bg-purple-500',
  },
};

export const HighlightsNotebook: React.FC<HighlightsNotebookProps> = ({
  isOpen,
  onClose,
  highlights,
  currentBook,
  onJumpToHighlight,
  onDeleteHighlight,
  onUpdateNote,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [colorFilter, setColorFilter] = useState<string>('all');
  const [viewScope, setViewScope] = useState<'current' | 'all'>('current');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [noteDraft, setNoteDraft] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  if (!isOpen) return null;

  const currentBookHighlights = highlights.filter(h => h.bookId === currentBook.id);
  const displayedHighlights = viewScope === 'current' ? currentBookHighlights : highlights;

  const filteredHighlights = displayedHighlights.filter(h => {
    const matchesSearch =
      h.text.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (h.note && h.note.toLowerCase().includes(searchQuery.toLowerCase())) ||
      (h.chapterTitle && h.chapterTitle.toLowerCase().includes(searchQuery.toLowerCase()));

    const matchesColor = colorFilter === 'all' || h.color === colorFilter;

    return matchesSearch && matchesColor;
  });

  const handleCopyQuote = (h: SavedHighlight, e: React.MouseEvent) => {
    e.stopPropagation();
    const formatted = `"${h.text}"\n— ${h.bookTitle || currentBook.title} (${h.chapterTitle})`;
    navigator.clipboard.writeText(formatted);
    setCopiedId(h.id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const handleExportMarkdown = () => {
    if (displayedHighlights.length === 0) return;

    const bookTitle = viewScope === 'current' ? currentBook.title : 'All Books';
    let md = `# Reading Highlights & Quotes Vault\n\n`;
    md += `**Source**: ${bookTitle}\n`;
    md += `**Export Date**: ${new Date().toLocaleDateString()}\n`;
    md += `**Total Highlights**: ${displayedHighlights.length}\n\n---\n\n`;

    displayedHighlights.forEach((h, idx) => {
      md += `### ${idx + 1}. ${h.chapterTitle}\n\n`;
      md += `> "${h.text}"\n\n`;
      if (h.note) {
        md += `**Note / Reflection**: ${h.note}\n\n`;
      }
      md += `*Tag: ${h.color} | Saved: ${new Date(h.createdAt).toLocaleDateString()}*\n\n---\n\n`;
    });

    const blob = new Blob([md], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `highlights_${bookTitle.replace(/\s+/g, '_').toLowerCase()}_${new Date().toISOString().slice(0, 10)}.md`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const startEditNote = (h: SavedHighlight, e: React.MouseEvent) => {
    e.stopPropagation();
    setEditingId(h.id);
    setNoteDraft(h.note || '');
  };

  const saveEditNote = (h: SavedHighlight, e: React.MouseEvent) => {
    e.stopPropagation();
    onUpdateNote(h.bookId, h.id, noteDraft.trim());
    setEditingId(null);
  };

  return (
    <div
      id="highlights-modal-backdrop"
      className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-3 sm:p-5"
      onClick={onClose}
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.96, y: 15 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.96, y: 15 }}
        transition={{ duration: 0.2 }}
        className="w-full max-w-3xl max-h-[90vh] bg-stone-50 dark:bg-stone-900 border border-stone-200 dark:border-stone-800 rounded-2xl shadow-2xl flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div className="p-4 sm:p-5 border-b border-stone-200 dark:border-stone-800 flex items-center justify-between bg-stone-100/70 dark:bg-stone-900">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-amber-500/15 text-amber-600 dark:text-amber-400">
              <Highlighter className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-base sm:text-lg text-stone-900 dark:text-stone-100 flex items-center gap-2">
                <span>Saved Highlights & Quotes Vault</span>
                <span className="text-xs px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-700 dark:text-amber-300 font-semibold">
                  {displayedHighlights.length}
                </span>
              </h3>
              <p className="text-xs text-stone-500 dark:text-stone-400">
                All saved lines, passages, and reflections across your reading
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {displayedHighlights.length > 0 && (
              <button
                onClick={handleExportMarkdown}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-stone-200 dark:bg-stone-800 hover:bg-stone-300 dark:hover:bg-stone-700 text-stone-800 dark:text-stone-200 transition-colors cursor-pointer"
                title="Export highlights as Markdown (.md)"
              >
                <Download className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Export .MD</span>
              </button>
            )}

            <button
              onClick={onClose}
              className="p-2 rounded-lg text-stone-400 hover:text-stone-700 dark:hover:text-stone-200 hover:bg-stone-200/50 dark:hover:bg-stone-800 transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Filter Bar */}
        <div className="p-3 sm:p-4 border-b border-stone-200 dark:border-stone-800 bg-stone-50 dark:bg-stone-900/60 flex flex-col sm:flex-row items-center gap-3">
          {/* Search Input */}
          <div className="relative flex-1 w-full">
            <Search className="w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search saved quotes, notes, or chapters..."
              className="w-full pl-9 pr-3 py-1.5 text-xs rounded-lg border border-stone-200 dark:border-stone-700 bg-white dark:bg-stone-800 text-stone-900 dark:text-stone-100 placeholder:text-stone-400 focus:outline-none focus:ring-1 focus:ring-amber-500"
            />
          </div>

          {/* Scope Toggle & Color Filter */}
          <div className="flex items-center gap-2 w-full sm:w-auto justify-between sm:justify-start">
            {/* Current Book vs All */}
            <div className="flex rounded-lg border border-stone-200 dark:border-stone-700 p-0.5 bg-stone-100 dark:bg-stone-800 text-xs font-semibold">
              <button
                onClick={() => setViewScope('current')}
                className={`px-2.5 py-1 rounded-md transition-colors cursor-pointer ${
                  viewScope === 'current'
                    ? 'bg-white dark:bg-stone-700 text-amber-600 dark:text-amber-400 shadow-xs'
                    : 'text-stone-500 hover:text-stone-800 dark:hover:text-stone-200'
                }`}
              >
                This Book ({currentBookHighlights.length})
              </button>
              <button
                onClick={() => setViewScope('all')}
                className={`px-2.5 py-1 rounded-md transition-colors cursor-pointer ${
                  viewScope === 'all'
                    ? 'bg-white dark:bg-stone-700 text-amber-600 dark:text-amber-400 shadow-xs'
                    : 'text-stone-500 hover:text-stone-800 dark:hover:text-stone-200'
                }`}
              >
                All Vault ({highlights.length})
              </button>
            </div>

            {/* Color Filter Dots */}
            <div className="flex items-center gap-1">
              <button
                onClick={() => setColorFilter('all')}
                className={`w-6 h-6 rounded-full flex items-center justify-center text-[10px] font-bold border transition-colors ${
                  colorFilter === 'all'
                    ? 'border-amber-500 bg-amber-500/20 text-amber-600 dark:text-amber-400'
                    : 'border-stone-300 dark:border-stone-700 text-stone-400'
                }`}
                title="All colors"
              >
                All
              </button>
              {(Object.keys(COLOR_MAP) as HighlightColor[]).map((c) => (
                <button
                  key={c}
                  onClick={() => setColorFilter(c)}
                  className={`w-5 h-5 rounded-full ${COLOR_MAP[c].dot} transition-transform ${
                    colorFilter === c ? 'ring-2 ring-stone-900 dark:ring-white scale-110' : 'opacity-70 hover:opacity-100'
                  }`}
                  title={`Filter by ${COLOR_MAP[c].label}`}
                />
              ))}
            </div>
          </div>
        </div>

        {/* Content List */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-3.5">
          {filteredHighlights.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-16 text-center text-stone-400 space-y-3">
              <div className="p-4 rounded-full bg-stone-100 dark:bg-stone-800 text-stone-400">
                <Highlighter className="w-8 h-8 opacity-60" />
              </div>
              <div>
                <p className="text-sm font-semibold text-stone-700 dark:text-stone-300">
                  {highlights.length === 0 ? 'No highlights saved yet' : 'No matching highlights found'}
                </p>
                <p className="text-xs text-stone-400 max-w-sm mt-1">
                  Highlight any word or drag across any sentence or line in the book to save it safely to this vault with your personal notes and color tags.
                </p>
              </div>
            </div>
          ) : (
            <div className="space-y-3">
              {filteredHighlights.map((h) => {
                const colorStyle = COLOR_MAP[h.color || 'yellow'] || COLOR_MAP.yellow;
                const isEditing = editingId === h.id;

                return (
                  <div
                    key={h.id}
                    className={`rounded-xl border p-4 transition-all duration-150 ${colorStyle.bg} ${colorStyle.border} shadow-xs`}
                  >
                    {/* Top Metadata */}
                    <div className="flex items-center justify-between gap-2 mb-2 text-xs">
                      <div className="flex items-center gap-2 text-stone-600 dark:text-stone-400">
                        <span className={`w-2.5 h-2.5 rounded-full ${colorStyle.dot}`} />
                        <span className="font-semibold text-stone-800 dark:text-stone-200">
                          {h.chapterTitle}
                        </span>
                        {viewScope === 'all' && h.bookTitle && (
                          <span className="text-stone-400 truncate max-w-[150px]">
                            · {h.bookTitle}
                          </span>
                        )}
                        <span className="text-[11px] opacity-70">
                          · {new Date(h.createdAt).toLocaleDateString()}
                        </span>
                      </div>

                      {/* Actions */}
                      <div className="flex items-center gap-1">
                        {/* Change Color Picker */}
                        <div className="flex items-center gap-1 mr-2 opacity-80 hover:opacity-100">
                          {(Object.keys(COLOR_MAP) as HighlightColor[]).map((c) => (
                            <button
                              key={c}
                              onClick={() => onUpdateNote(h.bookId, h.id, h.note || '', c)}
                              className={`w-3.5 h-3.5 rounded-full ${COLOR_MAP[c].dot} ${
                                h.color === c ? 'ring-1.5 ring-stone-900 dark:ring-white scale-110' : 'opacity-50 hover:opacity-100'
                              }`}
                              title={`Change to ${COLOR_MAP[c].label}`}
                            />
                          ))}
                        </div>

                        <button
                          onClick={(e) => handleCopyQuote(h, e)}
                          className="p-1.5 rounded-md hover:bg-black/5 dark:hover:bg-white/10 text-stone-600 dark:text-stone-300 transition-colors"
                          title="Copy quote with source"
                        >
                          {copiedId === h.id ? (
                            <Check className="w-3.5 h-3.5 text-emerald-600" />
                          ) : (
                            <Copy className="w-3.5 h-3.5" />
                          )}
                        </button>

                        <button
                          onClick={(e) => startEditNote(h, e)}
                          className="p-1.5 rounded-md hover:bg-black/5 dark:hover:bg-white/10 text-stone-600 dark:text-stone-300 transition-colors"
                          title="Add / edit note"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>

                        <button
                          onClick={() => {
                            onJumpToHighlight(h.chapterId, h.text);
                            onClose();
                          }}
                          className="flex items-center gap-1 px-2 py-1 rounded-md bg-black/5 dark:bg-white/10 hover:bg-black/10 dark:hover:bg-white/15 text-stone-800 dark:text-stone-100 text-[11px] font-semibold transition-colors cursor-pointer"
                          title="Jump to line in reader"
                        >
                          <span>Jump to text</span>
                          <ArrowRight className="w-3 h-3" />
                        </button>

                        <button
                          onClick={() => onDeleteHighlight(h.bookId, h.id)}
                          className="p-1.5 rounded-md hover:bg-rose-500/15 text-stone-400 hover:text-rose-600 transition-colors ml-1"
                          title="Delete highlight"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    {/* Highlighted Quote Line */}
                    <blockquote className={`text-sm sm:text-base font-serif italic leading-relaxed ${colorStyle.text} border-l-2 pl-3 my-1 border-current/30`}>
                      “{h.text}”
                    </blockquote>

                    {/* Note & Annotation Section */}
                    {isEditing ? (
                      <div className="mt-3 pt-2.5 border-t border-black/10 dark:border-white/10 flex flex-col gap-2">
                        <textarea
                          value={noteDraft}
                          onChange={(e) => setNoteDraft(e.target.value)}
                          placeholder="Add your reflections, thoughts, or vocabulary notes..."
                          rows={2}
                          className="w-full p-2 text-xs rounded-lg border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-800 text-stone-900 dark:text-stone-100 focus:outline-none focus:ring-1 focus:ring-amber-500"
                        />
                        <div className="flex items-center justify-end gap-2">
                          <button
                            onClick={() => setEditingId(null)}
                            className="px-2.5 py-1 text-xs text-stone-500 hover:text-stone-800 dark:hover:text-stone-200"
                          >
                            Cancel
                          </button>
                          <button
                            onClick={(e) => saveEditNote(h, e)}
                            className="px-3 py-1 text-xs font-semibold rounded-md bg-amber-500 text-stone-950 hover:bg-amber-400 transition-colors"
                          >
                            Save Note
                          </button>
                        </div>
                      </div>
                    ) : (
                      h.note && (
                        <div className="mt-2.5 pt-2 border-t border-black/10 dark:border-white/10 flex items-start gap-2 text-xs text-stone-700 dark:text-stone-300 bg-white/40 dark:bg-black/20 p-2 rounded-lg">
                          <Sparkles className="w-3.5 h-3.5 text-amber-500 mt-0.5 flex-shrink-0" />
                          <div className="flex-1">
                            <span className="font-semibold text-stone-900 dark:text-stone-100 mr-1">Note:</span>
                            <span>{h.note}</span>
                          </div>
                        </div>
                      )
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </motion.div>
    </div>
  );
};
