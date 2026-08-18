import React, { useRef, useState, useEffect } from 'react';
import { TokenizedParagraph, TextToken, ReaderSettings, SavedHighlight, HighlightColor } from '../types';
import { Sparkles, Image as ImageIcon, BookOpen, Volume2, Highlighter, Trash2, Check, MessageSquare } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface InteractiveTextRendererProps {
  paragraphs: TokenizedParagraph[];
  settings: ReaderSettings;
  activeTokenId: string | null;
  savedWordsMap: Set<string>;
  highlights?: SavedHighlight[];
  onTokenClick: (token: TextToken, sentenceContext: string, paragraphText: string, elementRect?: DOMRect) => void;
  onPhraseSelect: (phrase: string, sentenceContext: string, paragraphText: string, elementRect?: DOMRect) => void;
  onSaveHighlight?: (text: string, color: HighlightColor, paragraphIndex?: number) => void;
  onDeleteHighlight?: (highlightId: string) => void;
}

const HIGHLIGHT_COLOR_CLASSES: Record<HighlightColor, { bg: string; border: string; text: string; dot: string }> = {
  yellow: {
    bg: 'bg-yellow-200/70 dark:bg-yellow-500/30',
    border: 'border-b-2 border-yellow-400 dark:border-yellow-500',
    text: 'text-stone-900 dark:text-stone-100',
    dot: 'bg-yellow-400',
  },
  green: {
    bg: 'bg-emerald-200/70 dark:bg-emerald-500/30',
    border: 'border-b-2 border-emerald-400 dark:border-emerald-500',
    text: 'text-stone-900 dark:text-stone-100',
    dot: 'bg-emerald-500',
  },
  pink: {
    bg: 'bg-rose-200/70 dark:bg-rose-500/30',
    border: 'border-b-2 border-rose-400 dark:border-rose-500',
    text: 'text-stone-900 dark:text-stone-100',
    dot: 'bg-rose-500',
  },
  blue: {
    bg: 'bg-sky-200/70 dark:bg-sky-500/30',
    border: 'border-b-2 border-sky-400 dark:border-sky-500',
    text: 'text-stone-900 dark:text-stone-100',
    dot: 'bg-sky-500',
  },
  purple: {
    bg: 'bg-purple-200/70 dark:bg-purple-500/30',
    border: 'border-b-2 border-purple-400 dark:border-purple-500',
    text: 'text-stone-900 dark:text-stone-100',
    dot: 'bg-purple-500',
  },
};

