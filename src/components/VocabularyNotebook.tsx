import React, { useState, useEffect } from 'react';
import { ContextLookupResult, TermClassification } from '../types';
import { StorageService } from '../services/storage';
import {
  X,
  Search,
  BookMarked,
  Sparkles,
  Volume2,
  Trash2,
  Download,
  RotateCw,
  CheckCircle2,
  HelpCircle,
  Image as ImageIcon,
  ExternalLink,
  Layers,
  GraduationCap,
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface VocabularyNotebookProps {
  isOpen: boolean;
  onClose: () => void;
  onSelectLookup: (lookup: ContextLookupResult) => void;
}

export const VocabularyNotebook: React.FC<VocabularyNotebookProps> = ({
  isOpen,
  onClose,
  onSelectLookup,
}) => {
  const [items, setItems] = useState<ContextLookupResult[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterType, setFilterType] = useState<string>('all');
  const [isStudyMode, setIsStudyMode] = useState(false);
  const [studyIndex, setStudyIndex] = useState(0);
  const [isFlipped, setIsFlipped] = useState(false);

  useEffect(() => {
    if (isOpen) {
      loadItems();
      setIsStudyMode(false);
      setStudyIndex(0);
      setIsFlipped(false);
    }
  }, [isOpen]);

  const loadItems = async () => {
    const data = await StorageService.getVocabulary();
    setItems(data.sort((a, b) => b.timestamp - a.timestamp));
  };

  const handleDelete = async (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    await StorageService.removeFromVocabulary(id);
    setItems(prev => prev.filter(i => i.id !== id));
  };

  const handleSpeak = (text: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (!('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(text);
    utter.rate = 0.9;
    window.speechSynthesis.speak(utter);
  };

  const handleExportCSV = () => {
    if (items.length === 0) return;
    const header = ['Term', 'Classification', 'Entity Type', 'Phonetic', 'Definition', 'Contextual Usage', 'Book'];
    const rows = items.map(i => [
      `"${i.normalizedTerm || i.term}"`,
      `"${i.type}"`,
      `"${i.entityType || 'none'}"`,
      `"${i.phonetic}"`,
      `"${(i.simpleDefinition || '').replace(/"/g, '""')}"`,
      `"${(i.contextualUsage || '').replace(/"/g, '""')}"`,
      `"${i.bookTitle || 'General'}"`,
    ]);

    const csvContent = 'data:text/csv;charset=utf-8,' + [header.join(','), ...rows.map(r => r.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `context_reader_vocabulary_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  if (!isOpen) return null;

  const filteredItems = items.filter(item => {
    const matchesSearch = 
      (item.term || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
      (item.normalizedTerm || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
      (item.simpleDefinition || '').toLowerCase().includes(searchQuery.toLowerCase());

    if (!matchesSearch) return false;
    if (filterType === 'all') return true;
    if (filterType === 'named_entity') return item.type === 'named_entity';
    if (filterType === 'difficult_word') return item.type === 'difficult_word';
    return true;
  });

  const currentStudyCard = filteredItems[studyIndex];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div
        className="absolute inset-0 bg-stone-950/40 backdrop-blur-xs transition-opacity"
        onClick={onClose}
      />

      <motion.div
        id="vocabulary-notebook-card"
        initial={{ opacity: 0, scale: 0.96, y: 10 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.96 }}
        className="relative w-full max-w-2xl bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 shadow-2xl rounded-2xl overflow-hidden flex flex-col max-h-[85vh] z-10 text-stone-800 dark:text-stone-200"
      >
        {/* Top Header */}
        <div className="p-4 border-b border-stone-200 dark:border-stone-800 bg-stone-50/80 dark:bg-stone-900/80 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <span className="p-2 rounded-xl bg-amber-500/10 text-amber-600 dark:text-amber-400">
              <BookMarked className="w-5 h-5" />
            </span>
            <div>
              <h3 className="font-bold text-base text-stone-900 dark:text-stone-100 flex items-center gap-2">
                Vocabulary Vault & Entity Codex
                <span className="text-xs px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-700 dark:text-amber-300 font-semibold">
                  {items.length} saved
                </span>
              </h3>
              <p className="text-xs text-stone-500">
                Your personalized dictionary & literary knowledge base
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => {
                setIsStudyMode(!isStudyMode);
                setIsFlipped(false);
              }}
              disabled={filteredItems.length === 0}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                isStudyMode
                  ? 'bg-amber-500 text-stone-950 shadow-sm'
                  : 'bg-stone-100 dark:bg-stone-800 hover:bg-stone-200 dark:hover:bg-stone-700 text-stone-700 dark:text-stone-300'
              }`}
            >
              <GraduationCap className="w-4 h-4" />
              {isStudyMode ? 'Exit Flashcards' : 'Study Cards'}
            </button>

            <button
              onClick={handleExportCSV}
              disabled={items.length === 0}
              className="p-1.5 rounded-lg text-stone-400 hover:text-stone-700 dark:hover:text-stone-200 hover:bg-stone-100 dark:hover:bg-stone-800 transition-colors disabled:opacity-40"
              title="Export to CSV"
            >
              <Download className="w-4 h-4" />
            </button>

            <button
              onClick={onClose}
              className="p-1.5 rounded-lg text-stone-400 hover:text-stone-700 dark:hover:text-stone-200 hover:bg-stone-100 dark:hover:bg-stone-800 transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Filter & Search Bar */}
        {!isStudyMode && (
          <div className="p-3 bg-stone-100/50 dark:bg-stone-850 border-b border-stone-200 dark:border-stone-800 flex items-center gap-2">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search words, entities, definitions..."
                className="w-full pl-9 pr-3 py-1.5 text-xs rounded-lg bg-white dark:bg-stone-800 border border-stone-200 dark:border-stone-700 text-stone-900 dark:text-stone-100 placeholder-stone-400 focus:outline-none focus:ring-1 focus:ring-amber-500"
              />
            </div>

            <div className="flex items-center gap-1">
              {['all', 'difficult_word', 'named_entity'].map((type) => (
                <button
                  key={type}
                  onClick={() => setFilterType(type)}
                  className={`px-2.5 py-1 text-xs rounded-md capitalize transition-all cursor-pointer ${
                    filterType === type
                      ? 'bg-amber-500 text-stone-950 font-semibold'
                      : 'bg-white dark:bg-stone-800 text-stone-600 dark:text-stone-400 hover:bg-stone-200 dark:hover:bg-stone-700'
                  }`}
                >
                  {type === 'difficult_word' ? 'Vocabulary' : type === 'named_entity' ? 'Entities' : 'All'}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Body View */}
        <div className="flex-1 overflow-y-auto p-4 space-y-3">
          {/* Flashcard Study Mode */}
          {isStudyMode && currentStudyCard ? (
            <div className="flex flex-col items-center justify-center py-6 space-y-5">
              <div className="text-xs text-stone-400 font-medium">
                Card {studyIndex + 1} of {filteredItems.length}
              </div>

              {/* Flippable Flashcard */}
              <div
                onClick={() => setIsFlipped(!isFlipped)}
                className="w-full max-w-md min-h-[220px] p-6 rounded-2xl bg-gradient-to-br from-stone-50 to-amber-500/5 dark:from-stone-800 dark:to-stone-850 border border-amber-500/30 shadow-lg cursor-pointer flex flex-col justify-between transition-all transform hover:scale-[1.01]"
              >
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-amber-600 dark:text-amber-400">
                      {currentStudyCard.type.replace(/_/g, ' ')}
                    </span>
                    <span className="text-xs text-stone-400 italic">Click to flip</span>
                  </div>

                  {!isFlipped ? (
                    <div className="text-center py-6 space-y-2">
                      <h2 className="text-2xl font-bold text-stone-900 dark:text-stone-100">
                        {currentStudyCard.normalizedTerm || currentStudyCard.term}
                      </h2>
                      <p className="font-mono text-xs text-stone-400">{currentStudyCard.phonetic}</p>
                      <button
                        onClick={(e) => handleSpeak(currentStudyCard.normalizedTerm, e)}
                        className="inline-flex items-center gap-1 text-xs text-amber-600 dark:text-amber-400 hover:underline pt-2"
                      >
                        <Volume2 className="w-3.5 h-3.5" /> Listen
                      </button>
                    </div>
                  ) : (
                    <div className="space-y-3 py-2 text-left">
                      <div>
                        <span className="text-[10px] font-bold text-stone-400 uppercase">Meaning</span>
                        <p className="text-sm font-medium text-stone-900 dark:text-stone-100">
                          {currentStudyCard.simpleDefinition}
                        </p>
                      </div>

                      {currentStudyCard.contextualUsage && (
                        <div>
                          <span className="text-[10px] font-bold text-stone-400 uppercase">In Context</span>
                          <p className="text-xs text-stone-600 dark:text-stone-300 italic">
                            "{currentStudyCard.contextualUsage}"
                          </p>
                        </div>
                      )}
                    </div>
                  )}
                </div>

                <div className="text-[11px] text-stone-400 text-center pt-2 border-t border-stone-200/60 dark:border-stone-700/60">
                  {currentStudyCard.bookTitle ? `From: ${currentStudyCard.bookTitle}` : 'Saved lookup'}
                </div>
              </div>

              {/* Navigation buttons */}
              <div className="flex items-center gap-4">
                <button
                  onClick={() => {
                    setStudyIndex(Math.max(0, studyIndex - 1));
                    setIsFlipped(false);
                  }}
                  disabled={studyIndex === 0}
                  className="px-4 py-1.5 rounded-lg bg-stone-100 dark:bg-stone-800 text-xs font-semibold disabled:opacity-40"
                >
                  Previous
                </button>
                <button
                  onClick={() => setIsFlipped(!isFlipped)}
                  className="px-4 py-1.5 rounded-lg bg-amber-500 text-stone-950 text-xs font-semibold shadow-sm"
                >
                  <RotateCw className="w-3.5 h-3.5 inline mr-1" />
                  Flip Card
                </button>
                <button
                  onClick={() => {
                    setStudyIndex(Math.min(filteredItems.length - 1, studyIndex + 1));
                    setIsFlipped(false);
                  }}
                  disabled={studyIndex === filteredItems.length - 1}
                  className="px-4 py-1.5 rounded-lg bg-stone-100 dark:bg-stone-800 text-xs font-semibold disabled:opacity-40"
                >
                  Next
                </button>
              </div>
            </div>
          ) : null}

          {/* List View */}
          {!isStudyMode && filteredItems.length > 0 && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
              {filteredItems.map((item) => (
                <div
                  key={item.id}
                  onClick={() => {
                    onSelectLookup(item);
                    onClose();
                  }}
                  className="p-3.5 rounded-xl border border-stone-200 dark:border-stone-800 bg-stone-50/60 dark:bg-stone-800/40 hover:bg-amber-500/5 dark:hover:bg-amber-500/10 hover:border-amber-500/40 transition-all cursor-pointer flex flex-col justify-between group"
                >
                  <div className="space-y-1.5">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <span className="font-bold text-sm text-stone-900 dark:text-stone-100 group-hover:text-amber-600 dark:group-hover:text-amber-400 transition-colors">
                          {item.normalizedTerm || item.term}
                        </span>
                        <span className="text-xs text-stone-400 font-mono ml-2">{item.phonetic}</span>
                      </div>
                      <button
                        onClick={(e) => handleDelete(item.id, e)}
                        className="text-stone-300 hover:text-rose-500 opacity-0 group-hover:opacity-100 transition-opacity p-1"
                        title="Remove from vault"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    <p className="text-xs text-stone-600 dark:text-stone-300 line-clamp-2 leading-relaxed">
                      {item.simpleDefinition}
                    </p>
                  </div>

                  <div className="mt-2.5 pt-2 border-t border-stone-200/60 dark:border-stone-700/60 flex items-center justify-between text-[11px] text-stone-400">
                    <span className="capitalize px-2 py-0.5 rounded-full bg-stone-200/70 dark:bg-stone-700/70 text-stone-700 dark:text-stone-300">
                      {item.type.replace(/_/g, ' ')}
                    </span>
                    <button
                      onClick={(e) => handleSpeak(item.normalizedTerm || item.term, e)}
                      className="text-stone-400 hover:text-amber-500 p-0.5"
                    >
                      <Volume2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Empty State */}
          {!isStudyMode && filteredItems.length === 0 && (
            <div className="text-center py-12 space-y-3">
              <BookMarked className="w-10 h-10 text-stone-300 dark:text-stone-700 mx-auto" />
              <p className="text-sm font-semibold text-stone-700 dark:text-stone-300">
                {searchQuery ? 'No matching vocabulary found' : 'Your Vocabulary Vault is empty'}
              </p>
              <p className="text-xs text-stone-500 max-w-sm mx-auto">
                Tap or highlight any word in the book, then click the bookmark icon to save it here for instant review & flashcards.
              </p>
            </div>
          )}
        </div>
      </motion.div>
    </div>
  );
};
