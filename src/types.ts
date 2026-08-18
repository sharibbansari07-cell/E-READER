export type EntityType = 
  | 'person'
  | 'historic_figure'
  | 'place'
  | 'landmark'
  | 'monument'
  | 'painting'
  | 'sculpture'
  | 'artwork'
  | 'artifact'
  | 'architecture'
  | 'event'
  | 'object'
  | 'concept'
  | 'organization'
  | 'none';

export type TermClassification = 
  | 'named_entity'
  | 'difficult_word'
  | 'ambiguous'
  | 'general_phrase';

export interface VisualGalleryItem {
  imageUrl: string;
  thumbnailUrl?: string;
  caption?: string;
  description?: string;
  sourceUrl?: string;
  source?: string;
  authorOrArtist?: string;
  dateOrEra?: string;
  medium?: string;
  locationOrMuseum?: string;
  coordinates?: { lat: number; lon: number };
}

export interface ImageCardData {
  title: string;
  oneSentenceBio: string;
  keyFacts: string[];
  category: string;
  imageUrl?: string;
  imageCaption?: string;
  sourceUrl?: string;
  artistOrCreator?: string;
  yearOrEra?: string;
  mediumOrMaterial?: string;
  currentLocationOrMuseum?: string;
  coordinates?: { lat: number; lon: number };
  gallery?: VisualGalleryItem[];
}

export interface ContextLookupResult {
  id: string;
  term: string;
  normalizedTerm: string;
  type: TermClassification;
  entityType: EntityType;
  phonetic: string;
  partOfSpeech: string;
  simpleDefinition: string;
  contextualUsage: string;
  historicalPeriodOrCategory?: string;
  deepEtymologyOrFact: string;
  imageQuery: string;
  imageCard?: ImageCardData;
  quickActionChips: string[];
  synonyms: string[];
  modernAnalogy?: string;
  sentenceContext: string;
  bookId?: string;
  bookTitle?: string;
  timestamp: number;
  isSaved?: boolean;
}

export interface BookChapter {
  id: string;
  title: string;
  content: string; // Plain text or clean paragraphs
  wordCount: number;
}

export interface Book {
  id: string;
  title: string;
  author: string;
  coverImage?: string;
  description: string;
  year?: string;
  genre?: string;
  chapters: BookChapter[];
  totalWords: number;
  isCustom?: boolean;
  uploadedAt?: number;
}

export type ReaderTheme = 
  | 'light'
  | 'sepia'
  | 'slate'
  | 'forest'
  | 'navy'
  | 'oled';

export type ReaderFontFamily = 
  | 'serif'
  | 'sans'
  | 'dyslexic'
  | 'mono';

export type ReadingMode = 'continuous' | 'paginated';

export interface ReaderSettings {
  theme: ReaderTheme;
  fontFamily: ReaderFontFamily;
  fontSize: number; // in px, e.g. 18
  lineHeight: number; // e.g. 1.7
  marginWidth: 'compact' | 'normal' | 'wide';
  textAlign: 'left' | 'justify';
  readingMode: ReadingMode;
  autoLookupHighlight: boolean;
  highlightSavedWords: boolean;
}

export type HighlightColor = 'yellow' | 'green' | 'pink' | 'blue' | 'purple';

export interface SavedHighlight {
  id: string;
  bookId: string;
  bookTitle?: string;
  chapterId: string;
  chapterTitle: string;
  text: string;
  note?: string;
  color: HighlightColor;
  createdAt: number;
  paragraphIndex?: number;
}

export interface Bookmark {
  id: string;
  bookId: string;
  chapterId: string;
  chapterTitle: string;
  snippet: string;
  percentage: number;
  createdAt: number;
}

export interface ReadingProgress {
  bookId: string;
  currentChapterId: string;
  scrollPercentage: number;
  scrollTop?: number;
  currentPageIndex?: number;
  lastReadTimestamp: number;
}

export interface TextToken {
  id: string;
  text: string;
  cleanWord: string;
  isWord: boolean;
  sentenceIndex: number;
  paragraphIndex: number;
}

export interface TokenizedParagraph {
  index: number;
  tokens: TextToken[];
  fullText: string;
}
