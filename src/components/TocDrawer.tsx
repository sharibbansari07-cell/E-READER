import React from 'react';
import { Book, Bookmark, SavedHighlight } from '../types';
import {
  X,
  BookOpen,
  Bookmark as BookmarkIcon,
  Clock,
  Trash2,
  ChevronRight,
  Sparkles,
  Info,
  Highlighter,
  ArrowRight,
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface TocDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  book: Book;
  currentChapterId: string;
  onSelectChapter: (chapterId: string) => void;
  bookmarks: Bookmark[];
  onSelectBookmark: (bookmark: Bookmark) => void;
  onDeleteBookmark: (bookmarkId: string) => void;
  highlights?: SavedHighlight[];
  onSelectHighlight?: (chapterId: string, text: string) => void;
  onDeleteHighlight?: (bookId: string, highlightId: string) => void;
}

export const TocDrawer: React.FC<TocDrawerProps> = ({
  isOpen,
  onClose,
  book,
  currentChapterId,
  onSelectChapter,
  bookmarks,
  onSelectBookmark,
  onDeleteBookmark,
  highlights = [],
  onSelectHighlight,
  onDeleteHighlight,
}) => {
  const [tab, setTab] = React.useState<'toc' | 'bookmarks' | 'highlights' | 'info'>('toc');

  if (!isOpen) return null;

  const bookHighlights = highlights.filter(h => h.bookId === book.id);

  return (
    <div className="fixed inset-0 z-50 flex">
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-stone-950/40 backdrop-blur-xs transition-opacity"
        onClick={onClose}
      />

      <motion.div
        id="toc-drawer-panel"
        initial={{ x: '-100%' }}
        animate={{ x: 0 }}
        exit={{ x: '-100%' }}
        transition={{ type: 'spring', damping: 25, stiffness: 280 }}
        className="relative w-full max-w-sm bg-white dark:bg-stone-900 border-r border-stone-200 dark:border-stone-800 shadow-2xl z-10 flex flex-col h-full text-stone-800 dark:text-stone-200"
      >
        {/* Header */}
        <div className="p-4 border-b border-stone-200 dark:border-stone-800 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <BookOpen className="w-4 h-4 text-amber-500" />
            <h3 className="font-bold text-sm text-stone-900 dark:text-stone-100 truncate">
              {book.title}
            </h3>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-lg text-stone-400 hover:text-stone-700 dark:hover:text-stone-200 hover:bg-stone-100 dark:hover:bg-stone-800"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Tab switcher */}
        <div className="flex border-b border-stone-200 dark:border-stone-800 bg-stone-50 dark:bg-stone-850 p-1">
          <button
            onClick={() => setTab('toc')}
            className={`flex-1 py-1.5 text-xs font-semibold rounded-md transition-all ${
              tab === 'toc'
                ? 'bg-white dark:bg-stone-750 text-amber-600 dark:text-amber-400 shadow-xs'
                : 'text-stone-500 hover:text-stone-900 dark:hover:text-stone-200'
            }`}
          >
            Contents ({book.chapters.length})
          </button>
          <button
            onClick={() => setTab('highlights')}
            className={`flex-1 py-1.5 text-xs font-semibold rounded-md transition-all ${
              tab === 'highlights'
                ? 'bg-white dark:bg-stone-750 text-amber-600 dark:text-amber-400 shadow-xs'
                : 'text-stone-500 hover:text-stone-900 dark:hover:text-stone-200'
            }`}
          >
            Quotes ({bookHighlights.length})
          </button>
          <button
            onClick={() => setTab('bookmarks')}
            className={`flex-1 py-1.5 text-xs font-semibold rounded-md transition-all ${
              tab === 'bookmarks'
                ? 'bg-white dark:bg-stone-750 text-amber-600 dark:text-amber-400 shadow-xs'
                : 'text-stone-500 hover:text-stone-900 dark:hover:text-stone-200'
            }`}
          >
            Marks ({bookmarks.length})
          </button>
          <button
            onClick={() => setTab('info')}
            className={`flex-1 py-1.5 text-xs font-semibold rounded-md transition-all ${
              tab === 'info'
                ? 'bg-white dark:bg-stone-750 text-amber-600 dark:text-amber-400 shadow-xs'
                : 'text-stone-500 hover:text-stone-900 dark:hover:text-stone-200'
            }`}
          >
            Info
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-3 space-y-1.5">
          {tab === 'toc' && (
            <div className="space-y-1">
              {book.chapters.map((ch, idx) => {
                const isActive = ch.id === currentChapterId;
                return (
                  <button
                    key={ch.id}
                    onClick={() => {
                      onSelectChapter(ch.id);
                      onClose();
                    }}
                    className={`w-full text-left p-2.5 rounded-xl transition-all flex items-center justify-between text-xs cursor-pointer ${
                      isActive
                        ? 'bg-amber-500/15 text-amber-900 dark:text-amber-300 font-bold border border-amber-500/30'
                        : 'hover:bg-stone-100 dark:hover:bg-stone-800 text-stone-700 dark:text-stone-300'
                    }`}
                  >
                    <div className="truncate pr-2">
                      <span className="text-[10px] text-stone-400 block font-normal">
                        Chapter {idx + 1}
                      </span>
                      <span className="truncate block">{ch.title}</span>
                    </div>
                    <span className="text-[10px] font-mono text-stone-400 flex-shrink-0">
                      ~{ch.wordCount}w
                    </span>
                  </button>
                );
              })}
            </div>
          )}

          {tab === 'highlights' && (
            <div className="space-y-2">
              {bookHighlights.length === 0 ? (
                <div className="text-center py-10 text-xs text-stone-400 space-y-1">
                  <Highlighter className="w-6 h-6 mx-auto mb-2 opacity-50" />
                  <p className="font-semibold text-stone-700 dark:text-stone-300">No highlights for this book</p>
                  <p className="text-[11px]">Select any sentence or word in the text to highlight and save it.</p>
                </div>
              ) : (
                bookHighlights.map((hl) => (
                  <div
                    key={hl.id}
                    onClick={() => {
                      if (onSelectHighlight) {
                        onSelectHighlight(hl.chapterId, hl.text);
                        onClose();
                      }
                    }}
                    className="p-3 rounded-xl border border-stone-200 dark:border-stone-800 bg-stone-50/70 dark:bg-stone-800/40 hover:bg-stone-100 dark:hover:bg-stone-800 transition-all cursor-pointer group"
                  >
                    <div className="flex items-center justify-between text-xs font-semibold text-stone-900 dark:text-stone-100 mb-1">
                      <span className="truncate pr-2">{hl.chapterTitle}</span>
                      <div className="flex items-center gap-1.5">
                        <span className={`w-2 h-2 rounded-full bg-${hl.color === 'yellow' ? 'amber-400' : hl.color === 'green' ? 'emerald-500' : hl.color === 'pink' ? 'rose-500' : hl.color === 'blue' ? 'sky-500' : 'purple-500'}`} />
                        {onDeleteHighlight && (
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              onDeleteHighlight(hl.bookId, hl.id);
                            }}
                            className="text-stone-400 hover:text-rose-500 opacity-0 group-hover:opacity-100 transition-opacity p-0.5"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                    <blockquote className="text-[11px] text-stone-700 dark:text-stone-300 italic line-clamp-3 pl-2 border-l border-amber-500/50">
                      “{hl.text}”
                    </blockquote>
                    {hl.note && (
                      <p className="text-[10px] text-amber-700 dark:text-amber-300 mt-1 pl-2 font-medium">
                        Note: {hl.note}
                      </p>
                    )}
                    <span className="text-[10px] text-stone-400 block mt-1.5">
                      {new Date(hl.createdAt).toLocaleDateString()}
                    </span>
                  </div>
                ))
              )}
            </div>
          )}

          {tab === 'bookmarks' && (
            <div className="space-y-2">
              {bookmarks.length === 0 ? (
                <div className="text-center py-10 text-xs text-stone-400">
                  No bookmarks yet. Click the bookmark button in the top toolbar to mark your spot.
                </div>
              ) : (
                bookmarks.map((bm) => (
                  <div
                    key={bm.id}
                    onClick={() => {
                      onSelectBookmark(bm);
                      onClose();
                    }}
                    className="p-3 rounded-xl border border-stone-200 dark:border-stone-800 bg-stone-50/50 dark:bg-stone-800/40 hover:bg-stone-100 dark:hover:bg-stone-800 transition-all cursor-pointer group"
                  >
                    <div className="flex items-center justify-between text-xs font-semibold text-stone-900 dark:text-stone-100">
                      <span>{bm.chapterTitle}</span>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          onDeleteBookmark(bm.id);
                        }}
                        className="text-stone-400 hover:text-rose-500 opacity-0 group-hover:opacity-100 transition-opacity p-0.5"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    {bm.snippet && (
                      <p className="text-[11px] text-stone-500 dark:text-stone-400 italic line-clamp-2 mt-1">
                        "{bm.snippet}"
                      </p>
                    )}
                    <span className="text-[10px] text-stone-400 block mt-1.5">
                      {new Date(bm.createdAt).toLocaleDateString()}
                    </span>
                  </div>
                ))
              )}
            </div>
          )}

          {tab === 'info' && (
            <div className="p-2 space-y-3 text-xs">
              <div>
                <span className="text-[10px] uppercase font-bold text-stone-400 block">Title</span>
                <span className="font-semibold text-stone-900 dark:text-stone-100">{book.title}</span>
              </div>

              <div>
                <span className="text-[10px] uppercase font-bold text-stone-400 block">Author</span>
                <span>{book.author}</span>
              </div>

              {book.genre && (
                <div>
                  <span className="text-[10px] uppercase font-bold text-stone-400 block">Genre</span>
                  <span>{book.genre}</span>
                </div>
              )}

              <div>
                <span className="text-[10px] uppercase font-bold text-stone-400 block">Overview</span>
                <p className="text-stone-600 dark:text-stone-300 leading-relaxed mt-0.5">
                  {book.description}
                </p>
              </div>

              <div className="pt-2 border-t border-stone-200 dark:border-stone-800">
                <span className="text-[10px] uppercase font-bold text-stone-400 block">Statistics</span>
                <div className="flex gap-4 mt-1 text-stone-500">
                  <div>Chapters: {book.chapters.length}</div>
                  <div>Words: ~{book.totalWords.toLocaleString()}</div>
                </div>
              </div>
            </div>
          )}
        </div>
      </motion.div>
    </div>
  );
};
