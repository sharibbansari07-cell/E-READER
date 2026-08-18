import { ContextLookupResult, ReaderSettings, Bookmark, ReadingProgress, Book, SavedHighlight } from '../types';

const DB_NAME = 'ContextReaderDB';
const DB_VERSION = 2;

const STORES = {
  LOOKUPS: 'lookups',
  VOCABULARY: 'vocabulary',
  BOOKMARKS: 'bookmarks',
  HIGHLIGHTS: 'highlights',
  PROGRESS: 'progress',
  SETTINGS: 'settings',
  CUSTOM_BOOKS: 'custom_books',
};

// Open or initialize IndexedDB
function openDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof window === 'undefined' || !window.indexedDB) {
      reject(new Error('IndexedDB not supported'));
      return;
    }

    const request = window.indexedDB.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = (event) => {
      const db = (event.target as IDBOpenDBRequest).result;

      // Lookups store: key is normalizedTerm_bookId or id
      if (!db.objectStoreNames.contains(STORES.LOOKUPS)) {
        const lookupStore = db.createObjectStore(STORES.LOOKUPS, { keyPath: 'id' });
        lookupStore.createIndex('normalizedTerm', 'normalizedTerm', { unique: false });
        lookupStore.createIndex('timestamp', 'timestamp', { unique: false });
      }

      // Vocabulary vault store
      if (!db.objectStoreNames.contains(STORES.VOCABULARY)) {
        const vocabStore = db.createObjectStore(STORES.VOCABULARY, { keyPath: 'id' });
        vocabStore.createIndex('normalizedTerm', 'normalizedTerm', { unique: false });
        vocabStore.createIndex('type', 'type', { unique: false });
      }

      // Bookmarks store
      if (!db.objectStoreNames.contains(STORES.BOOKMARKS)) {
        const bookmarkStore = db.createObjectStore(STORES.BOOKMARKS, { keyPath: 'id' });
        bookmarkStore.createIndex('bookId', 'bookId', { unique: false });
      }

      // Highlights store
      if (!db.objectStoreNames.contains(STORES.HIGHLIGHTS)) {
        const highlightStore = db.createObjectStore(STORES.HIGHLIGHTS, { keyPath: 'id' });
        highlightStore.createIndex('bookId', 'bookId', { unique: false });
        highlightStore.createIndex('chapterId', 'chapterId', { unique: false });
        highlightStore.createIndex('createdAt', 'createdAt', { unique: false });
      }

      // Reading progress store
      if (!db.objectStoreNames.contains(STORES.PROGRESS)) {
        db.createObjectStore(STORES.PROGRESS, { keyPath: 'bookId' });
      }

      // Reader Settings store
      if (!db.objectStoreNames.contains(STORES.SETTINGS)) {
        db.createObjectStore(STORES.SETTINGS, { keyPath: 'id' });
      }

      // Custom uploaded books store
      if (!db.objectStoreNames.contains(STORES.CUSTOM_BOOKS)) {
        db.createObjectStore(STORES.CUSTOM_BOOKS, { keyPath: 'id' });
      }
    };

    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

// In-memory / LocalStorage fallback caches
const memoryCache = new Map<string, ContextLookupResult>();

