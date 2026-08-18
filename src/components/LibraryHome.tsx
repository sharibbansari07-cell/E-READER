import React, { useState, useRef } from 'react';
import { Book, SavedHighlight, ContextLookupResult, ReaderSettings } from '../types';
import { parseTextFile, parseEpubFile, parsePdfFile } from '../services/bookParser';
import { StorageService } from '../services/storage';
import {
  BookOpen,
  UploadCloud,
  Search,
  Sparkles,
  Highlighter,
  Bookmark,
  Trash2,
  Clock,
  FileText,
  Palette,
  Compass,
  CheckCircle2,
  Layers,
  ArrowRight,
  Plus,
  Loader2,
  Library,
  Sliders,
  Award,
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface LibraryHomeProps {
  books: Book[];
  currentBookId?: string;
  onSelectBook: (book: Book) => void;
  customBooks: Book[];
  onAddCustomBook: (book: Book) => Promise<void> | void;
  onDeleteCustomBook: (bookId: string) => Promise<void> | void;
  highlights: SavedHighlight[];
  vocabulary: ContextLookupResult[];
  onOpenVocab: () => void;
  onOpenHighlights: () => void;
  onOpenSettings: () => void;
  settings: ReaderSettings;
}

export const LibraryHome: React.FC<LibraryHomeProps> = ({
  books,
  currentBookId,
  onSelectBook,
  customBooks,
  onAddCustomBook,
  onDeleteCustomBook,
  highlights,
  vocabulary,
  onOpenVocab,
  onOpenHighlights,
  onOpenSettings,
  settings,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [activeFilter, setActiveFilter] = useState<'all' | 'uploads' | 'art_history' | 'classics'>('all');
  const [isUploading, setIsUploading] = useState(false);
  const [uploadStatus, setUploadStatus] = useState('');
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [isDragOver, setIsDragOver] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleProcessFile = async (file: File) => {
    setIsUploading(true);
    setUploadError(null);
    setUploadStatus(`Parsing ${file.name}...`);

    try {
      let parsedBook: Book;
      const lower = file.name.toLowerCase();

      if (lower.endsWith('.pdf') || file.type === 'application/pdf') {
        setUploadStatus('Extracting PDF pages, headings & text tokens...');
        parsedBook = await parsePdfFile(file);
      } else if (lower.endsWith('.epub')) {
        setUploadStatus('Extracting EPUB chapters & table of contents...');
        parsedBook = await parseEpubFile(file);
      } else {
        setUploadStatus('Processing document paragraphs...');
        parsedBook = await parseTextFile(file);
      }

      await onAddCustomBook(parsedBook);
      onSelectBook(parsedBook);
    } catch (err: any) {
      console.error('File parse error:', err);
      setUploadError(`Failed to parse book: ${err.message || 'Unknown format'}`);
    } finally {
      setIsUploading(false);
      setUploadStatus('');
    }
  };

  const handleFileInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) handleProcessFile(file);
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragOver(false);
    const file = e.dataTransfer.files?.[0];
    if (file) handleProcessFile(file);
  };

  const handleDragOver = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragOver(true);
  };

  const handleDragLeave = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragOver(false);
  };

  // Filter books based on search & filter tabs
  const filteredBooks = books.filter((b) => {
    const matchesSearch =
      b.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      b.author.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (b.genre && b.genre.toLowerCase().includes(searchQuery.toLowerCase()));

    if (!matchesSearch) return false;

    const isCustom = customBooks.some((cb) => cb.id === b.id);
    if (activeFilter === 'uploads') return isCustom;
    if (activeFilter === 'art_history') return b.id.includes('art') || b.genre?.toLowerCase().includes('art');
    if (activeFilter === 'classics') return !isCustom && !b.id.includes('art');
    return true;
  });

  return (
    <div className="min-h-screen bg-stone-50 dark:bg-stone-950 text-stone-900 dark:text-stone-100 flex flex-col font-sans">
      {/* Top Header Bar */}
      <header className="sticky top-0 z-30 bg-white/90 dark:bg-stone-900/90 backdrop-blur-md border-b border-stone-200 dark:border-stone-800 px-4 sm:px-8 py-3.5 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-xl bg-amber-500 text-stone-950 shadow-sm flex items-center justify-center">
            <BookOpen className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-lg font-bold tracking-tight text-stone-900 dark:text-stone-100 flex items-center gap-2">
              <span>Reader Library</span>
              <span className="text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded-full bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20">
                Interactive Edition
              </span>
            </h1>
            <p className="text-xs text-stone-500 dark:text-stone-400 hidden sm:block">
              Select any book to start reading or upload your own PDF & EPUB documents
            </p>
          </div>
        </div>

        {/* Action Shortcuts */}
        <div className="flex items-center gap-2">
          <button
            id="library-open-highlights-btn"
            onClick={onOpenHighlights}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold bg-stone-100 dark:bg-stone-800 text-stone-700 dark:text-stone-300 hover:bg-stone-200 dark:hover:bg-stone-700 transition-colors cursor-pointer"
            title="View Highlights & Quotes Vault"
          >
            <Highlighter className="w-3.5 h-3.5 text-amber-500" />
            <span className="hidden sm:inline">Highlights</span>
            {highlights.length > 0 && (
              <span className="px-1.5 py-0.2 rounded-full bg-amber-500/20 text-amber-700 dark:text-amber-400 font-mono text-[10px]">
                {highlights.length}
              </span>
            )}
          </button>

          <button
            id="library-open-vocab-btn"
            onClick={onOpenVocab}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold bg-stone-100 dark:bg-stone-800 text-stone-700 dark:text-stone-300 hover:bg-stone-200 dark:hover:bg-stone-700 transition-colors cursor-pointer"
            title="View Vocabulary Notebook"
          >
            <Bookmark className="w-3.5 h-3.5 text-amber-500" />
            <span className="hidden sm:inline">Vocabulary</span>
            {vocabulary.length > 0 && (
              <span className="px-1.5 py-0.2 rounded-full bg-amber-500/20 text-amber-700 dark:text-amber-400 font-mono text-[10px]">
                {vocabulary.length}
              </span>
            )}
          </button>

          <button
            id="library-open-settings-btn"
            onClick={onOpenSettings}
            className="p-2 rounded-xl text-stone-500 hover:text-stone-900 dark:hover:text-stone-100 hover:bg-stone-100 dark:hover:bg-stone-800 transition-colors cursor-pointer"
            title="Reader Settings & Fonts"
          >
            <Sliders className="w-4 h-4" />
          </button>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="flex-1 max-w-7xl w-full mx-auto p-4 sm:p-8 space-y-8">
        {/* Upload Zone Hero */}
        <div
          onDrop={handleDrop}
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          className={`relative rounded-2xl border-2 border-dashed p-6 sm:p-8 transition-all flex flex-col sm:flex-row items-center justify-between gap-6 overflow-hidden ${
            isDragOver
              ? 'border-amber-500 bg-amber-500/10 scale-[1.01]'
              : 'border-stone-300 dark:border-stone-800 bg-gradient-to-br from-white via-stone-50 to-stone-100/60 dark:from-stone-900 dark:via-stone-900/90 dark:to-stone-950 shadow-sm'
          }`}
        >
          <div className="flex items-center gap-4 text-center sm:text-left">
            <div className="w-14 h-14 rounded-2xl bg-gradient-to-tr from-amber-500 to-amber-400 text-stone-950 flex items-center justify-center flex-shrink-0 shadow-md">
              {isUploading ? (
                <Loader2 className="w-7 h-7 animate-spin" />
              ) : (
                <UploadCloud className="w-7 h-7" />
              )}
            </div>
            <div className="space-y-1">
              <h2 className="text-base sm:text-lg font-bold text-stone-900 dark:text-stone-100">
                Upload Your Own PDF, EPUB, or Text Book
              </h2>
              <p className="text-xs text-stone-500 dark:text-stone-400 max-w-xl">
                Drag & drop your files here, or browse from your device. PDF pages, chapter headings, and tokens will be generated automatically.
              </p>
              {uploadStatus && (
                <p className="text-xs font-semibold text-amber-600 dark:text-amber-400 animate-pulse">
                  {uploadStatus}
                </p>
              )}
              {uploadError && (
                <p className="text-xs font-semibold text-rose-600 dark:text-rose-400">
                  {uploadError}
                </p>
              )}
            </div>
          </div>

          <div className="flex items-center gap-3 flex-shrink-0">
            <input
              type="file"
              ref={fileInputRef}
              onChange={handleFileInputChange}
              accept=".pdf,.epub,.txt,.text"
              className="hidden"
            />
            <button
              id="library-upload-browse-btn"
              onClick={() => fileInputRef.current?.click()}
              disabled={isUploading}
              className="flex items-center gap-2 px-5 py-2.5 rounded-xl font-bold text-xs bg-amber-500 hover:bg-amber-400 text-stone-950 transition-all shadow-md hover:shadow cursor-pointer disabled:opacity-50"
            >
              <Plus className="w-4 h-4" />
              <span>Select PDF / EPUB</span>
            </button>
          </div>
        </div>

        {/* Filter Tabs & Search Bar */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
          {/* Categories */}
          <div className="flex items-center gap-1.5 p-1 bg-stone-200/70 dark:bg-stone-800/70 rounded-xl w-full sm:w-auto overflow-x-auto no-scrollbar">
            <button
              onClick={() => setActiveFilter('all')}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
                activeFilter === 'all'
                  ? 'bg-white dark:bg-stone-900 text-stone-950 dark:text-white shadow-xs'
                  : 'text-stone-600 dark:text-stone-400 hover:text-stone-900 dark:hover:text-stone-200'
              }`}
            >
              All Books ({books.length})
            </button>
            <button
              onClick={() => setActiveFilter('art_history')}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
                activeFilter === 'art_history'
                  ? 'bg-white dark:bg-stone-900 text-stone-950 dark:text-white shadow-xs'
                  : 'text-stone-600 dark:text-stone-400 hover:text-stone-900 dark:hover:text-stone-200'
              }`}
            >
              Art & World History
            </button>
            <button
              onClick={() => setActiveFilter('classics')}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
                activeFilter === 'classics'
                  ? 'bg-white dark:bg-stone-900 text-stone-950 dark:text-white shadow-xs'
                  : 'text-stone-600 dark:text-stone-400 hover:text-stone-900 dark:hover:text-stone-200'
              }`}
            >
              Classics & Literature
            </button>
            <button
              onClick={() => setActiveFilter('uploads')}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
                activeFilter === 'uploads'
                  ? 'bg-white dark:bg-stone-900 text-stone-950 dark:text-white shadow-xs'
                  : 'text-stone-600 dark:text-stone-400 hover:text-stone-900 dark:hover:text-stone-200'
              }`}
            >
              My Uploads ({customBooks.length})
            </button>
          </div>

          {/* Search Input */}
          <div className="relative w-full sm:w-72">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-stone-400 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search title, author, genre..."
              className="w-full pl-9 pr-3.5 py-2 rounded-xl text-xs bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 text-stone-900 dark:text-stone-100 placeholder-stone-400 focus:outline-none focus:ring-2 focus:ring-amber-500"
            />
          </div>
        </div>

        {/* Books Grid Shelf */}
        <div>
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-bold uppercase tracking-wider text-stone-500 dark:text-stone-400">
              Available Books on Shelf ({filteredBooks.length})
            </h3>
          </div>

          {filteredBooks.length === 0 ? (
            <div className="p-12 text-center rounded-2xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-stone-900 space-y-3">
              <BookOpen className="w-10 h-10 text-stone-400 mx-auto opacity-50" />
              <p className="text-sm font-semibold text-stone-700 dark:text-stone-300">
                No books found matching "{searchQuery}"
              </p>
              <p className="text-xs text-stone-500">
                Try searching for another title, author, or upload your own PDF/EPUB.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
              {filteredBooks.map((book) => {
                const isCustom = customBooks.some((cb) => cb.id === book.id);
                const progress = StorageService.getProgress(book.id);
                const currentChapterId = progress?.currentChapterId;
                const chapterIndex = currentChapterId
                  ? book.chapters.findIndex((c) => c.id === currentChapterId)
                  : 0;
                const validChapterIdx = chapterIndex >= 0 ? chapterIndex : 0;
                const progressPercent = Math.round(
                  ((validChapterIdx + 1) / Math.max(1, book.chapters.length)) * 100
                );

                return (
                  <motion.div
                    key={book.id}
                    id={`library-book-card-${book.id}`}
                    whileHover={{ y: -4 }}
                    transition={{ duration: 0.15 }}
                    onClick={() => onSelectBook(book)}
                    className="group relative bg-white dark:bg-stone-900 rounded-2xl border border-stone-200 dark:border-stone-800 hover:border-amber-500/60 dark:hover:border-amber-500/60 shadow-sm hover:shadow-lg transition-all flex flex-col overflow-hidden cursor-pointer"
                  >
                    {/* Book Cover Image Banner */}
                    <div className="relative w-full h-44 bg-stone-950 overflow-hidden">
                      {book.coverImage ? (
                        <img
                          src={book.coverImage}
                          alt={book.title}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500 opacity-90 group-hover:opacity-100"
                        />
                      ) : (
                        <div className="w-full h-full bg-gradient-to-br from-amber-800/40 via-stone-900 to-stone-950 flex items-center justify-center p-4 text-center">
                          <BookOpen className="w-12 h-12 text-amber-500/60" />
                        </div>
                      )}

                      {/* Genre & Upload Badges */}
                      <div className="absolute top-2.5 inset-x-2.5 flex items-center justify-between gap-1">
                        {isCustom ? (
                          <span className="px-2 py-0.5 rounded-md bg-sky-500 text-white text-[10px] font-bold shadow-sm">
                            Custom PDF / Doc
                          </span>
                        ) : book.id.includes('art') ? (
                          <span className="px-2 py-0.5 rounded-md bg-rose-600 text-white text-[10px] font-bold shadow-sm flex items-center gap-1">
                            <Palette className="w-3 h-3" />
                            Art & Sculpture
                          </span>
                        ) : (
                          <span className="px-2 py-0.5 rounded-md bg-black/60 backdrop-blur-xs text-amber-300 text-[10px] font-bold">
                            {book.genre?.split('/')[0] || 'Classic'}
                          </span>
                        )}

                        {isCustom && (
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              if (confirm(`Remove "${book.title}" from your library?`)) {
                                onDeleteCustomBook(book.id);
                              }
                            }}
                            className="p-1.5 rounded-lg bg-black/60 hover:bg-rose-600 text-stone-200 hover:text-white transition-colors cursor-pointer"
                            title="Delete uploaded book"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>

                      {/* Progress Bar Overlay */}
                      {progress && (
                        <div className="absolute bottom-0 inset-x-0 bg-stone-950/85 backdrop-blur-xs p-1.5 px-2 flex items-center justify-between text-[10px] text-stone-300 border-t border-amber-500/30">
                          <span className="truncate">
                            Ch. {validChapterIdx + 1}
                            {typeof progress.currentPageIndex === 'number' && progress.currentPageIndex > 0
                              ? ` · Pg. ${progress.currentPageIndex + 1}`
                              : ''}
                          </span>
                          <span className="font-bold text-amber-400 flex-shrink-0 ml-1">
                            {progressPercent}% read
                          </span>
                        </div>
                      )}
                    </div>

                    {/* Book Metadata & Title */}
                    <div className="p-4 flex-1 flex flex-col justify-between space-y-3">
                      <div className="space-y-1.5">
                        <h4 className="font-bold text-sm sm:text-base text-stone-900 dark:text-stone-100 group-hover:text-amber-600 dark:group-hover:text-amber-400 transition-colors line-clamp-2 leading-snug">
                          {book.title}
                        </h4>
                        <p className="text-xs text-stone-500 dark:text-stone-400 line-clamp-1">
                          By <span className="font-medium text-stone-700 dark:text-stone-300">{book.author}</span>
                          {book.year ? ` · ${book.year}` : ''}
                        </p>
                        {book.description && (
                          <p className="text-xs text-stone-600 dark:text-stone-400 line-clamp-2 leading-relaxed pt-1">
                            {book.description}
                          </p>
                        )}
                      </div>

                      {/* Bottom Footer Info & CTA */}
                      <div className="pt-3 border-t border-stone-100 dark:border-stone-800/80 flex items-center justify-between text-xs">
                        <span className="text-[11px] text-stone-400">
                          {book.chapters.length} {book.chapters.length === 1 ? 'Chapter' : 'Chapters'}
                          {book.totalWords ? ` · ~${book.totalWords.toLocaleString()} words` : ''}
                        </span>

                        <span className="flex items-center gap-1 font-bold text-amber-600 dark:text-amber-400 group-hover:translate-x-1 transition-transform">
                          <span>{progress ? 'Resume' : 'Read'}</span>
                          <ArrowRight className="w-3.5 h-3.5" />
                        </span>
                      </div>
                    </div>
                  </motion.div>
                );
              })}
            </div>
          )}
        </div>

        {/* Highlights & Vocabulary Quick Access Bar */}
        {(highlights.length > 0 || vocabulary.length > 0) && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-4">
            {/* Highlights Box */}
            <div
              onClick={onOpenHighlights}
              className="p-4 rounded-2xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-stone-900 hover:border-amber-500/50 transition-all cursor-pointer flex items-center justify-between"
            >
              <div className="flex items-center gap-3">
                <div className="p-2.5 rounded-xl bg-amber-500/10 text-amber-600 dark:text-amber-400">
                  <Highlighter className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="font-bold text-sm text-stone-900 dark:text-stone-100">
                    Saved Highlights & Quotes ({highlights.length})
                  </h4>
                  <p className="text-xs text-stone-500">
                    {highlights.length > 0
                      ? `"${highlights[0].text.substring(0, 50)}..."`
                      : 'Review all saved passages & quotes'}
                  </p>
                </div>
              </div>
              <ArrowRight className="w-4 h-4 text-stone-400" />
            </div>

            {/* Vocabulary Box */}
            <div
              onClick={onOpenVocab}
              className="p-4 rounded-2xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-stone-900 hover:border-amber-500/50 transition-all cursor-pointer flex items-center justify-between"
            >
              <div className="flex items-center gap-3">
                <div className="p-2.5 rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
                  <Bookmark className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="font-bold text-sm text-stone-900 dark:text-stone-100">
                    Saved Vocabulary Vault ({vocabulary.length})
                  </h4>
                  <p className="text-xs text-stone-500">
                    {vocabulary.length > 0
                      ? `Words like "${vocabulary[0].term}" with definitions`
                      : 'Build your contextual reading lexicon'}
                  </p>
                </div>
              </div>
              <ArrowRight className="w-4 h-4 text-stone-400" />
            </div>
          </div>
        )}
      </main>
    </div>
  );
};
