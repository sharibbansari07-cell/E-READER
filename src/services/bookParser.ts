import JSZip from 'jszip';
import * as pdfjsLib from 'pdfjs-dist';
import { Book, BookChapter } from '../types';

// Configure pdfjs worker to reliably load in browser
try {
  pdfjsLib.GlobalWorkerOptions.workerSrc = `https://unpkg.com/pdfjs-dist@${pdfjsLib.version || '4.10.38'}/build/pdf.worker.min.mjs`;
} catch (e) {
  console.warn('PDF.js worker setup warning:', e);
}

/**
 * Parses uploaded PDF files, extracting pages, headers, and structured paragraphs.
 */
export async function parsePdfFile(file: File): Promise<Book> {
  const arrayBuffer = await file.arrayBuffer();
  const loadingTask = pdfjsLib.getDocument({ data: new Uint8Array(arrayBuffer) });
  const pdfDoc = await loadingTask.promise;
  const numPages = pdfDoc.numPages;

  let title = file.name.replace(/\.pdf$/i, '').replace(/[-_]/g, ' ');
  let author = 'Uploaded Author';
  let description = `PDF Document with ${numPages} pages`;

  // Try extracting PDF metadata
  try {
    const meta = await pdfDoc.getMetadata();
    const info = meta.info as any;
    if (info) {
      if (info.Title && typeof info.Title === 'string' && info.Title.trim().length > 1) {
        title = info.Title.trim();
      }
      if (info.Author && typeof info.Author === 'string' && info.Author.trim().length > 1) {
        author = info.Author.trim();
      }
      if (info.Subject && typeof info.Subject === 'string') {
        description = info.Subject.trim();
      }
    }
  } catch (err) {
    console.warn('Could not read PDF metadata:', err);
  }

  interface PageData {
    pageNumber: number;
    text: string;
    wordCount: number;
    heading?: string;
  }

  const pagesData: PageData[] = [];

  for (let pageNum = 1; pageNum <= numPages; pageNum++) {
    const page = await pdfDoc.getPage(pageNum);
    const textContent = await page.getTextContent();
    
    // Sort text items by vertical position (top to bottom) and horizontal (left to right)
    const items = textContent.items as any[];
    if (!items || items.length === 0) continue;

    // Group items by line based on approximate y-coordinate
    let lastY: number | null = null;
    let pageLines: string[] = [];
    let currentLine = '';
    let potentialHeading = '';

    for (const item of items) {
      const str = item.str || '';
      if (!str.trim()) continue;

      const y = item.transform ? Math.round(item.transform[5]) : 0;
      const fontSize = item.transform ? Math.abs(item.transform[0]) : 12;

      // If Y difference is noticeable, start a new line
      if (lastY !== null && Math.abs(y - lastY) > 5) {
        if (currentLine.trim()) {
          pageLines.push(currentLine.trim());
        }
        currentLine = str;
      } else {
        currentLine += (currentLine ? ' ' : '') + str;
      }
      lastY = y;

      // Detect potential chapter heading from early prominent text
      if (!potentialHeading && fontSize > 14 && /^(chapter|part|section|act|book|\d+|[ivxlcdm]+)/i.test(str.trim())) {
        potentialHeading = str.trim();
      }
    }

    if (currentLine.trim()) {
      pageLines.push(currentLine.trim());
    }

    // Combine lines into clean paragraphs
    const fullPageText = pageLines.join('\n\n');
    const wordCount = fullPageText.split(/\s+/).filter(Boolean).length;

    if (fullPageText.trim().length > 10) {
      pagesData.push({
        pageNumber: pageNum,
        text: fullPageText,
        wordCount,
        heading: potentialHeading,
      });
    }
  }

  const chapters: BookChapter[] = [];

  // Group pages into chapters or 3-page reading units
  if (pagesData.length <= 4) {
    // Short PDF: each page is a chapter
    pagesData.forEach((p) => {
      chapters.push({
        id: `pdf_page_${p.pageNumber}`,
        title: p.heading || `Page ${p.pageNumber}`,
        content: p.text,
        wordCount: p.wordCount,
      });
    });
  } else {
    // Group by detected chapter headings, or in batches of 2-3 pages
    let currentChapterPages: PageData[] = [];
    let currentChapterTitle = pagesData[0]?.heading || 'Chapter 1';
    let chapterNum = 1;

    for (let i = 0; i < pagesData.length; i++) {
      const page = pagesData[i];
      const isNewChapter = i > 0 && page.heading && page.heading !== currentChapterPages[0]?.heading;
      const isTooLong = currentChapterPages.length >= 4;

      if ((isNewChapter || isTooLong) && currentChapterPages.length > 0) {
        const combinedContent = currentChapterPages.map(p => `--- Page ${p.pageNumber} ---\n\n${p.text}`).join('\n\n');
        const totalWords = currentChapterPages.reduce((s, p) => s + p.wordCount, 0);

        chapters.push({
          id: `pdf_ch_${chapterNum}`,
          title: currentChapterTitle,
          content: combinedContent,
          wordCount: totalWords,
        });

        chapterNum++;
        currentChapterPages = [page];
        currentChapterTitle = page.heading || `Section ${chapterNum} (Pages ${page.pageNumber}-${Math.min(numPages, page.pageNumber + 2)})`;
      } else {
        currentChapterPages.push(page);
      }
    }

    if (currentChapterPages.length > 0) {
      const combinedContent = currentChapterPages.map(p => `--- Page ${p.pageNumber} ---\n\n${p.text}`).join('\n\n');
      const totalWords = currentChapterPages.reduce((s, p) => s + p.wordCount, 0);

      chapters.push({
        id: `pdf_ch_${chapterNum}`,
        title: currentChapterTitle,
        content: combinedContent,
        wordCount: totalWords,
      });
    }
  }

  const totalWords = chapters.reduce((sum, ch) => sum + ch.wordCount, 0);

  return {
    id: `pdf_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
    title,
    author,
    description: `PDF document with ${numPages} pages (~${totalWords.toLocaleString()} words).`,
    chapters: chapters.length > 0 ? chapters : [{
      id: 'pdf_empty_1',
      title: 'Page 1',
      content: 'Could not extract readable text from this PDF.',
      wordCount: 10,
    }],
    totalWords,
    isCustom: true,
    uploadedAt: Date.now(),
  };
}

export async function parseTextFile(file: File): Promise<Book> {
  const text = await file.text();
  const title = file.name.replace(/\.[^/.]+$/, '').replace(/[-_]/g, ' ');

  // Split into chapters using regex for standard chapter headings
  const chapterRegex = /(?:^|\n)(?:(?:#+\s+)?(?:Chapter|Part|Section|Book|Act)\s+([0-9IVXLCDM]+|[A-Za-z]+)[:\s\.\-]*([^\n]*))/gi;
  
  const matches: { index: number; title: string }[] = [];
  let match;
  while ((match = chapterRegex.exec(text)) !== null) {
    const chapterName = match[0].trim().replace(/^#+\s*/, '');
    matches.push({
      index: match.index,
      title: chapterName || `Chapter ${matches.length + 1}`,
    });
  }

  const chapters: BookChapter[] = [];

  if (matches.length > 1) {
    for (let i = 0; i < matches.length; i++) {
      const startIndex = matches[i].index;
      const endIndex = i + 1 < matches.length ? matches[i + 1].index : text.length;
      const rawContent = text.slice(startIndex, endIndex).trim();
      
      const cleanedContent = rawContent.replace(/^(?:#+\s*)?(?:Chapter|Part|Section|Book|Act)[^\n]*\n+/i, '').trim();

      chapters.push({
        id: `ch_${i + 1}`,
        title: matches[i].title,
        content: cleanedContent || rawContent,
        wordCount: rawContent.split(/\s+/).filter(Boolean).length,
      });
    }
  } else {
    // If no explicit chapters found, divide into ~1,500 word reading parts
    const paragraphs = text.split(/\n\s*\n+/);
    let currentChunk: string[] = [];
    let currentWords = 0;
    let partNum = 1;

    for (const p of paragraphs) {
      const words = p.split(/\s+/).filter(Boolean).length;
      if (currentWords + words > 1800 && currentChunk.length > 0) {
        const chunkContent = currentChunk.join('\n\n');
        chapters.push({
          id: `part_${partNum}`,
          title: `Part ${partNum}`,
          content: chunkContent,
          wordCount: currentWords,
        });
        partNum++;
        currentChunk = [p];
        currentWords = words;
      } else {
        currentChunk.push(p);
        currentWords += words;
      }
    }

    if (currentChunk.length > 0) {
      const chunkContent = currentChunk.join('\n\n');
      chapters.push({
        id: `part_${partNum}`,
        title: partNum === 1 ? 'Full Text' : `Part ${partNum}`,
        content: chunkContent,
        wordCount: currentWords,
      });
    }
  }

  const totalWords = chapters.reduce((sum, ch) => sum + ch.wordCount, 0);

  return {
    id: `book_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
    title,
    author: 'Uploaded Document',
    description: `Uploaded from ${file.name} (${chapters.length} chapters, ~${totalWords.toLocaleString()} words)`,
    chapters,
    totalWords,
    isCustom: true,
    uploadedAt: Date.now(),
  };
}