export const StorageService = {
  // Save or update a lookup result
  async saveLookup(lookup: ContextLookupResult): Promise<void> {
    const key = lookup.normalizedTerm.toLowerCase();
    memoryCache.set(key, lookup);

    try {
      const db = await openDB();
      const tx = db.transaction(STORES.LOOKUPS, 'readwrite');
      const store = tx.objectStore(STORES.LOOKUPS);
      store.put(lookup);
      
      // Also cache in localStorage for instant sync
      try {
        const recentJson = localStorage.getItem('context_reader_recent_lookups') || '[]';
        const recent: ContextLookupResult[] = JSON.parse(recentJson);
        const filtered = recent.filter(r => r.normalizedTerm.toLowerCase() !== key).slice(0, 49);
        filtered.unshift(lookup);
        localStorage.setItem('context_reader_recent_lookups', JSON.stringify(filtered));
      } catch (e) {
        // localStorage quota ignore
      }
    } catch (err) {
      console.warn('Storage saveLookup fallback to memory:', err);
    }
  },

  // Get cached lookup for a term
  async getCachedLookup(term: string): Promise<ContextLookupResult | null> {
    const key = term.trim().toLowerCase();
    if (memoryCache.has(key)) {
      return memoryCache.get(key) || null;
    }

    try {
      // Check localStorage first for instant hit
      const recentJson = localStorage.getItem('context_reader_recent_lookups');
      if (recentJson) {
        const recent: ContextLookupResult[] = JSON.parse(recentJson);
        const found = recent.find(r => r.normalizedTerm.toLowerCase() === key || r.term.toLowerCase() === key);
        if (found) {
          memoryCache.set(key, found);
          return found;
        }
      }

      const db = await openDB();
      const tx = db.transaction(STORES.LOOKUPS, 'readonly');
      const store = tx.objectStore(STORES.LOOKUPS);
      const index = store.index('normalizedTerm');

      return new Promise((resolve) => {
        const req = index.get(key);
        req.onsuccess = () => {
          const res = req.result || null;
          if (res) memoryCache.set(key, res);
          resolve(res);
        };
        req.onerror = () => resolve(null);
      });
    } catch (err) {
      return null;
    }
  },

  // Vocabulary Management
  async saveToVocabulary(lookup: ContextLookupResult): Promise<void> {
    const updated = { ...lookup, isSaved: true };
    await this.saveLookup(updated);

    try {
      const db = await openDB();
      const tx = db.transaction(STORES.VOCABULARY, 'readwrite');
      tx.objectStore(STORES.VOCABULARY).put(updated);
    } catch (err) {
      console.warn('Storage saveToVocabulary error:', err);
    }
  },

  async removeFromVocabulary(id: string): Promise<void> {
    try {
      const db = await openDB();
      const tx = db.transaction(STORES.VOCABULARY, 'readwrite');
      tx.objectStore(STORES.VOCABULARY).delete(id);
    } catch (err) {
      console.warn('Storage removeFromVocabulary error:', err);
    }
  },

  async getVocabulary(): Promise<ContextLookupResult[]> {
    try {
      const db = await openDB();
      const tx = db.transaction(STORES.VOCABULARY, 'readonly');
      const store = tx.objectStore(STORES.VOCABULARY);

      return new Promise((resolve) => {
        const req = store.getAll();
        req.onsuccess = () => resolve(req.result || []);
        req.onerror = () => resolve([]);
      });
    } catch (err) {
      // Fallback from localStorage
      try {
        const recentJson = localStorage.getItem('context_reader_recent_lookups') || '[]';
        const recent: ContextLookupResult[] = JSON.parse(recentJson);
        return recent.filter(r => r.isSaved);
      } catch (e) {
        return [];
      }
    }
  },

  // Reader Settings
  getSettings(): ReaderSettings {
    const defaultSettings: ReaderSettings = {
      theme: 'sepia',
      fontFamily: 'serif',
      fontSize: 19,
      lineHeight: 1.75,
      marginWidth: 'normal',
      textAlign: 'left',
      readingMode: 'continuous',
      autoLookupHighlight: true,
      highlightSavedWords: true,
    };

    try {
      const saved = localStorage.getItem('context_reader_settings');
      if (saved) {
        return { ...defaultSettings, ...JSON.parse(saved) };
      }
    } catch (e) {
      // ignore
    }
    return defaultSettings;
  },

  saveSettings(settings: ReaderSettings): void {
    try {
      localStorage.setItem('context_reader_settings', JSON.stringify(settings));
    } catch (e) {
      // ignore
    }
  },

  // Reading Progress
  saveProgress(progress: ReadingProgress): void {
    try {
      localStorage.setItem(`context_reader_progress_${progress.bookId}`, JSON.stringify(progress));
    } catch (e) {
      // ignore
    }
  },

  getProgress(bookId: string): ReadingProgress | null {
    try {
      const saved = localStorage.getItem(`context_reader_progress_${bookId}`);
      return saved ? JSON.parse(saved) : null;
    } catch (e) {
      return null;
    }
  },

  // Bookmarks
  getBookmarks(bookId: string): Bookmark[] {
    try {
      const saved = localStorage.getItem(`context_reader_bookmarks_${bookId}`);
      return saved ? JSON.parse(saved) : [];
    } catch (e) {
      return [];
    }
  },

  saveBookmark(bookmark: Bookmark): void {
    const list = this.getBookmarks(bookmark.bookId);
    list.unshift(bookmark);
    try {
      localStorage.setItem(`context_reader_bookmarks_${bookmark.bookId}`, JSON.stringify(list));
    } catch (e) {
      // ignore
    }
  },

  removeBookmark(bookId: string, bookmarkId: string): void {
    const list = this.getBookmarks(bookId).filter(b => b.id !== bookmarkId);
    try {
      localStorage.setItem(`context_reader_bookmarks_${bookId}`, JSON.stringify(list));
    } catch (e) {
      // ignore
    }
  },

  // Highlights & Quotes Management
  getHighlights(bookId: string): SavedHighlight[] {
    try {
      const saved = localStorage.getItem(`context_reader_highlights_${bookId}`);
      return saved ? JSON.parse(saved) : [];
    } catch (e) {
      return [];
    }
  },

  getAllHighlights(): SavedHighlight[] {
    try {
      const all: SavedHighlight[] = [];
      for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i);
        if (key && key.startsWith('context_reader_highlights_')) {
          const raw = localStorage.getItem(key);
          if (raw) {
            try {
              const list: SavedHighlight[] = JSON.parse(raw);
              all.push(...list);
            } catch (e) {
              // ignore
            }
          }
        }
      }
      return all.sort((a, b) => b.createdAt - a.createdAt);
    } catch (e) {
      return [];
    }
  },

  async saveHighlight(highlight: SavedHighlight): Promise<void> {
    const list = this.getHighlights(highlight.bookId);
    const existingIndex = list.findIndex(h => h.id === highlight.id);
    if (existingIndex >= 0) {
      list[existingIndex] = highlight;
    } else {
      list.unshift(highlight);
    }

    try {
      localStorage.setItem(`context_reader_highlights_${highlight.bookId}`, JSON.stringify(list));
    } catch (e) {
      // ignore
    }

    try {
      const db = await openDB();
      const tx = db.transaction(STORES.HIGHLIGHTS, 'readwrite');
      tx.objectStore(STORES.HIGHLIGHTS).put(highlight);
    } catch (err) {
      console.warn('saveHighlight IndexedDB fallback:', err);
    }
  },

  async removeHighlight(bookId: string, highlightId: string): Promise<void> {
    const list = this.getHighlights(bookId).filter(h => h.id !== highlightId);
    try {
      localStorage.setItem(`context_reader_highlights_${bookId}`, JSON.stringify(list));
    } catch (e) {
      // ignore
    }

    try {
      const db = await openDB();
      const tx = db.transaction(STORES.HIGHLIGHTS, 'readwrite');
      tx.objectStore(STORES.HIGHLIGHTS).delete(highlightId);
    } catch (err) {
      console.warn('removeHighlight IndexedDB fallback:', err);
    }
  },

  async updateHighlightNote(bookId: string, highlightId: string, note: string, color?: SavedHighlight['color']): Promise<void> {
    const list = this.getHighlights(bookId);
    const item = list.find(h => h.id === highlightId);
    if (item) {
      item.note = note;
      if (color) item.color = color;
      await this.saveHighlight(item);
    }
  },

  // Custom Books
  async saveCustomBook(book: Book): Promise<void> {
    try {
      const db = await openDB();
      const tx = db.transaction(STORES.CUSTOM_BOOKS, 'readwrite');
      tx.objectStore(STORES.CUSTOM_BOOKS).put(book);
    } catch (err) {
      console.warn('saveCustomBook error:', err);
    }
  },

  async getCustomBooks(): Promise<Book[]> {
    try {
      const db = await openDB();
      const tx = db.transaction(STORES.CUSTOM_BOOKS, 'readonly');
      const store = tx.objectStore(STORES.CUSTOM_BOOKS);
      return new Promise((resolve) => {
        const req = store.getAll();
        req.onsuccess = () => resolve(req.result || []);
        req.onerror = () => resolve([]);
      });
    } catch (err) {
      return [];
    }
  },

  async deleteCustomBook(bookId: string): Promise<void> {
    try {
      const db = await openDB();
      const tx = db.transaction(STORES.CUSTOM_BOOKS, 'readwrite');
      tx.objectStore(STORES.CUSTOM_BOOKS).delete(bookId);
    } catch (err) {
      console.warn('deleteCustomBook error:', err);
    }
  },
};