export const InteractiveTextRenderer: React.FC<InteractiveTextRendererProps> = ({
  paragraphs,
  settings,
  activeTokenId,
  savedWordsMap,
  highlights = [],
  onTokenClick,
  onPhraseSelect,
  onSaveHighlight,
  onDeleteHighlight,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const [selectionPopup, setSelectionPopup] = useState<{
    visible: boolean;
    text: string;
    sentence: string;
    paragraph: string;
    paragraphIndex?: number;
    x: number;
    y: number;
  } | null>(null);

  const [highlightToast, setHighlightToast] = useState<string | null>(null);

  // Monitor user mouse/touch text selection for multi-word highlighting
  useEffect(() => {
    const handleSelectionChange = () => {
      const selection = window.getSelection();
      if (!selection || selection.isCollapsed || !containerRef.current) {
        setSelectionPopup(null);
        return;
      }

      const selectedText = selection.toString().trim();
      if (!selectedText || selectedText.length < 2) {
        return;
      }

      const range = selection.getRangeAt(0);
      // Ensure selection is inside reader container
      if (!containerRef.current.contains(range.commonAncestorContainer)) {
        return;
      }

      const rect = range.getBoundingClientRect();

      // Find surrounding paragraph and its index
      let node: Node | null = range.startContainer;
      let paragraphText = selectedText;
      let pIndex: number | undefined;

      while (node && node !== containerRef.current) {
        if (node.nodeType === Node.ELEMENT_NODE && (node as HTMLElement).dataset?.paragraphIndex !== undefined) {
          paragraphText = (node as HTMLElement).innerText || selectedText;
          pIndex = Number((node as HTMLElement).dataset.paragraphIndex);
          break;
        }
        node = node.parentNode;
      }

      // Sentence context around the selection
      const sentences = paragraphText.split(/(?<=[.?!])\s+/);
      const matchedSentence = sentences.find(s => s.includes(selectedText)) || selectedText;

      setSelectionPopup({
        visible: true,
        text: selectedText,
        sentence: matchedSentence,
        paragraph: paragraphText,
        paragraphIndex: pIndex,
        x: rect.left + rect.width / 2,
        y: rect.top - 14,
      });
    };

    document.addEventListener('selectionchange', handleSelectionChange);
    return () => {
      document.removeEventListener('selectionchange', handleSelectionChange);
    };
  }, []);

  const handleCreateHighlight = (color: HighlightColor) => {
    if (!selectionPopup || !onSaveHighlight) return;

    onSaveHighlight(selectionPopup.text, color, selectionPopup.paragraphIndex);
    setHighlightToast(`Highlighted & saved to vault (${color})`);
    setTimeout(() => setHighlightToast(null), 2500);

    setSelectionPopup(null);
    window.getSelection()?.removeAllRanges();
  };

  const handleFloatingAction = (type: 'lookup' | 'visual' | 'speak') => {
    if (!selectionPopup) return;

    if (type === 'speak') {
      if ('speechSynthesis' in window) {
        window.speechSynthesis.cancel();
        const utter = new SpeechSynthesisUtterance(selectionPopup.text);
        utter.rate = 0.95;
        window.speechSynthesis.speak(utter);
      }
      return;
    }

    onPhraseSelect(
      selectionPopup.text,
      selectionPopup.sentence,
      selectionPopup.paragraph
    );
    setSelectionPopup(null);
    window.getSelection()?.removeAllRanges();
  };

  const getFontFamilyClass = () => {
    switch (settings.fontFamily) {
      case 'sans':
        return 'font-sans';
      case 'mono':
        return 'font-mono tracking-tight';
      case 'dyslexic':
        return 'font-sans tracking-wide';
      case 'serif':
      default:
        return 'font-serif';
    }
  };

  // Helper to test if a token's surrounding context matches a saved highlight
  const getHighlightForToken = (token: TextToken, fullParagraphText: string): SavedHighlight | undefined => {
    if (!highlights || highlights.length === 0) return undefined;
    return highlights.find(h => {
      return fullParagraphText.includes(h.text) && h.text.toLowerCase().includes(token.cleanWord.toLowerCase());
    });
  };

  return (
    <div
      ref={containerRef}
      id="reader-text-container"
      className={`relative select-text transition-colors duration-200 ${getFontFamilyClass()}`}
      style={{
        fontSize: `${settings.fontSize}px`,
        lineHeight: settings.lineHeight,
        textAlign: settings.textAlign,
      }}
    >
      {/* Toast Notification when line is highlighted */}
      <AnimatePresence>
        {highlightToast && (
          <motion.div
            initial={{ opacity: 0, y: -10, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -10 }}
            className="fixed top-16 left-1/2 -translate-x-1/2 z-50 px-4 py-2 rounded-full bg-stone-900 text-stone-100 dark:bg-stone-100 dark:text-stone-900 shadow-xl text-xs font-semibold flex items-center gap-2 border border-stone-700 dark:border-stone-300"
          >
            <Check className="w-4 h-4 text-emerald-400 dark:text-emerald-600" />
            <span>{highlightToast}</span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Floating Multi-Word Highlight & Action Pill */}
      <AnimatePresence>
        {selectionPopup && selectionPopup.visible && (
          <motion.div
            initial={{ opacity: 0, y: 8, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
            transition={{ duration: 0.15 }}
            className="fixed z-40 transform -translate-x-1/2 -translate-y-full shadow-2xl rounded-2xl bg-stone-900/95 text-stone-100 border border-stone-700/90 p-1.5 flex items-center gap-1.5 backdrop-blur-md"
            style={{
              left: `${Math.max(160, Math.min(window.innerWidth - 160, selectionPopup.x))}px`,
              top: `${selectionPopup.y}px`,
            }}
          >
            {/* Color Highlight Quick Palette */}
            <div className="flex items-center gap-1 px-1.5 py-0.5 rounded-xl bg-stone-800/80 border border-stone-700/50">
              <Highlighter className="w-3.5 h-3.5 text-stone-400 mr-0.5" />
              {(['yellow', 'green', 'pink', 'blue', 'purple'] as HighlightColor[]).map((c) => (
                <button
                  key={c}
                  onClick={() => handleCreateHighlight(c)}
                  className={`w-4 h-4 rounded-full ${HIGHLIGHT_COLOR_CLASSES[c].dot} hover:scale-125 transition-transform cursor-pointer shadow-xs`}
                  title={`Highlight & Save in ${c}`}
                />
              ))}
            </div>

            {/* Analyze & Meaning */}
            <button
              id="selection-inspect-btn"
              onClick={() => handleFloatingAction('lookup')}
              className="flex items-center gap-1.5 px-2.5 py-1 text-xs font-semibold rounded-xl bg-amber-500 text-stone-950 hover:bg-amber-400 transition-colors shadow-sm cursor-pointer whitespace-nowrap"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>Meaning</span>
            </button>

            {/* Visual Card */}
            <button
              id="selection-visual-btn"
              onClick={() => handleFloatingAction('lookup')}
              className="flex items-center gap-1.5 px-2 py-1 text-xs font-medium rounded-xl bg-stone-800 hover:bg-stone-700 text-stone-200 transition-colors cursor-pointer whitespace-nowrap"
            >
              <ImageIcon className="w-3.5 h-3.5 text-sky-400" />
              <span className="hidden sm:inline">Visual</span>
            </button>

            {/* Pronounce */}
            <button
              id="selection-speak-btn"
              onClick={() => handleFloatingAction('speak')}
              className="p-1.5 rounded-xl text-stone-400 hover:text-stone-100 hover:bg-stone-800 transition-colors cursor-pointer"
              title="Pronounce phrase"
            >
              <Volume2 className="w-3.5 h-3.5" />
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Structured Paragraphs & Tokens */}
      {paragraphs.map((paragraph) => {
        // Check if this whole paragraph contains any saved highlights
        const paragraphHighlights = highlights.filter(h => paragraph.fullText.includes(h.text));

        return (
          <p
            key={`para_${paragraph.index}`}
            id={`paragraph_${paragraph.index}`}
            data-paragraph-index={paragraph.index}
            className="mb-6 leading-relaxed relative"
          >
            {paragraph.tokens.map((token) => {
              if (!token.isWord) {
                return (
                  <span key={token.id} className="select-text opacity-90">
                    {token.text}
                  </span>
                );
              }

              const cleanLower = token.cleanWord.toLowerCase();
              const isSavedWord = settings.highlightSavedWords && savedWordsMap.has(cleanLower);
              const isActive = activeTokenId === token.id;

              // Check if token falls inside a saved highlight passage
              const matchedHighlight = paragraphHighlights.find(h => 
                h.text.toLowerCase().includes(token.cleanWord.toLowerCase())
              );

              const highlightStyle = matchedHighlight
                ? HIGHLIGHT_COLOR_CLASSES[matchedHighlight.color || 'yellow']
                : null;

              return (
                <span
                  key={token.id}
                  id={`token_${token.id}`}
                  role="button"
                  tabIndex={0}
                  aria-label={`Inspect ${token.text}`}
                  onClick={(e) => {
                    e.stopPropagation();
                    const target = e.currentTarget;
                    const rect = target.getBoundingClientRect();
                    
                    // Extract sentence context
                    const sentences = paragraph.fullText.split(/(?<=[.?!])\s+/);
                    const sentenceContext = sentences[token.sentenceIndex] || paragraph.fullText;

                    onTokenClick(token, sentenceContext, paragraph.fullText, rect);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      const target = e.currentTarget;
                      const rect = target.getBoundingClientRect();
                      const sentences = paragraph.fullText.split(/(?<=[.?!])\s+/);
                      const sentenceContext = sentences[token.sentenceIndex] || paragraph.fullText;
                      onTokenClick(token, sentenceContext, paragraph.fullText, rect);
                    }
                  }}
                  className={`inline rounded transition-all duration-150 cursor-pointer select-text px-0.5 -mx-0.5 relative group ${
                    isActive
                      ? 'bg-amber-400/40 dark:bg-amber-400/30 text-amber-950 dark:text-amber-100 font-medium ring-2 ring-amber-500/50 shadow-sm'
                      : highlightStyle
                      ? `${highlightStyle.bg} ${highlightStyle.border} ${highlightStyle.text} rounded-none font-medium`
                      : isSavedWord
                      ? 'underline decoration-amber-500/80 decoration-wavy decoration-1 underline-offset-4 hover:bg-amber-500/15'
                      : 'hover:bg-black/5 dark:hover:bg-white/10 hover:text-amber-800 dark:hover:text-amber-300'
                  }`}
                >
                  {token.text}
                  {isSavedWord && !highlightStyle && (
                    <span className="inline-block w-1.5 h-1.5 rounded-full bg-amber-500 ml-0.5 align-super" />
                  )}
                  {matchedHighlight && matchedHighlight.note && (
                    <span
                      title={`Note: ${matchedHighlight.note}`}
                      className="inline-block w-1.5 h-1.5 rounded-full bg-amber-600 dark:bg-amber-400 ml-0.5 align-super"
                    />
                  )}
                </span>
              );
            })}
          </p>
        );
      })}
    </div>
  );
};