export async function parseEpubFile(file: File): Promise<Book> {
  const zip = new JSZip();
  const zipContent = await zip.loadAsync(file);

  // 1. Read container.xml to locate the OPF file
  const containerXml = await zipContent.file('META-INF/container.xml')?.async('text');
  let opfPath = 'OEBPS/content.opf';

  if (containerXml) {
    const fullPathMatch = containerXml.match(/full-path="([^"]+)"/i);
    if (fullPathMatch && fullPathMatch[1]) {
      opfPath = fullPathMatch[1];
    }
  }

  const opfDir = opfPath.includes('/') ? opfPath.substring(0, opfPath.lastIndexOf('/') + 1) : '';
  const opfContent = await zipContent.file(opfPath)?.async('text');

  let title = file.name.replace(/\.epub$/i, '');
  let author = 'Unknown Author';
  let description = 'EPUB E-Book';

  const manifest = new Map<string, string>();
  const spineOrder: string[] = [];

  if (opfContent) {
    const titleMatch = opfContent.match(/<dc:title[^>]*>(.*?)<\/dc:title>/i);
    if (titleMatch && titleMatch[1]) title = titleMatch[1].trim();

    const authorMatch = opfContent.match(/<dc:creator[^>]*>(.*?)<\/dc:creator>/i);
    if (authorMatch && authorMatch[1]) author = authorMatch[1].trim();

    const descMatch = opfContent.match(/<dc:description[^>]*>(.*?)<\/dc:description>/i);
    if (descMatch && descMatch[1]) description = descMatch[1].replace(/<[^>]+>/g, '').trim();

    const itemRegex = /<item\s+[^>]*id="([^"]+)"[^>]*href="([^"]+)"/gi;
    let itemMatch;
    while ((itemMatch = itemRegex.exec(opfContent)) !== null) {
      manifest.set(itemMatch[1], itemMatch[2]);
    }
    const itemRegex2 = /<item\s+[^>]*href="([^"]+)"[^>]*id="([^"]+)"/gi;
    while ((itemMatch = itemRegex2.exec(opfContent)) !== null) {
      manifest.set(itemMatch[2], itemMatch[1]);
    }

    const itemrefRegex = /<itemref\s+[^>]*idref="([^"]+)"/gi;
    let spineMatch;
    while ((spineMatch = itemrefRegex.exec(opfContent)) !== null) {
      spineOrder.push(spineMatch[1]);
    }
  }

  const chapters: BookChapter[] = [];
  let chapterIndex = 1;

  for (const idref of spineOrder) {
    const href = manifest.get(idref);
    if (!href) continue;

    const resolvedPath = (opfDir + decodeURIComponent(href)).replace(/\/+/g, '/');
    const chapterFile = zipContent.file(resolvedPath) || zipContent.file(href);
    
    if (chapterFile) {
      const htmlContent = await chapterFile.async('text');
      
      const parser = new DOMParser();
      const doc = parser.parseFromString(htmlContent, 'text/html');

      const scripts = doc.querySelectorAll('script, style, noscript');
      scripts.forEach(s => s.remove());

      const heading = doc.querySelector('h1, h2, h3, title')?.textContent?.trim() || `Chapter ${chapterIndex}`;

      const paragraphs = Array.from(doc.querySelectorAll('p, div.para, blockquote, section'))
        .map(el => el.textContent?.trim())
        .filter(t => Boolean(t && t.length > 5));

      const cleanText = paragraphs.length > 0 ? paragraphs.join('\n\n') : doc.body.textContent?.trim() || '';

      if (cleanText.length > 50) {
        chapters.push({
          id: `epub_ch_${chapterIndex}`,
          title: heading,
          content: cleanText,
          wordCount: cleanText.split(/\s+/).filter(Boolean).length,
        });
        chapterIndex++;
      }
    }
  }

  if (chapters.length === 0) {
    const htmlFiles = Object.keys(zipContent.files).filter(f => /\.(xhtml|html|htm)$/i.test(f) && !f.includes('toc'));
    for (const f of htmlFiles) {
      const fileObj = zipContent.file(f);
      if (fileObj) {
        const raw = await fileObj.async('text');
        const parser = new DOMParser();
        const doc = parser.parseFromString(raw, 'text/html');
        const text = doc.body.textContent?.trim() || '';
        if (text.length > 50) {
          chapters.push({
            id: `epub_file_${chapterIndex}`,
            title: doc.querySelector('h1, h2, h3')?.textContent?.trim() || `Section ${chapterIndex}`,
            content: text,
            wordCount: text.split(/\s+/).filter(Boolean).length,
          });
          chapterIndex++;
        }
      }
    }
  }

  const totalWords = chapters.reduce((sum, ch) => sum + ch.wordCount, 0);

  return {
    id: `book_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
    title,
    author,
    description: description || `Imported EPUB book with ${chapters.length} chapters.`,
    chapters: chapters.length > 0 ? chapters : [{
      id: 'fallback_ch_1',
      title: 'Beginning',
      content: 'Could not extract chapters from this EPUB format.',
      wordCount: 10,
    }],
    totalWords,
    isCustom: true,
    uploadedAt: Date.now(),
  };
}
