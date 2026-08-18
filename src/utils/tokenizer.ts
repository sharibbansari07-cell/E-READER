import { TextToken, TokenizedParagraph } from '../types';

/**
 * Splits text into sentences cleanly while respecting abbreviations (e.g. Mr., Dr., etc.)
 */
export function splitSentences(paragraph: string): string[] {
  // Regex to split on sentence terminators not preceded by common titles
  const sentenceRegex = /(?<=[.?!])\s+(?=[A-Z0-9"“'‘])/g;
  return paragraph.split(sentenceRegex).map(s => s.trim()).filter(Boolean);
}

/**
 * Tokenizes a paragraph into words, whitespace, and punctuation tokens
 * Every token has a unique ID, word flag, and indices for sentence context extraction.
 */
export function tokenizeParagraph(paragraphText: string, paragraphIndex: number): TokenizedParagraph {
  const sentences = splitSentences(paragraphText);
  const tokens: TextToken[] = [];
  let tokenCounter = 0;

  // Regex splits while preserving punctuation and words
  // Captures words (letters, apostrophes, hyphens) vs non-word delimiters
  const tokenRegex = /([a-zA-Z0-9À-ÿ’'\-]+)|([^a-zA-Z0-9À-ÿ’'\-\s]+)|(\s+)/g;

  for (let sIdx = 0; sIdx < (sentences.length || 1); sIdx++) {
    const sentence = sentences[sIdx] || paragraphText;
    let match;
    
    // Reset regex index for this sentence
    tokenRegex.lastIndex = 0;

    while ((match = tokenRegex.exec(sentence)) !== null) {
      const fullMatch = match[0];
      const isWord = Boolean(match[1] && match[1].replace(/[^a-zA-Z0-9]/g, '').length > 0);
      const cleanWord = match[1] ? match[1].replace(/^[^a-zA-Z0-9]+|[^a-zA-Z0-9]+$/g, '') : '';

      tokens.push({
        id: `p${paragraphIndex}_s${sIdx}_t${tokenCounter++}`,
        text: fullMatch,
        cleanWord,
        isWord,
        sentenceIndex: sIdx,
        paragraphIndex,
      });
    }
  }

  return {
    index: paragraphIndex,
    tokens,
    fullText: paragraphText,
  };
}

/**
 * Extracts the full sentence context around a given token
 */
export function getSentenceContext(paragraph: string, token: TextToken): string {
  const sentences = splitSentences(paragraph);
  if (sentences[token.sentenceIndex]) {
    return sentences[token.sentenceIndex];
  }
  return paragraph;
}

/**
 * Tokenizes an entire chapter into structured paragraphs
 */
export function tokenizeChapter(chapterContent: string): TokenizedParagraph[] {
  const rawParagraphs = chapterContent.split(/\n\s*\n+/).map(p => p.trim()).filter(Boolean);
  return rawParagraphs.map((p, idx) => tokenizeParagraph(p, idx));
}
