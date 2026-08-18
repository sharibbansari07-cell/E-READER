import React, { useState } from 'react';
import { Book } from '../types';
import { SAMPLE_BOOKS } from '../services/sampleBooks';
import { parseTextFile, parseEpubFile, parsePdfFile } from '../services/bookParser';
import {
  X,
  UploadCloud,
  BookOpen,
  Check,
  Sparkles,
  FileText,
  Trash2,
  Loader2,
  Plus,
  FileCode,
} from 'lucide-react';
import { motion } from 'motion/react';

interface BookLibraryModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentBookId: string;
  onSelectBook: (book: Book) => void;
  customBooks: Book[];
  onAddCustomBook: (book: Book) => void;
  onDeleteCustomBook: (bookId: string) => void;
}

export const BookLibraryModal: React.FC<BookLibraryModalProps> = ({
  isOpen,
  onClose,
  currentBookId,
  onSelectBook,
  customBooks,
  onAddCustomBook,
  onDeleteCustomBook,
}) => {
  const [isUploading, setIsUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [uploadStatus, setUploadStatus] = useState<string>('');

  if (!isOpen) return null;

  const processFile = async (file: File) => {
    setIsUploading(true);
    setUploadError(null);
    setUploadStatus(`Processing ${file.name}...`);

    try {
      let parsedBook: Book;
      const lowerName = file.name.toLowerCase();

      if (lowerName.endsWith('.pdf') || file.type === 'application/pdf') {
        setUploadStatus('Extracting PDF pages, text layers & chapters...');
        parsedBook = await parsePdfFile(file);
      } else if (lowerName.endsWith('.epub')) {
        setUploadStatus('Extracting EPUB chapters & table of contents...');
        parsedBook = await parseEpubFile(file);
      } else {
        setUploadStatus('Parsing document text & sections...');
        parsedBook = await parseTextFile(file);
      }

      onAddCustomBook(parsedBook);
      onSelectBook(parsedBook);
      onClose();
    } catch (err: any) {
      console.error('File parse error:', err);
      setUploadError(`Failed to parse book: ${err.message || 'Unknown format'}`);
    } finally {
      setIsUploading(false);
      setUploadStatus('');
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      await processFile(file);
    }
  };

  const handleDrop = async (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    const file = e.dataTransfer.files?.[0];
    if (file) {
      await processFile(file);
    }
  };

  const handleDragOver = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
  };

  const allBooks = [...SAMPLE_BOOKS, ...customBooks];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div
        className="absolute inset-0 bg-stone-950/40 backdrop-blur-xs transition-opacity"
        onClick={onClose}
      />

      <motion.div
        id="book-library-modal"
        initial={{ opacity: 0, scale: 0.96, y: 10 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.96 }}
        className="relative w-full max-w-3xl bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 shadow-2xl rounded-2xl overflow-hidden flex flex-col max-h-[88vh] z-10 text-stone-800 dark:text-stone-200"
      >
        {/* Header */}
        <div className="p-4 border-b border-stone-200 dark:border-stone-800 bg-stone-50/80 dark:bg-stone-900/80 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <BookOpen className="w-5 h-5 text-amber-500" />
            <div>
              <h3 className="font-bold text-base text-stone-900 dark:text-stone-100">
                Book Library & PDF Ingestion
              </h3>
              <p className="text-xs text-stone-500">
                Upload your own PDF document, EPUB novel, or select from curated classics
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-1 rounded-lg text-stone-400 hover:text-stone-700 dark:hover:text-stone-200 hover:bg-stone-100 dark:hover:bg-stone-800"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-5 space-y-6">
          {/* Upload Zone */}
          <div
            onDrop={handleDrop}
            onDragOver={handleDragOver}
            className="relative border-2 border-dashed border-amber-500/40 dark:border-amber-500/30 rounded-xl p-6 text-center hover:border-amber-500 transition-colors bg-amber-500/5 dark:bg-amber-500/5 cursor-pointer group"
          >
            <input
              type="file"
              accept=".pdf,.epub,.txt,.md,.text"
              onChange={handleFileUpload}
              disabled={isUploading}
              className="absolute inset-0 opacity-0 cursor-pointer w-full h-full z-10"
            />
            <div className="flex flex-col items-center justify-center space-y-2 pointer-events-none">
              {isUploading ? (
                <>
                  <Loader2 className="w-8 h-8 text-amber-500 animate-spin" />
                  <p className="text-xs font-semibold text-stone-800 dark:text-stone-200">
                    {uploadStatus || 'Processing document & extracting interactive text...'}
                  </p>
                </>
              ) : (
                <>
                  <div className="p-3 rounded-full bg-amber-500/15 text-amber-600 dark:text-amber-400 group-hover:scale-105 transition-transform">
                    <UploadCloud className="w-7 h-7" />
                  </div>
                  <div>
                    <span className="text-sm font-bold text-stone-900 dark:text-stone-100 block">
                      Click to Browse or Drag & Drop your PDF / EPUB / TXT
                    </span>
                    <p className="text-xs text-stone-500 mt-0.5">
                      Full support for multi-page <strong>PDF documents</strong> with chapter detection and instant contextual word inspection
                    </p>
                  </div>
                  <div className="flex items-center gap-2 pt-1">
                    <span className="text-[11px] px-2.5 py-0.5 rounded-full bg-rose-500/15 text-rose-700 dark:text-rose-300 font-bold">
                      PDF (.pdf)
                    </span>
                    <span className="text-[11px] px-2.5 py-0.5 rounded-full bg-blue-500/15 text-blue-700 dark:text-blue-300 font-bold">
                      EPUB (.epub)
                    </span>
                    <span className="text-[11px] px-2.5 py-0.5 rounded-full bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 font-bold">
                      Text (.txt, .md)
                    </span>
                  </div>
                </>
              )}
            </div>
          </div>

          {uploadError && (
            <div className="p-3 text-xs rounded-lg bg-rose-500/10 text-rose-600 dark:text-rose-400 border border-rose-500/20">
              {uploadError}
            </div>
          )}

          {/* Book Shelf Grid */}
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-stone-400 dark:text-stone-500 block mb-3">
              Available Books & Documents ({allBooks.length})
            </span>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
              {allBooks.map((book) => {
                const isSelected = book.id === currentBookId;

                return (
                  <div
                    key={book.id}
                    onClick={() => {
                      onSelectBook(book);
                      onClose();
                    }}
                    className={`p-3.5 rounded-xl border flex gap-3.5 transition-all cursor-pointer relative group ${
                      isSelected
                        ? 'bg-amber-500/10 border-amber-500 dark:bg-amber-500/15 shadow-sm'
                        : 'border-stone-200 dark:border-stone-800 bg-stone-50/60 dark:bg-stone-800/40 hover:bg-stone-100 dark:hover:bg-stone-800 hover:border-stone-300 dark:hover:border-stone-700'
                    }`}
                  >
                    {/* Cover or Icon */}
                    <div className="w-16 h-22 rounded-lg bg-stone-200 dark:bg-stone-700 flex-shrink-0 overflow-hidden shadow-xs relative">
                      {book.coverImage ? (
                        <img
                          src={book.coverImage}
                          alt={book.title}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <div className="w-full h-full flex flex-col items-center justify-center bg-amber-600/20 text-amber-600 font-serif font-bold text-base p-1 text-center">
                          <span>{book.id.startsWith('pdf_') ? 'PDF' : book.title.slice(0, 2).toUpperCase()}</span>
                          {book.id.startsWith('pdf_') && (
                            <span className="text-[9px] font-sans font-normal opacity-80">Document</span>
                          )}
                        </div>
                      )}
                      {isSelected && (
                        <div className="absolute top-1 right-1 p-0.5 rounded-full bg-amber-500 text-stone-950 shadow-xs">
                          <Check className="w-3 h-3 stroke-[3]" />
                        </div>
                      )}
                    </div>

                    {/* Meta */}
                    <div className="flex-1 min-w-0 flex flex-col justify-between">
                      <div>
                        <div className="flex items-center gap-1.5">
                          <h4 className="font-bold text-sm text-stone-900 dark:text-stone-100 truncate">
                            {book.title}
                          </h4>
                          {book.id.startsWith('pdf_') && (
                            <span className="text-[9px] px-1.5 py-0.2 rounded bg-rose-500/20 text-rose-700 dark:text-rose-300 font-bold uppercase">
                              PDF
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-stone-500 truncate">{book.author}</p>
                        <p className="text-[11px] text-stone-400 line-clamp-2 mt-1 leading-tight">
                          {book.description}
                        </p>
                      </div>

                      <div className="flex items-center justify-between text-[11px] text-stone-400 pt-1">
                        <span>{book.chapters.length} {book.id.startsWith('pdf_') ? 'sections' : 'chapters'}</span>
                        {book.isCustom && (
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              onDeleteCustomBook(book.id);
                            }}
                            className="text-rose-400 hover:text-rose-600 p-0.5 opacity-0 group-hover:opacity-100 transition-opacity"
                            title="Delete custom book"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </motion.div>
    </div>
  );
};
