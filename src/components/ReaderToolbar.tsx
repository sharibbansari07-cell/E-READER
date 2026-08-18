import React from 'react';
import { Book, BookChapter, ReaderSettings } from '../types';
import {
  Menu,
  BookOpen,
  Bookmark as BookmarkIcon,
  Sliders,
  BookMarked,
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  Maximize2,
  Minimize2,
  Sparkles,
  UploadCloud,
  Highlighter,
  Eye,
  EyeOff,
} from 'lucide-react';

interface ReaderToolbarProps {
  book: Book;
  currentChapter: BookChapter;
  chapterIndex: number;
  totalChapters: number;
  onPrevChapter: () => void;
  onNextChapter: () => void;
  progressPercent: number;
  vocabCount: number;
  highlightsCount: number;
  isBookmarked: boolean;
  onToggleBookmark: () => void;
  onOpenToc: () => void;
  onOpenVocab: () => void;
  onOpenHighlights: () => void;
  onOpenSettings: () => void;
  onBackToLibrary: () => void;
  isZenMode?: boolean;
  onToggleZenMode?: () => void;
  settings: ReaderSettings;
}

export const ReaderToolbar: React.FC<ReaderToolbarProps> = ({
  book,
  currentChapter,
  chapterIndex,
  totalChapters,
  onPrevChapter,
  onNextChapter,
  progressPercent,
  vocabCount,
  highlightsCount,
  isBookmarked,
  onToggleBookmark,
  onOpenToc,
  onOpenVocab,
  onOpenHighlights,
  onOpenSettings,
  onBackToLibrary,
  isZenMode,
  onToggleZenMode,
  settings,
}) => {
  const [isFullscreen, setIsFullscreen] = React.useState(false);

  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen().catch(() => {});
      setIsFullscreen(true);
    } else {
      document.exitFullscreen().catch(() => {});
      setIsFullscreen(false);
    }
  };

  return (
    <header
      id="reader-main-toolbar"
      className="sticky top-0 z-30 backdrop-blur-md border-b transition-all duration-300 bg-inherit border-current/10 shadow-xs"
    >
      <div className="max-w-5xl mx-auto px-3 sm:px-4 py-2 flex items-center justify-between gap-2 sm:gap-3">
        {/* Left Section: Back to Library & TOC */}
        <div className="flex items-center gap-1 sm:gap-1.5 flex-shrink-0">
          <button
            id="back-to-library-btn"
            onClick={onBackToLibrary}
            className="flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-xs font-bold bg-amber-500/15 text-amber-700 dark:text-amber-400 hover:bg-amber-500 hover:text-stone-950 transition-all cursor-pointer shadow-xs"
            title="Return to Bookshelf Library"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Library</span>
          </button>

          <button
            id="toc-drawer-btn"
            onClick={onOpenToc}
            className="flex items-center gap-1.5 px-2 py-1.5 rounded-lg text-xs font-semibold hover:bg-black/5 dark:hover:bg-white/10 transition-colors cursor-pointer"
            title="Table of Contents & Bookmarks"
          >
            <Menu className="w-4 h-4" />
            <span className="hidden md:inline">Contents</span>
          </button>
        </div>

        {/* Center Section: Book Title & Chapter Navigation */}
        <div className="flex-1 min-w-0 text-center flex flex-col items-center">
          <div className="flex items-center gap-1.5 max-w-full">
            <button
              onClick={onPrevChapter}
              disabled={chapterIndex === 0}
              className="p-1 rounded-md text-stone-400 hover:text-current disabled:opacity-20 cursor-pointer"
              title="Previous Chapter"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
            </button>

            <span className="font-bold text-xs sm:text-sm truncate max-w-[160px] sm:max-w-xs md:max-w-sm">
              {book.title}
            </span>

            <button
              onClick={onNextChapter}
              disabled={chapterIndex >= totalChapters - 1}
              className="p-1 rounded-md text-stone-400 hover:text-current disabled:opacity-20 cursor-pointer"
              title="Next Chapter"
            >
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="flex items-center gap-2 text-[10px] sm:text-[11px] opacity-70">
            <span className="truncate max-w-[140px] sm:max-w-[220px]">{currentChapter.title}</span>
            <span>·</span>
            <span>{Math.round(progressPercent)}% read</span>
          </div>
        </div>

        {/* Right Section: Tools, Vocabulary, Settings */}
        <div className="flex items-center gap-1 flex-shrink-0">
          {onToggleZenMode && (
            <button
              onClick={onToggleZenMode}
              className={`p-1.5 sm:px-2 sm:py-1.5 rounded-lg transition-colors cursor-pointer flex items-center gap-1 text-xs font-medium ${
                isZenMode ? 'text-amber-500 bg-amber-500/10' : 'hover:bg-black/5 dark:hover:bg-white/10 opacity-80'
              }`}
              title={isZenMode ? 'Exit Immersive Zen Mode' : 'Enter Immersive Zen Mode (Hide all UI)'}
            >
              {isZenMode ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              <span className="hidden lg:inline text-[11px]">Zen</span>
            </button>
          )}

          <button
            id="bookmark-btn"
            onClick={onToggleBookmark}
            className={`p-2 rounded-lg transition-colors cursor-pointer ${
              isBookmarked
                ? 'text-amber-500 bg-amber-500/15'
                : 'hover:bg-black/5 dark:hover:bg-white/10 opacity-75 hover:opacity-100'
            }`}
            title={isBookmarked ? 'Remove Bookmark' : 'Bookmark this section'}
          >
            <BookmarkIcon className="w-4 h-4" />
          </button>

          <button
            id="highlights-vault-btn"
            onClick={onOpenHighlights}
            className="relative flex items-center gap-1 p-2 sm:px-2.5 sm:py-1.5 rounded-lg hover:bg-black/5 dark:hover:bg-white/10 transition-colors cursor-pointer"
            title="Saved Highlights & Quotes Vault"
          >
            <Highlighter className="w-4 h-4 text-amber-500" />
            <span className="hidden sm:inline text-xs font-semibold">Highlights</span>
            {highlightsCount > 0 && (
              <span className="ml-0.5 px-1.5 py-0.2 rounded-full text-[10px] font-bold bg-amber-500 text-stone-950">
                {highlightsCount}
              </span>
            )}
          </button>

          <button
            id="vocabulary-vault-btn"
            onClick={onOpenVocab}
            className="relative flex items-center gap-1 p-2 sm:px-2.5 sm:py-1.5 rounded-lg hover:bg-black/5 dark:hover:bg-white/10 transition-colors cursor-pointer"
            title="Vocabulary Vault & Flashcards"
          >
            <BookMarked className="w-4 h-4 text-amber-500" />
            <span className="hidden sm:inline text-xs font-semibold">Vault</span>
            {vocabCount > 0 && (
              <span className="ml-0.5 px-1.5 py-0.2 rounded-full text-[10px] font-bold bg-amber-500 text-stone-950">
                {vocabCount}
              </span>
            )}
          </button>

          <button
            id="reader-settings-btn"
            onClick={onOpenSettings}
            className="p-2 rounded-lg hover:bg-black/5 dark:hover:bg-white/10 transition-colors cursor-pointer"
            title="Reader Appearance (Font, Size, Theme)"
          >
            <Sliders className="w-4 h-4" />
          </button>

          <button
            onClick={toggleFullscreen}
            className="hidden sm:flex p-2 rounded-lg hover:bg-black/5 dark:hover:bg-white/10 transition-colors cursor-pointer opacity-70 hover:opacity-100"
            title={isFullscreen ? 'Exit Fullscreen' : 'Fullscreen'}
          >
            {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {/* Mini Progress Bar */}
      <div className="w-full h-0.5 bg-black/5 dark:bg-white/5">
        <div
          className="h-full bg-amber-500 transition-all duration-300"
          style={{ width: `${Math.min(100, Math.max(0, progressPercent))}%` }}
        />
      </div>
    </header>
  );
};
