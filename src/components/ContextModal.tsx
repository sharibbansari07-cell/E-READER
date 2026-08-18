import React, { useState, useEffect, useRef } from 'react';
import { ContextLookupResult, EntityType, TermClassification } from '../types';
import { EntityImageCard } from './EntityImageCard';
import {
  X,
  Volume2,
  Bookmark,
  BookmarkCheck,
  Sparkles,
  BookOpen,
  Image as ImageIcon,
  Compass,
  MessageSquare,
  Send,
  Loader2,
  ChevronRight,
  HelpCircle,
  Layers,
  ArrowRight,
  Highlighter,
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface ContextModalProps {
  isOpen: boolean;
  onClose: () => void;
  lookupData: ContextLookupResult | null;
  isLoading: boolean;
  targetRect?: DOMRect | null;
  isSavedInVocab: boolean;
  onToggleSaveVocab: (lookup: ContextLookupResult) => void;
  onSaveHighlight?: (text: string, color?: any) => void;
  bookTitle?: string;
  bookAuthor?: string;
}

export const ContextModal: React.FC<ContextModalProps> = ({
  isOpen,
  onClose,
  lookupData,
  isLoading,
  targetRect,
  isSavedInVocab,
  onToggleSaveVocab,
  onSaveHighlight,
  bookTitle,
  bookAuthor,
}) => {
  const [activeTab, setActiveTab] = useState<'meaning' | 'visual' | 'usage' | 'ai_ask'>('meaning');
  const [wikimediaImage, setWikimediaImage] = useState<{
    imageUrl?: string;
    thumbnailUrl?: string;
    caption?: string;
    summary?: string;
    sourceUrl?: string;
    coordinates?: { lat: number; lon: number };
    source?: string;
    authorOrArtist?: string;
    dateOrEra?: string;
    medium?: string;
    locationOrMuseum?: string;
    gallery?: any[];
  } | null>(null);
  const [isLoadingImage, setIsLoadingImage] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);

  // AI Ask Followup state
  const [aiQuestion, setAiQuestion] = useState('');
  const [aiAnswer, setAiAnswer] = useState<string | null>(null);
  const [isAiLoading, setIsAiLoading] = useState(false);

  const modalRef = useRef<HTMLDivElement>(null);

  // Reset states when new lookup is loaded
  useEffect(() => {
    if (lookupData) {
      // Default to visual card if named entity, painting, sculpture, artwork, artifact, monument, architecture, place, landmark, or historic figure
      const isVisualType =
        lookupData.type === 'named_entity' ||
        Boolean(lookupData.imageCard) ||
        [
          'painting',
          'sculpture',
          'artwork',
          'artifact',
          'monument',
          'architecture',
          'place',
          'landmark',
          'historic_figure',
        ].includes(lookupData.entityType);

      if (isVisualType) {
        setActiveTab('visual');
      } else {
        setActiveTab('meaning');
      }
      setAiAnswer(null);
      setAiQuestion('');

      // Fetch verified Wikipedia / Wikimedia / Museum image if imageQuery exists
      if (lookupData.imageQuery || lookupData.normalizedTerm || lookupData.term) {
        fetchWikimediaImage(lookupData.imageQuery || lookupData.normalizedTerm || lookupData.term);
      }
    }
  }, [lookupData?.id]);

  const fetchWikimediaImage = async (query: string) => {
    setIsLoadingImage(true);
    try {
      const res = await fetch(`/api/images/search?q=${encodeURIComponent(query)}`);
      const data = await res.json();
      if (data.found) {
        setWikimediaImage({
          imageUrl: data.imageUrl,
          thumbnailUrl: data.thumbnailUrl,
          caption: data.caption,
          summary: data.summary,
          sourceUrl: data.sourceUrl,
          coordinates: data.coordinates,
          source: data.source,
          authorOrArtist: data.authorOrArtist,
          dateOrEra: data.dateOrEra,
          medium: data.medium,
          locationOrMuseum: data.locationOrMuseum,
          gallery: data.gallery,
        });
      } else {
        setWikimediaImage(null);
      }
    } catch (e) {
      setWikimediaImage(null);
    } finally {
      setIsLoadingImage(false);
    }
  };

  const handleSpeak = () => {
    if (!lookupData?.term || !('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(lookupData.normalizedTerm || lookupData.term);
    utter.rate = 0.9;
    utter.onstart = () => setIsSpeaking(true);
    utter.onend = () => setIsSpeaking(false);
    utter.onerror = () => setIsSpeaking(false);
    window.speechSynthesis.speak(utter);
  };

  const handleAskAI = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!aiQuestion.trim() || !lookupData) return;

    setIsAiLoading(true);
    try {
      const res = await fetch('/api/ai/ask', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          question: aiQuestion,
          passage: lookupData.sentenceContext,
          bookTitle,
          bookAuthor,
        }),
      });
      const data = await res.json();
      setAiAnswer(data.answer);
    } catch (err: any) {
      setAiAnswer('Unable to connect to reading assistant. Please try again.');
    } finally {
      setIsAiLoading(false);
    }
  };

  // Close on Escape
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    if (isOpen) {
      window.addEventListener('keydown', handleKeyDown);
    }
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  // Calculate desktop popover position
  const isMobile = typeof window !== 'undefined' && window.innerWidth < 768;
  let popoverStyle: React.CSSProperties = {};

  if (!isMobile && targetRect) {
    const modalWidth = 420;
    const modalHeight = 480;
    const padding = 16;

    let left = targetRect.left + targetRect.width / 2 - modalWidth / 2;
    let top = targetRect.bottom + 12;

    // Check right edge
    if (left + modalWidth > window.innerWidth - padding) {
      left = window.innerWidth - modalWidth - padding;
    }
    // Check left edge
    if (left < padding) {
      left = padding;
    }

    // Check bottom edge - if overflow, place above
    if (top + modalHeight > window.innerHeight - padding) {
      top = Math.max(padding, targetRect.top - modalHeight - 12);
    }

    popoverStyle = {
      position: 'fixed',
      left: `${left}px`,
      top: `${top}px`,
      width: `${modalWidth}px`,
      maxHeight: 'calc(100vh - 32px)',
    };
  }

  const getTypeBadgeColor = (type: TermClassification) => {
    switch (type) {
      case 'named_entity':
        return 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/80 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800';
      case 'difficult_word':
        return 'bg-amber-100 text-amber-800 dark:bg-amber-950/80 dark:text-amber-300 border-amber-200 dark:border-amber-800';
      case 'ambiguous':
        return 'bg-purple-100 text-purple-800 dark:bg-purple-950/80 dark:text-purple-300 border-purple-200 dark:border-purple-800';
      default:
        return 'bg-sky-100 text-sky-800 dark:bg-sky-950/80 dark:text-sky-300 border-sky-200 dark:border-sky-800';
    }
  };

  return (
    <div className="fixed inset-0 z-50 overflow-hidden pointer-events-auto">
      {/* Backdrop for mobile, subtle click-outside listener */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onClick={onClose}
        className="absolute inset-0 bg-stone-950/30 dark:bg-stone-950/60 backdrop-blur-[2px] transition-opacity"
      />

      {/* Popover / Bottom Sheet Container */}
      <div
        className={
          isMobile
            ? 'fixed inset-x-0 bottom-0 max-h-[88vh] flex flex-col z-50'
            : 'fixed z-50'
        }
        style={!isMobile ? popoverStyle : undefined}
      >
        <motion.div
          ref={modalRef}
          id="context-modal-card"
          initial={isMobile ? { y: '100%' } : { opacity: 0, scale: 0.96, y: -4 }}
          animate={isMobile ? { y: 0 } : { opacity: 1, scale: 1, y: 0 }}
          exit={isMobile ? { y: '100%' } : { opacity: 0, scale: 0.96 }}
          transition={{ type: 'spring', damping: 25, stiffness: 300 }}
          className={`flex flex-col bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 shadow-2xl overflow-hidden ${
            isMobile ? 'rounded-t-2xl max-h-[88vh]' : 'rounded-2xl max-h-[580px]'
          }`}
          onClick={(e) => e.stopPropagation()}
        >
          {/* Top Bar / Header */}
          <div className="p-3.5 pb-2.5 border-b border-stone-200 dark:border-stone-800/80 bg-stone-50/70 dark:bg-stone-900/80 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <span className="p-1.5 rounded-lg bg-amber-500/10 text-amber-600 dark:text-amber-400">
                <Sparkles className="w-4 h-4" />
              </span>
              <div className="truncate">
                <h3 className="text-base font-bold text-stone-900 dark:text-stone-100 truncate">
                  {lookupData?.normalizedTerm || lookupData?.term || 'Context Inspector'}
                </h3>
              </div>
            </div>

            <div className="flex items-center gap-1.5 flex-shrink-0">
              {lookupData && onSaveHighlight && lookupData.sentenceContext && (
                <button
                  id="modal-save-highlight-btn"
                  onClick={() => onSaveHighlight(lookupData.sentenceContext, 'yellow')}
                  className="p-1.5 rounded-lg text-stone-400 hover:text-amber-600 dark:hover:text-amber-400 hover:bg-stone-200/60 dark:hover:bg-stone-800 transition-colors cursor-pointer"
                  title="Save this entire passage to Highlights & Quotes Vault"
                >
                  <Highlighter className="w-4 h-4" />
                </button>
              )}
              {lookupData && (
                <button
                  id="modal-save-vocab-btn"
                  onClick={() => onToggleSaveVocab(lookupData)}
                  className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
                    isSavedInVocab
                      ? 'bg-amber-500 text-stone-950 hover:bg-amber-400 shadow-sm'
                      : 'text-stone-400 hover:text-stone-700 dark:hover:text-stone-200 hover:bg-stone-200/60 dark:hover:bg-stone-800'
                  }`}
                  title={isSavedInVocab ? 'Saved in Vocabulary Vault' : 'Save to Vocabulary Vault'}
                >
                  {isSavedInVocab ? <BookmarkCheck className="w-4 h-4" /> : <Bookmark className="w-4 h-4" />}
                </button>
              )}
              <button
                id="modal-close-btn"
                onClick={onClose}
                className="p-1.5 rounded-lg text-stone-400 hover:text-stone-700 dark:hover:text-stone-200 hover:bg-stone-200/60 dark:hover:bg-stone-800 transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Loading Skeleton */}
          {isLoading && (
            <div className="p-5 space-y-4 animate-pulse">
              <div className="flex items-center gap-3">
                <div className="h-6 w-32 bg-stone-200 dark:bg-stone-800 rounded-md" />
                <div className="h-5 w-20 bg-stone-200 dark:bg-stone-800 rounded-full" />
              </div>
              <div className="h-28 bg-stone-100 dark:bg-stone-800/60 rounded-xl" />
              <div className="space-y-2">
                <div className="h-4 w-full bg-stone-200 dark:bg-stone-800 rounded" />
                <div className="h-4 w-4/5 bg-stone-200 dark:bg-stone-800 rounded" />
              </div>
            </div>
          )}

          {/* Loaded Content */}
          {!isLoading && lookupData && (
            <>
              {/* Pronunciation, Part of Speech & Classification Badges */}
              <div className="px-4 py-2 bg-stone-100/60 dark:bg-stone-800/40 border-b border-stone-200/60 dark:border-stone-800/60 flex items-center justify-between gap-2 flex-wrap text-xs">
                <div className="flex items-center gap-2">
                  <span className="font-mono text-stone-500 dark:text-stone-400">
                    {lookupData.phonetic}
                  </span>
                  <button
                    onClick={handleSpeak}
                    className={`p-1 rounded-md text-stone-500 hover:text-stone-900 dark:hover:text-stone-100 hover:bg-stone-200 dark:hover:bg-stone-700 transition-colors ${
                      isSpeaking ? 'text-amber-500 animate-bounce' : ''
                    }`}
                    title="Play pronunciation"
                  >
                    <Volume2 className="w-3.5 h-3.5" />
                  </button>
                  <span className="italic text-stone-400">({lookupData.partOfSpeech})</span>
                </div>

                <div className="flex items-center gap-1.5">
                  <span
                    className={`px-2 py-0.5 rounded-full font-medium border text-[11px] capitalize ${getTypeBadgeColor(
                      lookupData.type
                    )}`}
                  >
                    {lookupData.type.replace(/_/g, ' ')}
                  </span>
                </div>
              </div>

              {/* Quick Action Navigation Chips */}
              <div className="px-3.5 pt-2.5 flex items-center gap-1.5 overflow-x-auto no-scrollbar border-b border-stone-200/50 dark:border-stone-800/50 pb-2">
                <button
                  id="tab-meaning-btn"
                  onClick={() => setActiveTab('meaning')}
                  className={`flex items-center gap-1.5 px-3 py-1 text-xs font-semibold rounded-full transition-all cursor-pointer whitespace-nowrap ${
                    activeTab === 'meaning'
                      ? 'bg-amber-500 text-stone-950 shadow-sm'
                      : 'bg-stone-100 dark:bg-stone-800 text-stone-600 dark:text-stone-300 hover:bg-stone-200 dark:hover:bg-stone-700'
                  }`}
                >
                  <BookOpen className="w-3 h-3" />
                  Easy Meaning
                </button>

                {(lookupData.imageCard || lookupData.imageQuery || lookupData.type === 'named_entity') && (
                  <button
                    id="tab-visual-btn"
                    onClick={() => setActiveTab('visual')}
                    className={`flex items-center gap-1.5 px-3 py-1 text-xs font-semibold rounded-full transition-all cursor-pointer whitespace-nowrap ${
                      activeTab === 'visual'
                        ? 'bg-amber-500 text-stone-950 shadow-sm'
                        : 'bg-stone-100 dark:bg-stone-800 text-stone-600 dark:text-stone-300 hover:bg-stone-200 dark:hover:bg-stone-700'
                    }`}
                  >
                    <ImageIcon className="w-3 h-3" />
                    Visual Card
                  </button>
                )}

                <button
                  id="tab-usage-btn"
                  onClick={() => setActiveTab('usage')}
                  className={`flex items-center gap-1.5 px-3 py-1 text-xs font-semibold rounded-full transition-all cursor-pointer whitespace-nowrap ${
                    activeTab === 'usage'
                      ? 'bg-amber-500 text-stone-950 shadow-sm'
                      : 'bg-stone-100 dark:bg-stone-800 text-stone-600 dark:text-stone-300 hover:bg-stone-200 dark:hover:bg-stone-700'
                  }`}
                >
                  <Compass className="w-3 h-3" />
                  In-Context Usage
                </button>

                <button
                  id="tab-ai-ask-btn"
                  onClick={() => setActiveTab('ai_ask')}
                  className={`flex items-center gap-1.5 px-3 py-1 text-xs font-semibold rounded-full transition-all cursor-pointer whitespace-nowrap ${
                    activeTab === 'ai_ask'
                      ? 'bg-amber-500 text-stone-950 shadow-sm'
                      : 'bg-stone-100 dark:bg-stone-800 text-stone-600 dark:text-stone-300 hover:bg-stone-200 dark:hover:bg-stone-700'
                  }`}
                >
                  <MessageSquare className="w-3 h-3" />
                  Ask AI
                </button>
              </div>

              {/* Scrollable Tab Body */}
              <div className="p-4 overflow-y-auto space-y-3.5 flex-1 text-stone-800 dark:text-stone-200">
                {/* Tab: Easy Meaning */}
                {activeTab === 'meaning' && (
                  <div className="space-y-3">
                    <div className="p-3.5 rounded-xl bg-amber-500/10 dark:bg-amber-500/10 border border-amber-500/20">
                      <span className="text-[10px] uppercase tracking-wider font-bold text-amber-700 dark:text-amber-400 block mb-1">
                        Plain Language Meaning
                      </span>
                      <p className="text-sm font-medium leading-relaxed text-stone-900 dark:text-stone-100">
                        {lookupData.simpleDefinition}
                      </p>
                    </div>

                    {/* Contextual Usage Summary */}
                    <div>
                      <span className="text-[10px] uppercase tracking-wider font-bold text-stone-400 dark:text-stone-500 block mb-1">
                        How It's Used Here
                      </span>
                      <p className="text-xs text-stone-600 dark:text-stone-300 leading-relaxed bg-stone-100/70 dark:bg-stone-800/50 p-2.5 rounded-lg border border-stone-200/60 dark:border-stone-800/60">
                        {lookupData.contextualUsage}
                      </p>
                    </div>

                    {/* Synonyms & Analogy */}
                    {lookupData.synonyms && lookupData.synonyms.length > 0 && (
                      <div className="flex items-center gap-1.5 flex-wrap pt-1">
                        <span className="text-[11px] text-stone-400 font-medium mr-1">Synonyms:</span>
                        {lookupData.synonyms.map((syn, idx) => (
                          <span
                            key={idx}
                            className="text-xs px-2 py-0.5 rounded-md bg-stone-100 dark:bg-stone-800 text-stone-700 dark:text-stone-300 border border-stone-200 dark:border-stone-700"
                          >
                            {syn}
                          </span>
                        ))}
                      </div>
                    )}

                    {/* Deep Trivia / Origin */}
                    {lookupData.deepEtymologyOrFact && (
                      <div className="pt-2 border-t border-stone-200/60 dark:border-stone-800/60">
                        <span className="text-[10px] uppercase tracking-wider font-bold text-stone-400 dark:text-stone-500 block mb-0.5">
                          Origin & Root
                        </span>
                        <p className="text-xs italic text-stone-500 dark:text-stone-400">
                          {lookupData.deepEtymologyOrFact}
                        </p>
                      </div>
                    )}
                  </div>
                )}

                {/* Tab: Visual Entity Card */}
                {activeTab === 'visual' && (
                  <EntityImageCard
                    imageCard={lookupData.imageCard}
                    entityType={lookupData.entityType}
                    imageQuery={lookupData.imageQuery || lookupData.term}
                    wikimediaImage={wikimediaImage}
                    isLoadingImage={isLoadingImage}
                  />
                )}

                {/* Tab: In-Context Usage Breakdown */}
                {activeTab === 'usage' && (
                  <div className="space-y-3">
                    <div className="p-3 rounded-xl bg-stone-100 dark:bg-stone-800/80 border border-stone-200 dark:border-stone-700/80">
                      <span className="text-[10px] uppercase tracking-wider font-bold text-stone-500 block mb-1">
                        Passage Sentence
                      </span>
                      <blockquote className="text-xs italic text-stone-700 dark:text-stone-300 border-l-2 border-amber-500 pl-2.5 py-0.5">
                        "{lookupData.sentenceContext}"
                      </blockquote>
                    </div>

                    <div className="space-y-1.5">
                      <span className="text-[10px] uppercase tracking-wider font-bold text-stone-400 dark:text-stone-500 block">
                        Contextual Breakdown
                      </span>
                      <p className="text-xs text-stone-700 dark:text-stone-300 leading-relaxed">
                        {lookupData.contextualUsage}
                      </p>
                    </div>

                    {lookupData.modernAnalogy && (
                      <div className="p-3 rounded-xl bg-sky-500/10 dark:bg-sky-500/10 border border-sky-500/20 space-y-1">
                        <span className="text-[10px] uppercase tracking-wider font-bold text-sky-700 dark:text-sky-400 block">
                          Modern Analogy
                        </span>
                        <p className="text-xs text-stone-700 dark:text-stone-300">
                          {lookupData.modernAnalogy}
                        </p>
                      </div>
                    )}
                  </div>
                )}

                {/* Tab: AI Companion Q&A */}
                {activeTab === 'ai_ask' && (
                  <div className="space-y-3">
                    <form onSubmit={handleAskAI} className="space-y-2">
                      <div className="relative">
                        <input
                          type="text"
                          value={aiQuestion}
                          onChange={(e) => setAiQuestion(e.target.value)}
                          placeholder="e.g. Why did the author use this word?"
                          className="w-full text-xs px-3 py-2 pr-8 rounded-lg bg-stone-100 dark:bg-stone-800 border border-stone-200 dark:border-stone-700 text-stone-900 dark:text-stone-100 placeholder-stone-400 focus:outline-none focus:ring-1 focus:ring-amber-500"
                        />
                        <button
                          type="submit"
                          disabled={isAiLoading || !aiQuestion.trim()}
                          className="absolute right-1.5 top-1/2 -translate-y-1/2 p-1 text-amber-600 dark:text-amber-400 disabled:opacity-30 cursor-pointer"
                        >
                          {isAiLoading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Send className="w-3.5 h-3.5" />}
                        </button>
                      </div>
                    </form>

                    {aiAnswer && (
                      <div className="p-3 rounded-xl bg-stone-100 dark:bg-stone-800/80 border border-stone-200 dark:border-stone-700 text-xs leading-relaxed text-stone-800 dark:text-stone-200">
                        {aiAnswer}
                      </div>
                    )}

                    {!aiAnswer && !isAiLoading && (
                      <div className="p-3 text-center text-xs text-stone-400 dark:text-stone-500">
                        Ask any contextual question about this word or scene.
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* Bottom Quick Chips / Actions */}
              {lookupData.quickActionChips && lookupData.quickActionChips.length > 0 && (
                <div className="p-2.5 px-4 bg-stone-50 dark:bg-stone-900 border-t border-stone-200/60 dark:border-stone-800/60 flex items-center justify-between text-[11px] text-stone-400">
                  <span className="flex items-center gap-1">
                    <Layers className="w-3 h-3 text-amber-500" />
                    Suggested:
                  </span>
                  <div className="flex items-center gap-1.5 flex-wrap">
                    {lookupData.quickActionChips.slice(0, 3).map((chip, idx) => (
                      <button
                        key={idx}
                        onClick={() => {
                          if (chip.toLowerCase().includes('visual') || chip.toLowerCase().includes('image')) {
                            setActiveTab('visual');
                          } else if (chip.toLowerCase().includes('context') || chip.toLowerCase().includes('usage')) {
                            setActiveTab('usage');
                          } else {
                            setActiveTab('meaning');
                          }
                        }}
                        className="px-2 py-0.5 rounded-full bg-stone-200/70 dark:bg-stone-800 hover:bg-amber-500/20 hover:text-amber-600 dark:hover:text-amber-400 transition-colors cursor-pointer"
                      >
                        {chip}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </>
          )}
        </motion.div>
      </div>
    </div>
  );
};
