import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import {
  Book,
  BookChapter,
  ContextLookupResult,
  ReaderSettings,
  Bookmark,
  SavedHighlight,
  HighlightColor,
  TextToken,
  TokenizedParagraph,
} from './types';
import { SAMPLE_BOOKS } from './services/sampleBooks';
import { tokenizeChapter } from './utils/tokenizer';
import { StorageService } from './services/storage';
import { InteractiveTextRenderer } from './components/InteractiveTextRenderer';
import { ContextModal } from './components/ContextModal';
import { ReaderToolbar } from './components/ReaderToolbar';
import { ReaderSettingsModal } from './components/ReaderSettingsModal';
import { VocabularyNotebook } from './components/VocabularyNotebook';
import { HighlightsNotebook } from './components/HighlightsNotebook';
import { TocDrawer } from './components/TocDrawer';
import { BookLibraryModal } from './components/BookLibraryModal';
import { LibraryHome } from './components/LibraryHome';
import {
  Sparkles,
  ChevronLeft,
  ChevronRight,
  BookOpen,
  Bookmark as BookmarkIcon,
  HelpCircle,
  ArrowLeft,
  Eye,
  EyeOff,
  Sliders,
  Menu,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';

export default function App() {
  // Navigation & View Mode: 'library' (Front Bookshelf Interface) vs 'reader' (Active Book Reading Canvas)
  const [viewMode, setViewMode] = useState<'library' | 'reader'>('library');

  // Books & Navigation State
  const [currentBook, setCurrentBook] = useState<Book>(SAMPLE_BOOKS[0]);
  const [customBooks, setCustomBooks] = useState<Book[]>([]);
  const [currentChapterIndex, setCurrentChapterIndex] = useState(0);

  // Distraction-Free Immersive Mode for Mobile / Android & Clean Reading
  // When false: hides top toolbar and bottom controls so screen is PURE book page
  const [showReaderChrome, setShowReaderChrome] = useState(true);
  const [hasTappedPromptDismissed, setHasTappedPromptDismissed] = useState(false);

  // Reader Settings State
  const [settings, setSettings] = useState<ReaderSettings>(() => StorageService.getSettings());

  // Context Inspector State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [lookupData, setLookupData] = useState<ContextLookupResult | null>(null);
  const [isLoadingLookup, setIsLoadingLookup] = useState(false);
  const [targetRect, setTargetRect] = useState<DOMRect | null>(null);
  const [activeTokenId, setActiveTokenId] = useState<string | null>(null);

  // Saved Vocabulary, Highlights & Bookmarks State
  const [vocabulary, setVocabulary] = useState<ContextLookupResult[]>([]);
  const [bookmarks, setBookmarks] = useState<Bookmark[]>([]);
  const [highlights, setHighlights] = useState<SavedHighlight[]>([]);
  const [scrollProgress, setScrollProgress] = useState(0);

  // Pagination for Paginated Reading Mode
  const [pageIndex, setPageIndex] = useState(0);
  const PARAGRAPHS_PER_PAGE = 4;

  // Drawers & Modals
  const [isTocOpen, setIsTocOpen] = useState(false);
  const [isVocabOpen, setIsVocabOpen] = useState(false);
  const [isHighlightsOpen, setIsHighlightsOpen] = useState(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [isLibraryModalOpen, setIsLibraryModalOpen] = useState(false);

  const mainScrollRef = useRef<HTMLDivElement>(null);
  const scrollTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const pendingScrollRestoreRef = useRef<{
    bookId: string;
    chapterId: string;
    scrollTop?: number;
    scrollPercentage?: number;
    pageIndex?: number;
  } | null>(null);

  // Load custom books, vocabulary, bookmarks, highlights on mount
  useEffect(() => {
    async function initData() {
      const savedCustom = await StorageService.getCustomBooks();
      setCustomBooks(savedCustom);

      const savedVocab = await StorageService.getVocabulary();
      setVocabulary(savedVocab);

      const savedBm = StorageService.getBookmarks(currentBook.id);
      setBookmarks(savedBm);

      const allHl = StorageService.getAllHighlights();
      setHighlights(allHl);

      // Restore saved progress for default book
      const progress = StorageService.getProgress(currentBook.id);
      if (progress) {
        const foundChIndex = currentBook.chapters.findIndex((c) => c.id === progress.currentChapterId);
        if (foundChIndex !== -1) {
          setCurrentChapterIndex(foundChIndex);
        }
        if (typeof progress.currentPageIndex === 'number') {
          setPageIndex(progress.currentPageIndex);
        }
        pendingScrollRestoreRef.current = {
          bookId: currentBook.id,
          chapterId: progress.currentChapterId,
          scrollTop: progress.scrollTop,
          scrollPercentage: progress.scrollPercentage,
          pageIndex: progress.currentPageIndex ?? 0,
        };
      }
    }
    initData();
  }, [currentBook.id]);

  const currentChapter: BookChapter = currentBook.chapters[currentChapterIndex] || currentBook.chapters[0];

  // Restore exact scroll position or page when reader view opens or chapter changes
  useEffect(() => {
    if (viewMode !== 'reader') return;

    const target = pendingScrollRestoreRef.current;
    if (target && target.bookId === currentBook.id && target.chapterId === currentChapter.id) {
      const timer = setTimeout(() => {
        if (mainScrollRef.current) {
          if (settings.readingMode === 'paginated') {
            if (typeof target.pageIndex === 'number') {
              setPageIndex(target.pageIndex);
            }
            mainScrollRef.current.scrollTo({ top: 0, behavior: 'instant' });
          } else {
            if (typeof target.scrollTop === 'number' && target.scrollTop > 0) {
              mainScrollRef.current.scrollTop = target.scrollTop;
            } else if (typeof target.scrollPercentage === 'number' && target.scrollPercentage > 0) {
              const maxScroll = mainScrollRef.current.scrollHeight - mainScrollRef.current.clientHeight;
              if (maxScroll > 0) {
                mainScrollRef.current.scrollTop = (target.scrollPercentage / 100) * maxScroll;
              }
            }
          }
        }
        pendingScrollRestoreRef.current = null;
      }, 60);

      return () => clearTimeout(timer);
    }
  }, [viewMode, currentBook.id, currentChapter.id, settings.readingMode]);

  // Persist Settings
  const handleUpdateSettings = (newSettings: Partial<ReaderSettings>) => {
    setSettings((prev) => {
      const updated = { ...prev, ...newSettings };
      StorageService.saveSettings(updated);
      return updated;
    });
  };

  // Tokenize chapter paragraphs
  const tokenizedParagraphs = useMemo(() => {
    return tokenizeChapter(currentChapter?.content || '');
  }, [currentChapter?.content]);

  // Set of saved words for in-text highlight styling
  const savedWordsMap = useMemo(() => {
    const set = new Set<string>();
    vocabulary.forEach((v) => {
      if (v.normalizedTerm) set.add(v.normalizedTerm.toLowerCase());
      if (v.term) set.add(v.term.toLowerCase());
    });
    return set;
  }, [vocabulary]);

  // Handle Token Click (Word)
  const handleTokenClick = useCallback(
    async (token: TextToken, sentenceContext: string, paragraphText: string, elementRect?: DOMRect) => {
      setActiveTokenId(token.id);
      if (elementRect) setTargetRect(elementRect);

      const term = token.cleanWord || token.text;

      // 1. Check local IndexedDB cache first
      const cached = await StorageService.getCachedLookup(term);
      if (cached) {
        setLookupData(cached);
        setIsModalOpen(true);
        return;
      }

      // 2. Fetch from Gemini API endpoint
      setIsLoadingLookup(true);
      setIsModalOpen(true);

      try {
        const res = await fetch('/api/context/lookup', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            term,
            sentenceContext,
            paragraphContext: paragraphText,
            bookTitle: currentBook.title,
            bookAuthor: currentBook.author,
          }),
        });

        if (!res.ok) {
          throw new Error(`Lookup failed with status ${res.status}`);
        }

        const data: ContextLookupResult = await res.json();
        setLookupData(data);
        await StorageService.saveLookup(data);
      } catch (err: any) {
        console.error('Error looking up token:', err);
        // Fallback result if offline or network error
        const fallback: ContextLookupResult = {
          id: `lookup_${Date.now()}`,
          term,
          normalizedTerm: term,
          type: 'difficult_word',
          entityType: 'none',
          phonetic: `/${term.toLowerCase()}/`,
          partOfSpeech: 'word',
          simpleDefinition: `Definition of "${term}" within the context of "${currentBook.title}".`,
          contextualUsage: `Used in the sentence: "${sentenceContext}"`,
          deepEtymologyOrFact: 'Literary term used in the text.',
          imageQuery: term,
          quickActionChips: ['Easy Meaning', 'In-Context Usage'],
          synonyms: [],
          sentenceContext,
          bookTitle: currentBook.title,
          timestamp: Date.now(),
        };
        setLookupData(fallback);
      } finally {
        setIsLoadingLookup(false);
      }
    },
    [currentBook.title, currentBook.author]
  );

  // Handle Multi-word Phrase Selection
  const handlePhraseSelect = useCallback(
    async (phrase: string, sentenceContext: string, paragraphText: string, elementRect?: DOMRect) => {
      setActiveTokenId(null);
      if (elementRect) setTargetRect(elementRect);

      setIsLoadingLookup(true);
      setIsModalOpen(true);

      try {
        const res = await fetch('/api/context/lookup', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            term: phrase,
            sentenceContext,
            paragraphContext: paragraphText,
            bookTitle: currentBook.title,
            bookAuthor: currentBook.author,
          }),
        });

        if (!res.ok) throw new Error('Failed to lookup phrase');
        const data: ContextLookupResult = await res.json();
        setLookupData(data);
        await StorageService.saveLookup(data);
      } catch (err) {
        const fallback: ContextLookupResult = {
          id: `phrase_${Date.now()}`,
          term: phrase,
          normalizedTerm: phrase,
          type: 'named_entity',
          entityType: 'concept',
          phonetic: '',
          partOfSpeech: 'phrase',
          simpleDefinition: `Contextual explanation for "${phrase}".`,
          contextualUsage: `Appears in passage: "${sentenceContext}"`,
          deepEtymologyOrFact: 'Historical / literary phrase selected by reader.',
          imageQuery: phrase,
          quickActionChips: ['Easy Meaning', 'Visual Card'],
          synonyms: [],
          sentenceContext,
          bookTitle: currentBook.title,
          timestamp: Date.now(),
        };
        setLookupData(fallback);
      } finally {
        setIsLoadingLookup(false);
      }
    },
    [currentBook.title, currentBook.author]
  );

  // Toggle Vocabulary Save
  const handleToggleSaveVocab = async (lookup: ContextLookupResult) => {
    const isSaved = vocabulary.some((v) => v.id === lookup.id || v.term === lookup.term);
    if (isSaved) {
      await StorageService.removeFromVocabulary(lookup.id);
      setVocabulary((prev) => prev.filter((v) => v.id !== lookup.id && v.term !== lookup.term));
    } else {
      await StorageService.saveToVocabulary(lookup);
      setVocabulary((prev) => [lookup, ...prev]);
    }
  };

  const isCurrentLookupSaved = useMemo(() => {
    if (!lookupData) return false;
    return vocabulary.some((v) => v.id === lookupData.id || v.term === lookupData.term);
  }, [lookupData, vocabulary]);

  // Highlights & Quotes Operations
  const handleSaveHighlight = (text: string, color: HighlightColor = 'yellow') => {
    const newHl: SavedHighlight = {
      id: `hl_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      bookId: currentBook.id,
      bookTitle: currentBook.title,
      chapterId: currentChapter.id,
      chapterTitle: currentChapter.title,
      text,
      color,
      createdAt: Date.now(),
    };
    StorageService.saveHighlight(newHl);
    setHighlights(StorageService.getAllHighlights());
  };

  const handleDeleteHighlight = (bookId: string, highlightId: string) => {
    StorageService.removeHighlight(bookId, highlightId);
    setHighlights(StorageService.getAllHighlights());
  };

  const handleUpdateHighlightNote = (bookId: string, highlightId: string, note: string) => {
    StorageService.updateHighlightNote(bookId, highlightId, note);
    setHighlights(StorageService.getAllHighlights());
  };

  const handleJumpToHighlight = (hl: SavedHighlight) => {
    const bookToOpen =
      SAMPLE_BOOKS.find((b) => b.id === hl.bookId) ||
      customBooks.find((b) => b.id === hl.bookId) ||
      currentBook;

    if (bookToOpen.id !== currentBook.id) {
      setCurrentBook(bookToOpen);
    }

    const chIdx = bookToOpen.chapters.findIndex((c) => c.id === hl.chapterId);
    if (chIdx !== -1) {
      setCurrentChapterIndex(chIdx);
      setPageIndex(0);
      setViewMode('reader');
    }

    setIsHighlightsOpen(false);
    setIsTocOpen(false);
  };

  // Chapter Navigation
  const handlePrevChapter = () => {
    if (currentChapterIndex > 0) {
      const nextIdx = currentChapterIndex - 1;
      const nextChapter = currentBook.chapters[nextIdx];
      setCurrentChapterIndex(nextIdx);
      setPageIndex(0);
      mainScrollRef.current?.scrollTo({ top: 0, behavior: 'instant' });
      StorageService.saveProgress({
        bookId: currentBook.id,
        currentChapterId: nextChapter.id,
        scrollPercentage: 0,
        scrollTop: 0,
        currentPageIndex: 0,
        lastReadTimestamp: Date.now(),
      });
    }
  };

  const handleNextChapter = () => {
    if (currentChapterIndex < currentBook.chapters.length - 1) {
      const nextIdx = currentChapterIndex + 1;
      const nextChapter = currentBook.chapters[nextIdx];
      setCurrentChapterIndex(nextIdx);
      setPageIndex(0);
      mainScrollRef.current?.scrollTo({ top: 0, behavior: 'instant' });
      StorageService.saveProgress({
        bookId: currentBook.id,
        currentChapterId: nextChapter.id,
        scrollPercentage: 0,
        scrollTop: 0,
        currentPageIndex: 0,
        lastReadTimestamp: Date.now(),
      });
    }
  };

  // Bookmark Toggle
  const isCurrentChapterBookmarked = useMemo(() => {
    return bookmarks.some((b) => b.chapterId === currentChapter.id);
  }, [bookmarks, currentChapter.id]);

  const handleToggleBookmark = () => {
    if (isCurrentChapterBookmarked) {
      const found = bookmarks.find((b) => b.chapterId === currentChapter.id);
      if (found) {
        StorageService.removeBookmark(currentBook.id, found.id);
        setBookmarks((prev) => prev.filter((b) => b.id !== found.id));
      }
    } else {
      const newBm: Bookmark = {
        id: `bm_${Date.now()}`,
        bookId: currentBook.id,
        chapterId: currentChapter.id,
        chapterTitle: currentChapter.title,
        createdAt: Date.now(),
        snippet: currentChapter.content.substring(0, 100) + '...',
        percentage: ((currentChapterIndex + 1) / Math.max(1, currentBook.chapters.length)) * 100,
      };
      StorageService.saveBookmark(newBm);
      setBookmarks((prev) => [newBm, ...prev]);
    }
  };

  // Scroll tracking with auto-save
  const handleScroll = (e: React.UIEvent<HTMLDivElement>) => {
    const el = e.currentTarget;
    const maxScroll = el.scrollHeight - el.clientHeight;
    const progress = maxScroll > 0 ? (el.scrollTop / maxScroll) * 100 : 0;
    const clamped = Math.min(100, Math.max(0, progress));
    setScrollProgress(clamped);

    if (scrollTimeoutRef.current) {
      clearTimeout(scrollTimeoutRef.current);
    }

    scrollTimeoutRef.current = setTimeout(() => {
      StorageService.saveProgress({
        bookId: currentBook.id,
        currentChapterId: currentChapter.id,
        scrollPercentage: clamped,
        scrollTop: el.scrollTop,
        currentPageIndex: pageIndex,
        lastReadTimestamp: Date.now(),
      });
    }, 150);
  };

  // Pagination Change with immediate progress saving
  const handlePageChange = (newPageIndex: number) => {
    setPageIndex(newPageIndex);
    mainScrollRef.current?.scrollTo({ top: 0, behavior: 'instant' });
    StorageService.saveProgress({
      bookId: currentBook.id,
      currentChapterId: currentChapter.id,
      scrollPercentage: ((newPageIndex + 1) / Math.max(1, totalPages)) * 100,
      scrollTop: 0,
      currentPageIndex: newPageIndex,
      lastReadTimestamp: Date.now(),
    });
  };

  // Filter current book's highlights
  const currentBookHighlights = useMemo(() => {
    return highlights.filter((h) => h.bookId === currentBook.id);
  }, [highlights, currentBook.id]);

  const currentChapterHighlights = useMemo(() => {
    return highlights.filter((h) => h.bookId === currentBook.id && h.chapterId === currentChapter.id);
  }, [highlights, currentBook.id, currentChapter.id]);

  // Handle Book Selection from Library - Resumes exact chapter, page, and scroll position
  const handleSelectBook = (book: Book) => {
    setCurrentBook(book);
    const progress = StorageService.getProgress(book.id);
    if (progress) {
      const idx = book.chapters.findIndex((c) => c.id === progress.currentChapterId);
      const targetChapterIdx = idx >= 0 ? idx : 0;
      setCurrentChapterIndex(targetChapterIdx);
      const targetPageIdx = progress.currentPageIndex ?? 0;
      setPageIndex(targetPageIdx);

      // Queue scroll / page restoration
      pendingScrollRestoreRef.current = {
        bookId: book.id,
        chapterId: book.chapters[targetChapterIdx]?.id || progress.currentChapterId,
        scrollTop: progress.scrollTop,
        scrollPercentage: progress.scrollPercentage,
        pageIndex: targetPageIdx,
      };
    } else {
      setCurrentChapterIndex(0);
      setPageIndex(0);
      pendingScrollRestoreRef.current = null;
      mainScrollRef.current?.scrollTo({ top: 0, behavior: 'instant' });
    }

    setViewMode('reader');
  };

  const totalPages = Math.ceil(tokenizedParagraphs.length / PARAGRAPHS_PER_PAGE);

  // Advance one page/screen forward
  const handleTurnPageForward = useCallback(() => {
    if (settings.readingMode === 'paginated') {
      if (pageIndex < totalPages - 1) {
        handlePageChange(pageIndex + 1);
      } else if (currentChapterIndex < currentBook.chapters.length - 1) {
        handleNextChapter();
      }
    } else {
      mainScrollRef.current?.scrollBy({
        top: Math.max(200, window.innerHeight * 0.75),
        behavior: 'smooth',
      });
    }
  }, [settings.readingMode, pageIndex, totalPages, currentChapterIndex, currentBook.chapters.length, handlePageChange, handleNextChapter]);

  // Turn one page/screen backward
  const handleTurnPageBackward = useCallback(() => {
    if (settings.readingMode === 'paginated') {
      if (pageIndex > 0) {
        handlePageChange(pageIndex - 1);
      } else if (currentChapterIndex > 0) {
        handlePrevChapter();
      }
    } else {
      mainScrollRef.current?.scrollBy({
        top: -Math.max(200, window.innerHeight * 0.75),
        behavior: 'smooth',
      });
    }
  }, [settings.readingMode, pageIndex, currentChapterIndex, handlePageChange, handlePrevChapter]);

  // Screen Click/Tap Handler with 3-Zone Architecture (Left = Back, Center = Options, Right = Forward)
  const handlePageScreenTap = (e: React.MouseEvent) => {
    // Ignore clicks on buttons, links, inputs, tokens, or modal dialogs
    const target = e.target as HTMLElement;
    if (
      target.closest('button') ||
      target.closest('a') ||
      target.closest('input') ||
      target.closest('.interactive-token') ||
      target.closest('.modal-content') ||
      target.closest('[role="dialog"]')
    ) {
      return;
    }

    const clickX = e.clientX;
    const windowWidth = window.innerWidth;
    const ratio = clickX / windowWidth;

    if (ratio < 0.32) {
      // LEFT SIDE -> TURN BACK
      handleTurnPageBackward();
    } else if (ratio > 0.68) {
      // RIGHT SIDE -> TURN AHEAD / NEXT PAGE
      handleTurnPageForward();
    } else {
      // CENTER ZONE -> TOGGLE READER OPTIONS / ZEN MODE
      setShowReaderChrome((prev) => !prev);
      setHasTappedPromptDismissed(true);
    }
  };

  // Keyboard navigation support (ArrowLeft, ArrowRight, PageUp, PageDown, Space)
  useEffect(() => {
    if (viewMode !== 'reader') return;

    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement;
      if (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || isModalOpen || isTocOpen || isVocabOpen || isHighlightsOpen || isSettingsOpen) {
        return;
      }

      if (e.key === 'ArrowRight' || e.key === 'PageDown' || (e.key === ' ' && !e.shiftKey)) {
        e.preventDefault();
        handleTurnPageForward();
      } else if (e.key === 'ArrowLeft' || e.key === 'PageUp' || (e.key === ' ' && e.shiftKey)) {
        e.preventDefault();
        handleTurnPageBackward();
      } else if (e.key === 'Escape') {
        setShowReaderChrome((prev) => !prev);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [viewMode, handleTurnPageForward, handleTurnPageBackward, isModalOpen, isTocOpen, isVocabOpen, isHighlightsOpen, isSettingsOpen]);

  // Get theme styles
  const getThemeStyles = () => {
    switch (settings.theme) {
      case 'sepia':
        return {
          wrapper: 'bg-[#fbf0d9] text-[#3e2e1e]',
          card: 'bg-[#f5e7cc] border-[#e6d5b8]',
          accent: 'text-[#8c5e2d]',
        };
      case 'slate':
        return {
          wrapper: 'bg-[#1e293b] text-[#e2e8f0]',
          card: 'bg-[#0f172a] border-[#334155]',
          accent: 'text-sky-400',
        };
      case 'forest':
        return {
          wrapper: 'bg-[#182820] text-[#e0ede5]',
          card: 'bg-[#0f1b15] border-[#294235]',
          accent: 'text-emerald-400',
        };
      case 'navy':
        return {
          wrapper: 'bg-[#0b1329] text-[#e2e8f0]',
          card: 'bg-[#070b18] border-[#1e293b]',
          accent: 'text-indigo-400',
        };
      case 'oled':
        return {
          wrapper: 'bg-black text-[#e5e5e5]',
          card: 'bg-[#111111] border-[#222222]',
          accent: 'text-amber-400',
        };
      case 'light':
      default:
        return {
          wrapper: 'bg-[#faf8f5] text-[#1c1917]',
          card: 'bg-white border-stone-200',
          accent: 'text-amber-600',
        };
    }
  };

  const themeStyles = getThemeStyles();

  // Margin width constraints
  const getMarginClass = () => {
    switch (settings.marginWidth) {
      case 'compact':
        return 'max-w-4xl px-4 md:px-8';
      case 'wide':
        return 'max-w-2xl px-6 md:px-12';
      case 'normal':
      default:
        return 'max-w-3xl px-5 md:px-10';
    }
  };

  // Paginated slices
  const paginatedParagraphs = useMemo(() => {
    if (settings.readingMode !== 'paginated') return tokenizedParagraphs;
    const start = pageIndex * PARAGRAPHS_PER_PAGE;
    return tokenizedParagraphs.slice(start, start + PARAGRAPHS_PER_PAGE);
  }, [tokenizedParagraphs, settings.readingMode, pageIndex]);

  const allBooksList = [...SAMPLE_BOOKS, ...customBooks];

  // ==========================================
  // VIEW 1: FRONT LIBRARY INTERFACE (Bookshelf)
  // ==========================================
  if (viewMode === 'library') {
    return (
      <div className="min-h-screen flex flex-col">
        <LibraryHome
          books={allBooksList}
          currentBookId={currentBook.id}
          onSelectBook={handleSelectBook}
          customBooks={customBooks}
          onAddCustomBook={async (book) => {
            await StorageService.saveCustomBook(book);
            setCustomBooks((prev) => [book, ...prev]);
          }}
          onDeleteCustomBook={async (bookId) => {
            await StorageService.deleteCustomBook(bookId);
            setCustomBooks((prev) => prev.filter((b) => b.id !== bookId));
          }}
          highlights={highlights}
          vocabulary={vocabulary}
          onOpenVocab={() => setIsVocabOpen(true)}
          onOpenHighlights={() => setIsHighlightsOpen(true)}
          onOpenSettings={() => setIsSettingsOpen(true)}
          settings={settings}
        />

        {/* Vocabulary Notebook Modal */}
        <VocabularyNotebook
          isOpen={isVocabOpen}
          onClose={() => setIsVocabOpen(false)}
          onSelectLookup={(item) => {
            setLookupData(item);
            setIsModalOpen(true);
          }}
        />

        {/* Highlights Notebook Modal */}
        <HighlightsNotebook
          isOpen={isHighlightsOpen}
          onClose={() => setIsHighlightsOpen(false)}
          highlights={highlights}
          currentBook={currentBook}
          onJumpToHighlight={handleJumpToHighlight}
          onDeleteHighlight={handleDeleteHighlight}
          onUpdateNote={handleUpdateHighlightNote}
        />

        {/* Reader Settings Modal */}
        <ReaderSettingsModal
          isOpen={isSettingsOpen}
          onClose={() => setIsSettingsOpen(false)}
          settings={settings}
          onUpdateSettings={handleUpdateSettings}
        />

        {/* Context Modal if word clicked in vocab */}
        <ContextModal
          isOpen={isModalOpen}
          onClose={() => {
            setIsModalOpen(false);
            setActiveTokenId(null);
          }}
          lookupData={lookupData}
          isLoading={isLoadingLookup}
          targetRect={targetRect}
          isSavedInVocab={isCurrentLookupSaved}
          onToggleSaveVocab={handleToggleSaveVocab}
          onSaveHighlight={(text, color) => handleSaveHighlight(text, color || 'yellow')}
          bookTitle={currentBook.title}
          bookAuthor={currentBook.author}
        />
      </div>
    );
  }

  // ==========================================
  // VIEW 2: IMMERSIVE BOOK READING CANVAS
  // ==========================================
  return (
    <div
      id="context-reader-app-root"
      onClick={handlePageScreenTap}
      className={`min-h-screen flex flex-col transition-colors duration-200 relative select-text ${themeStyles.wrapper} ${
        ['slate', 'forest', 'navy', 'oled'].includes(settings.theme) ? 'dark' : ''
      }`}
    >
      {/* Top Reading Toolbar (Fades / Slides on Tap in Immersive Mode) */}
      <AnimatePresence>
        {showReaderChrome && (
          <motion.div
            initial={{ y: -60, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: -60, opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="sticky top-0 z-40"
          >
            <ReaderToolbar
              book={currentBook}
              currentChapter={currentChapter}
              chapterIndex={currentChapterIndex}
              totalChapters={currentBook.chapters.length}
              onPrevChapter={handlePrevChapter}
              onNextChapter={handleNextChapter}
              progressPercent={
                settings.readingMode === 'paginated'
                  ? ((pageIndex + 1) / Math.max(1, totalPages)) * 100
                  : scrollProgress
              }
              vocabCount={vocabulary.length}
              highlightsCount={currentBookHighlights.length}
              isBookmarked={isCurrentChapterBookmarked}
              onToggleBookmark={handleToggleBookmark}
              onOpenToc={() => setIsTocOpen(true)}
              onOpenVocab={() => setIsVocabOpen(true)}
              onOpenHighlights={() => setIsHighlightsOpen(true)}
              onOpenSettings={() => setIsSettingsOpen(true)}
              onBackToLibrary={() => setViewMode('library')}
              isZenMode={!showReaderChrome}
              onToggleZenMode={() => setShowReaderChrome(false)}
              settings={settings}
            />
          </motion.div>
        )}
      </AnimatePresence>

      {/* Floating subtle trigger button when chrome is hidden */}
      {!showReaderChrome && (
        <div className="fixed top-3 right-3 z-30 flex items-center gap-2">
          <button
            id="zen-restore-chrome-btn"
            onClick={(e) => {
              e.stopPropagation();
              setShowReaderChrome(true);
            }}
            className="p-2 rounded-xl bg-black/40 dark:bg-white/20 hover:bg-black/60 dark:hover:bg-white/30 text-white backdrop-blur-md shadow-md transition-all cursor-pointer opacity-40 hover:opacity-100"
            title="Show toolbar options (Or tap anywhere on the page)"
          >
            <Menu className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Floating Side Edge Page Turn Buttons (Desktop/Tablet) */}
      <div className="fixed inset-y-0 left-0 w-16 hidden md:flex items-center justify-start pl-2 pointer-events-none z-20">
        <button
          onClick={(e) => {
            e.stopPropagation();
            handleTurnPageBackward();
          }}
          className="pointer-events-auto p-3 rounded-full bg-black/10 dark:bg-white/10 hover:bg-amber-500 hover:text-stone-950 text-current backdrop-blur-xs opacity-0 hover:opacity-100 focus:opacity-100 transition-all shadow-md cursor-pointer group"
          title="Click left side to turn page backward (or press Left Arrow)"
        >
          <ChevronLeft className="w-5 h-5 group-hover:-translate-x-0.5 transition-transform" />
        </button>
      </div>

      <div className="fixed inset-y-0 right-0 w-16 hidden md:flex items-center justify-end pr-2 pointer-events-none z-20">
        <button
          onClick={(e) => {
            e.stopPropagation();
            handleTurnPageForward();
          }}
          className="pointer-events-auto p-3 rounded-full bg-black/10 dark:bg-white/10 hover:bg-amber-500 hover:text-stone-950 text-current backdrop-blur-xs opacity-0 hover:opacity-100 focus:opacity-100 transition-all shadow-md cursor-pointer group"
          title="Click right side to turn page forward (or press Right Arrow)"
        >
          <ChevronRight className="w-5 h-5 group-hover:translate-x-0.5 transition-transform" />
        </button>
      </div>

      {/* Main Reading Canvas */}
      <main
        ref={mainScrollRef}
        onScroll={handleScroll}
        className="flex-1 overflow-y-auto overflow-x-hidden flex flex-col items-center py-6 sm:py-10 cursor-default"
      >
        <div className={`w-full ${getMarginClass()} transition-all duration-200`}>
          {/* Chapter Title & Header */}
          <div className="mb-8 text-center border-b pb-5 border-current/10">
            <span className="text-[11px] font-bold uppercase tracking-widest opacity-60 block mb-1">
              {currentBook.title} · Chapter {currentChapterIndex + 1}
            </span>
            <h1 className="text-2xl sm:text-3xl font-serif font-bold tracking-tight mb-2">
              {currentChapter.title}
            </h1>
            <p className="text-xs opacity-60">By {currentBook.author}</p>
          </div>

          {/* Interactive Tokenized Text Renderer */}
          <InteractiveTextRenderer
            paragraphs={paginatedParagraphs}
            settings={settings}
            activeTokenId={activeTokenId}
            savedWordsMap={savedWordsMap}
            highlights={currentChapterHighlights}
            onSaveHighlight={handleSaveHighlight}
            onDeleteHighlight={(id) => handleDeleteHighlight(currentBook.id, id)}
            onTokenClick={handleTokenClick}
            onPhraseSelect={handlePhraseSelect}
          />

          {/* Pagination Controls in Paginated Mode */}
          {settings.readingMode === 'paginated' && (
            <div className="mt-8 pt-6 border-t border-current/10 flex items-center justify-between">
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  if (pageIndex > 0) {
                    handlePageChange(pageIndex - 1);
                  }
                }}
                disabled={pageIndex === 0}
                className="flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold bg-black/5 dark:bg-white/10 hover:bg-black/10 dark:hover:bg-white/20 disabled:opacity-30 cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" /> Previous Page
              </button>

              <span className="text-xs opacity-70 font-mono">
                Page {pageIndex + 1} of {totalPages}
              </span>

              <button
                onClick={(e) => {
                  e.stopPropagation();
                  if (pageIndex < totalPages - 1) {
                    handlePageChange(pageIndex + 1);
                  }
                }}
                disabled={pageIndex >= totalPages - 1}
                className="flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold bg-black/5 dark:bg-white/10 hover:bg-black/10 dark:hover:bg-white/20 disabled:opacity-30 cursor-pointer"
              >
                Next Page <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          )}

          {/* Chapter Footer Navigation */}
          <div className="mt-14 pt-8 border-t border-current/10 flex items-center justify-between gap-4">
            <button
              onClick={(e) => {
                e.stopPropagation();
                handlePrevChapter();
              }}
              disabled={currentChapterIndex === 0}
              className="flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold bg-black/5 dark:bg-white/10 hover:bg-black/10 dark:hover:bg-white/20 disabled:opacity-30 cursor-pointer transition-all"
            >
              <ChevronLeft className="w-4 h-4" />
              <span>Previous Chapter</span>
            </button>

            <div className="text-center text-xs opacity-60">
              Chapter {currentChapterIndex + 1} of {currentBook.chapters.length}
            </div>

            <button
              onClick={(e) => {
                e.stopPropagation();
                handleNextChapter();
              }}
              disabled={currentChapterIndex >= currentBook.chapters.length - 1}
              className="flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold bg-black/5 dark:bg-white/10 hover:bg-black/10 dark:hover:bg-white/20 disabled:opacity-30 cursor-pointer transition-all"
            >
              <span>Next Chapter</span>
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          {/* Context Reading Tip Banner */}
          <div className="mt-12 p-3.5 rounded-xl border border-current/10 bg-black/3 dark:bg-white/3 flex items-center justify-between gap-3 text-xs opacity-75">
            <div className="flex items-center gap-2.5">
              <Sparkles className="w-4 h-4 text-amber-500 flex-shrink-0" />
              <p>
                <strong>Tap Zones:</strong> Tap <strong>Left side</strong> to turn back · Tap <strong>Right side</strong> to turn ahead · Tap <strong>Center</strong> for options · Or use <kbd className="px-1.5 py-0.5 rounded bg-black/10 dark:bg-white/10 font-mono text-[10px]">←</kbd> <kbd className="px-1.5 py-0.5 rounded bg-black/10 dark:bg-white/10 font-mono text-[10px]">→</kbd> keys.
              </p>
            </div>
            <button
              onClick={(e) => {
                e.stopPropagation();
                setViewMode('library');
              }}
              className="flex items-center gap-1 text-[11px] font-bold text-amber-600 dark:text-amber-400 hover:underline flex-shrink-0 cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Library</span>
            </button>
          </div>
        </div>
      </main>

      {/* Hairline Reading Progress Bar at the very bottom edge */}
      <div className="fixed bottom-0 inset-x-0 h-1 bg-black/5 dark:bg-white/5 z-30 pointer-events-none">
        <div
          className="h-full bg-amber-500/80 transition-all duration-200"
          style={{
            width: `${
              settings.readingMode === 'paginated'
                ? ((pageIndex + 1) / Math.max(1, totalPages)) * 100
                : scrollProgress
            }%`,
          }}
        />
      </div>

      {/* Smart Context Popover & Bottom Sheet Modal */}
      <ContextModal
        isOpen={isModalOpen}
        onClose={() => {
          setIsModalOpen(false);
          setActiveTokenId(null);
        }}
        lookupData={lookupData}
        isLoading={isLoadingLookup}
        targetRect={targetRect}
        isSavedInVocab={isCurrentLookupSaved}
        onToggleSaveVocab={handleToggleSaveVocab}
        onSaveHighlight={(text, color) => handleSaveHighlight(text, color || 'yellow')}
        bookTitle={currentBook.title}
        bookAuthor={currentBook.author}
      />

      {/* Vocabulary Notebook Drawer/Modal */}
      <VocabularyNotebook
        isOpen={isVocabOpen}
        onClose={() => setIsVocabOpen(false)}
        onSelectLookup={(item) => {
          setLookupData(item);
          setIsModalOpen(true);
        }}
      />

      {/* Highlights & Quotes Notebook Vault */}
      <HighlightsNotebook
        isOpen={isHighlightsOpen}
        onClose={() => setIsHighlightsOpen(false)}
        highlights={highlights}
        currentBook={currentBook}
        onJumpToHighlight={handleJumpToHighlight}
        onDeleteHighlight={handleDeleteHighlight}
        onUpdateNote={handleUpdateHighlightNote}
      />

      {/* Reader Settings & Appearance Modal */}
      <ReaderSettingsModal
        isOpen={isSettingsOpen}
        onClose={() => setIsSettingsOpen(false)}
        settings={settings}
        onUpdateSettings={handleUpdateSettings}
      />

      {/* Table of Contents Drawer */}
      <TocDrawer
        isOpen={isTocOpen}
        onClose={() => setIsTocOpen(false)}
        book={currentBook}
        currentChapterId={currentChapter.id}
        onSelectChapter={(chapterId) => {
          const idx = currentBook.chapters.findIndex((c) => c.id === chapterId);
          if (idx !== -1) {
            const nextChapter = currentBook.chapters[idx];
            setCurrentChapterIndex(idx);
            setPageIndex(0);
            mainScrollRef.current?.scrollTo({ top: 0, behavior: 'instant' });
            StorageService.saveProgress({
              bookId: currentBook.id,
              currentChapterId: nextChapter.id,
              scrollPercentage: 0,
              scrollTop: 0,
              currentPageIndex: 0,
              lastReadTimestamp: Date.now(),
            });
          }
        }}
        bookmarks={bookmarks}
        onSelectBookmark={(bm) => {
          const idx = currentBook.chapters.findIndex((c) => c.id === bm.chapterId);
          if (idx !== -1) {
            const nextChapter = currentBook.chapters[idx];
            setCurrentChapterIndex(idx);
            setPageIndex(0);
            mainScrollRef.current?.scrollTo({ top: 0, behavior: 'instant' });
            StorageService.saveProgress({
              bookId: currentBook.id,
              currentChapterId: nextChapter.id,
              scrollPercentage: bm.percentage || 0,
              scrollTop: 0,
              currentPageIndex: 0,
              lastReadTimestamp: Date.now(),
            });
          }
        }}
        onDeleteBookmark={(bmId) => {
          StorageService.removeBookmark(currentBook.id, bmId);
          setBookmarks((prev) => prev.filter((b) => b.id !== bmId));
        }}
        highlights={highlights}
        onSelectHighlight={handleJumpToHighlight}
        onDeleteHighlight={handleDeleteHighlight}
      />

      {/* Book Library Modal (if launched from inside reader) */}
      <BookLibraryModal
        isOpen={isLibraryModalOpen}
        onClose={() => setIsLibraryModalOpen(false)}
        currentBookId={currentBook.id}
        onSelectBook={(book) => {
          handleSelectBook(book);
          setIsLibraryModalOpen(false);
        }}
        customBooks={customBooks}
        onAddCustomBook={async (book) => {
          await StorageService.saveCustomBook(book);
          setCustomBooks((prev) => [book, ...prev]);
        }}
        onDeleteCustomBook={async (bookId) => {
          await StorageService.deleteCustomBook(bookId);
          setCustomBooks((prev) => prev.filter((b) => b.id !== bookId));
        }}
      />
    </div>
  );
}
