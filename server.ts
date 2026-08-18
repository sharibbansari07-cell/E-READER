import dotenv from 'dotenv';
dotenv.config();

import express from 'express';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import { GoogleGenAI, Type } from '@google/genai';

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json({ limit: '10mb' }));

  // Helper to get Gemini AI Client if API key is present
  function getGenAIClient(): GoogleGenAI | null {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
      return null;
    }
    return new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });
  }

  // Fallback contextual generator for when API key is missing or offline
  function generateFallbackLookup(
    term: string,
    sentenceContext: string,
    paragraphContext: string,
    bookTitle?: string,
    bookAuthor?: string
  ) {
    const clean = term.replace(/[^a-zA-Z0-9\s'-]/g, '').trim();
    const lower = clean.toLowerCase();
    const isCapitalized = /^[A-Z][a-z]+/.test(clean);
    const isMultiWord = clean.includes(' ');

    let type: 'named_entity' | 'difficult_word' | 'ambiguous' | 'general_phrase' = 'difficult_word';
    let entityType:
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
      | 'none' = 'none';

    let artistOrCreator: string | undefined;
    let yearOrEra: string | undefined;
    let mediumOrMaterial: string | undefined;
    let currentLocationOrMuseum: string | undefined;

    // Check for famous world paintings
    if (lower.includes('mona lisa') || lower.includes('gioconda')) {
      type = 'named_entity';
      entityType = 'painting';
      artistOrCreator = 'Leonardo da Vinci';
      yearOrEra = 'c. 1503–1519 (High Renaissance)';
      mediumOrMaterial = 'Oil on poplar wood panel';
      currentLocationOrMuseum = 'Musée du Louvre, Paris';
    } else if (lower.includes('starry night')) {
      type = 'named_entity';
      entityType = 'painting';
      artistOrCreator = 'Vincent van Gogh';
      yearOrEra = '1889 (Post-Impressionism)';
      mediumOrMaterial = 'Oil on canvas';
      currentLocationOrMuseum = 'Museum of Modern Art (MoMA), New York';
    } else if (lower.includes('pearl earring')) {
      type = 'named_entity';
      entityType = 'painting';
      artistOrCreator = 'Johannes Vermeer';
      yearOrEra = 'c. 1665 (Dutch Golden Age)';
      mediumOrMaterial = 'Oil on canvas';
      currentLocationOrMuseum = 'Mauritshuis, The Hague';
    } else if (lower.includes('last supper')) {
      type = 'named_entity';
      entityType = 'painting';
      artistOrCreator = 'Leonardo da Vinci';
      yearOrEra = '1495–1498 (High Renaissance)';
      mediumOrMaterial = 'Tempera and oil on gesso';
      currentLocationOrMuseum = 'Santa Maria delle Grazie, Milan';
    } else if (lower.includes('school of athens')) {
      type = 'named_entity';
      entityType = 'painting';
      artistOrCreator = 'Raphael';
      yearOrEra = '1509–1511 (High Renaissance)';
      mediumOrMaterial = 'Fresco';
      currentLocationOrMuseum = 'Apostolic Palace, Vatican City';
    } else if (lower.includes('david') && (lower.includes('michelangelo') || isCapitalized)) {
      type = 'named_entity';
      entityType = 'sculpture';
      artistOrCreator = 'Michelangelo Buonarroti';
      yearOrEra = '1501–1504 (Italian Renaissance)';
      mediumOrMaterial = 'Carrara marble';
      currentLocationOrMuseum = "Galleria dell'Accademia, Florence";
    } else if (lower.includes('venus de milo') || lower.includes('aphrodite of milos')) {
      type = 'named_entity';
      entityType = 'sculpture';
      artistOrCreator = 'Alexandros of Antioch';
      yearOrEra = 'c. 130–100 BC (Hellenistic Greece)';
      mediumOrMaterial = 'Parian marble';
      currentLocationOrMuseum = 'Musée du Louvre, Paris';
    } else if (lower.includes('winged victory') || lower.includes('samothrace')) {
      type = 'named_entity';
      entityType = 'sculpture';
      artistOrCreator = 'Hellenistic Sculptor';
      yearOrEra = 'c. 190 BC (Hellenistic Greece)';
      mediumOrMaterial = 'Parian marble & Lartos marble';
      currentLocationOrMuseum = 'Musée du Louvre, Paris';
    } else if (lower.includes('thinker') || lower.includes('rodin')) {
      type = 'named_entity';
      entityType = 'sculpture';
      artistOrCreator = 'Auguste Rodin';
      yearOrEra = '1904 (Bronze cast)';
      mediumOrMaterial = 'Cast bronze';
      currentLocationOrMuseum = 'Musée Rodin, Paris';
    } else if (lower.includes('pieta') || lower.includes('pietà')) {
      type = 'named_entity';
      entityType = 'sculpture';
      artistOrCreator = 'Michelangelo Buonarroti';
      yearOrEra = '1498–1499 (High Renaissance)';
      mediumOrMaterial = 'Carrara marble';
      currentLocationOrMuseum = "St. Peter's Basilica, Vatican City";
    } else if (lower.includes('rosetta stone')) {
      type = 'named_entity';
      entityType = 'artifact';
      yearOrEra = '196 BC (Ptolemaic Egypt)';
      mediumOrMaterial = 'Granodiorite stele';
      currentLocationOrMuseum = 'British Museum, London';
    } else if (lower.includes('parthenon') || lower.includes('acropolis')) {
      type = 'named_entity';
      entityType = 'landmark';
      yearOrEra = '447–432 BC (Classical Greece)';
      mediumOrMaterial = 'Pentelic marble';
      currentLocationOrMuseum = 'Acropolis of Athens, Greece';
    } else if (lower.includes('colosseum') || lower.includes('flavian amphitheatre')) {
      type = 'named_entity';
      entityType = 'landmark';
      yearOrEra = '70–80 AD (Roman Empire)';
      mediumOrMaterial = 'Travertine limestone, tuff, and brick-faced concrete';
      currentLocationOrMuseum = 'Rome, Italy';
    } else if (lower.includes('taj mahal')) {
      type = 'named_entity';
      entityType = 'landmark';
      yearOrEra = '1632–1653 (Mughal Empire)';
      mediumOrMaterial = 'Ivory-white marble';
      currentLocationOrMuseum = 'Agra, Uttar Pradesh, India';
    } else if (lower.includes('sphinx') || lower.includes('pyramid')) {
      type = 'named_entity';
      entityType = 'monument';
      yearOrEra = 'c. 2500 BC (Old Kingdom Egypt)';
      mediumOrMaterial = 'Limestone bedrock';
      currentLocationOrMuseum = 'Giza Plateau, Egypt';
    } else if (isCapitalized || isMultiWord) {
      type = 'named_entity';
      if (
        lower.includes('bay') ||
        lower.includes('island') ||
        lower.includes('street') ||
        lower.includes('city') ||
        lower.includes('river') ||
        lower.includes('palace') ||
        lower.includes('castle')
      ) {
        entityType = 'place';
      } else {
        entityType = 'person';
      }
    }

    const simpleDef =
      type === 'named_entity'
        ? entityType === 'painting'
          ? `A celebrated world masterpiece painting by ${artistOrCreator || 'a master artist'}, renowned in art history.`
          : entityType === 'sculpture'
          ? `An iconic historical sculpture sculpted by ${artistOrCreator || 'a master sculptor'}, celebrated worldwide.`
          : entityType === 'landmark' || entityType === 'monument' || entityType === 'place'
          ? `A world-renowned historical site and architectural wonder located in ${currentLocationOrMuseum || 'world history'}.`
          : `A notable ${entityType.replace(/_/g, ' ')} featured in ${bookTitle || 'world history and literature'}.`
        : `Refers to the concept or literary quality of "${clean}" in this passage.`;

    return {
      id: `lookup_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
      term,
      normalizedTerm: clean,
      type,
      entityType,
      phonetic: `/${clean.toLowerCase()}/`,
      partOfSpeech: isCapitalized ? 'proper noun' : isMultiWord ? 'phrase' : 'noun / adjective',
      simpleDefinition: simpleDef,
      contextualUsage: sentenceContext
        ? `In this passage: "${sentenceContext.trim()}"`
        : `Used to describe key atmospheric and historical details in the scene.`,
      historicalPeriodOrCategory: yearOrEra || (bookTitle ? `Context from ${bookTitle}` : 'World History & Art'),
      deepEtymologyOrFact: artistOrCreator
        ? `Created by ${artistOrCreator} during the ${yearOrEra || 'historic era'}. Held today at ${currentLocationOrMuseum || 'a world museum'}.`
        : `A key historical and literary entity providing rich context to the reading experience.`,
      imageQuery: clean,
      imageCard:
        type === 'named_entity'
          ? {
              title: clean,
              oneSentenceBio: `${clean}${artistOrCreator ? ` by ${artistOrCreator}` : ''}${yearOrEra ? ` (${yearOrEra})` : ''}.`,
              keyFacts: [
                artistOrCreator ? `Created by ${artistOrCreator} (${yearOrEra || 'Historical era'}).` : `Celebrated in world history and art.`,
                currentLocationOrMuseum ? `Preserved at ${currentLocationOrMuseum}.` : `Significant landmark/entity in global culture.`,
                mediumOrMaterial ? `Medium: ${mediumOrMaterial}.` : `Features prominently in historical records.`,
              ],
              category:
                entityType === 'painting'
                  ? 'Masterpiece Painting'
                  : entityType === 'sculpture'
                  ? 'Classical / Historic Sculpture'
                  : entityType === 'landmark' || entityType === 'monument'
                  ? 'Historical Landmark'
                  : entityType === 'place'
                  ? 'Geographic Setting'
                  : 'Historical Entity',
              artistOrCreator,
              yearOrEra,
              mediumOrMaterial,
              currentLocationOrMuseum,
            }
          : undefined,
      quickActionChips: ['Easy Meaning', 'Visual Image', 'Museum Details', 'In-Context Usage', 'Ask AI'],
      synonyms: [],
      sentenceContext: sentenceContext || term,
      bookTitle,
      timestamp: Date.now(),
    };
  }

  // Health check endpoint
  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok', timestamp: Date.now() });
  });

  // Wikipedia / Wikimedia / Art Museums Multi-Source Image Search & Entity Resolver
  app.get('/api/images/search', async (req, res) => {
    try {
      const query = ((req.query.q as string) || '').trim();
      if (!query) {
        return res.json({ found: false, images: [] });
      }

      const cleanQuery = query.replace(/[^\w\s,'()\-–—]/g, '').trim();
      const gallery: any[] = [];
      let primaryResult: any = null;

      // 1. First attempt: Wikipedia REST Summary API
      try {
        const titleVariants = [
          cleanQuery.replace(/\s+/g, '_'),
          cleanQuery,
          // Common art & sculpture disambiguations
          `${cleanQuery}_(painting)`.replace(/\s+/g, '_'),
          `${cleanQuery}_(sculpture)`.replace(/\s+/g, '_'),
          `${cleanQuery}_(Michelangelo)`.replace(/\s+/g, '_'),
          `${cleanQuery}_(Leonardo)`.replace(/\s+/g, '_'),
        ];

        for (const variant of titleVariants) {
          if (primaryResult) break;
          try {
            const restUrl = `https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(variant)}`;
            const restRes = await fetch(restUrl, {
              headers: {
                'User-Agent': 'ContextAwareReaderApp/1.0 (https://ai.studio; art-reader@example.com)',
              },
            });

            if (restRes.ok) {
              const summaryData = await restRes.json();
              if (
                summaryData.type !== 'https://mediawiki.org/wiki/HyperSwitch/errors/not_found' &&
                summaryData.title &&
                summaryData.type !== 'disambiguation'
              ) {
                const imageUrl = summaryData.originalimage?.source || summaryData.thumbnail?.source;
                if (imageUrl) {
                  primaryResult = {
                    found: true,
                    title: summaryData.title,
                    imageUrl,
                    thumbnailUrl: summaryData.thumbnail?.source || imageUrl,
                    caption: summaryData.description || summaryData.title,
                    summary: summaryData.extract ? summaryData.extract.substring(0, 380) : '',
                    sourceUrl:
                      summaryData.content_urls?.desktop?.page ||
                      `https://en.wikipedia.org/wiki/${encodeURIComponent(summaryData.title)}`,
                    coordinates: summaryData.coordinates,
                    source: 'Wikipedia Verified Encyclopedia',
                  };
                  gallery.push(primaryResult);
                  break;
                }
              }
            }
          } catch (e) {
            // continue
          }
        }
      } catch (restErr) {
        console.warn('REST summary query error:', restErr);
      }

      // 2. Second attempt: Wikipedia Action API with full pageimages, extracts, and coordinates
      if (!primaryResult) {
        try {
          const wikiUrl = `https://en.wikipedia.org/w/api.php?action=query&format=json&origin=*&redirects=1&prop=pageimages|extracts|info|coordinates&inprop=url&piprop=original|thumbnail&pithumbsize=1200&exintro=1&explaintext=1&titles=${encodeURIComponent(cleanQuery)}`;
          const wikiRes = await fetch(wikiUrl, {
            headers: {
              'User-Agent': 'ContextAwareReaderApp/1.0 (https://ai.studio; art-reader@example.com)',
            },
          });

          if (wikiRes.ok) {
            const wikiData = await wikiRes.json();
            const pages = wikiData.query?.pages || {};
            for (const key of Object.keys(pages)) {
              if (key !== '-1') {
                const page = pages[key];
                const imageUrl = page.original?.source || page.thumbnail?.source;
                if (imageUrl) {
                  primaryResult = {
                    found: true,
                    title: page.title,
                    imageUrl,
                    thumbnailUrl: page.thumbnail?.source || imageUrl,
                    caption: page.title,
                    summary: page.extract ? page.extract.substring(0, 380) : '',
                    sourceUrl: page.fullurl || `https://en.wikipedia.org/wiki/${encodeURIComponent(page.title)}`,
                    coordinates: page.coordinates?.[0],
                    source: 'Wikipedia & Wikimedia Commons',
                  };
                  gallery.push(primaryResult);
                  break;
                }
              }
            }
          }
        } catch (wikiErr) {
          console.warn('Wiki action API error:', wikiErr);
        }
      }

      // 3. Search Art Institute of Chicago Open API for world art masterpieces
      try {
        const articUrl = `https://api.artic.edu/api/v1/artworks/search?q=${encodeURIComponent(cleanQuery)}&limit=3&fields=id,title,image_id,artist_display,date_display,medium_display,place_of_origin`;
        const articRes = await fetch(articUrl, {
          headers: { 'User-Agent': 'ContextAwareReaderApp/1.0' },
        });
        if (articRes.ok) {
          const articData = await articRes.json();
          const items = articData.data || [];
          for (const item of items) {
            if (item.image_id) {
              const fullImg = `https://www.artic.edu/iiif/2/${item.image_id}/full/843,/0/default.jpg`;
              const thumbImg = `https://www.artic.edu/iiif/2/${item.image_id}/full/400,/0/default.jpg`;
              const artItem = {
                imageUrl: fullImg,
                thumbnailUrl: thumbImg,
                title: item.title,
                caption: `${item.title}${item.artist_display ? ` - ${item.artist_display}` : ''}`,
                description: `${item.medium_display || 'Artwork'} (${item.date_display || 'Historical'}). ${item.place_of_origin ? `Origin: ${item.place_of_origin}.` : ''}`,
                authorOrArtist: item.artist_display,
                dateOrEra: item.date_display,
                medium: item.medium_display,
                locationOrMuseum: 'Art Institute of Chicago Collection',
                sourceUrl: `https://www.artic.edu/artworks/${item.id}`,
                source: 'Art Institute of Chicago Open Museum',
              };
              gallery.push(artItem);
              if (!primaryResult) {
                primaryResult = {
                  found: true,
                  ...artItem,
                  summary: artItem.description,
                };
              }
            }
          }
        }
      } catch (artErr) {
        // continue
      }

      // 4. Search Wikimedia Commons for photographic & sculpture / painting repository images
      try {
        const searchQueries = [
          cleanQuery,
          `${cleanQuery} sculpture`,
          `${cleanQuery} painting`,
          `${cleanQuery} landmark`,
        ];

        const commonsUrl = `https://commons.wikimedia.org/w/api.php?action=query&generator=search&gsrsearch=${encodeURIComponent(cleanQuery)}&gsrnamespace=6&prop=imageinfo&iiprop=url|size|mime|extmetadata&iiurlwidth=1200&format=json&origin=*&gsrlimit=6`;
        const commonsRes = await fetch(commonsUrl, {
          headers: {
            'User-Agent': 'ContextAwareReaderApp/1.0 (https://ai.studio; art-reader@example.com)',
          },
        });

        if (commonsRes.ok) {
          const commonsData = await commonsRes.json();
          const commonsPages = commonsData.query?.pages || {};
          for (const key of Object.keys(commonsPages)) {
            const page = commonsPages[key];
            const imageInfo = page.imageinfo?.[0];
            if (imageInfo && (imageInfo.thumburl || imageInfo.url)) {
              // Filter out tiny icons, flags, or non-visual files
              const mime = imageInfo.mime || '';
              if (mime.startsWith('image/')) {
                const cleanTitle = (page.title || '')
                  .replace(/^File:/i, '')
                  .replace(/\.[^.]+$/, '')
                  .replace(/_/g, ' ');
                
                const meta = imageInfo.extmetadata || {};
                const artist = meta.Artist?.value?.replace(/<[^>]*>?/gm, '') || undefined;
                const date = meta.DateTimeOriginal?.value || meta.DateTime?.value || undefined;
                const desc = meta.ImageDescription?.value?.replace(/<[^>]*>?/gm, '')?.substring(0, 200) || cleanTitle;

                const commonsItem = {
                  imageUrl: imageInfo.url || imageInfo.thumburl,
                  thumbnailUrl: imageInfo.thumburl || imageInfo.url,
                  title: cleanTitle,
                  caption: cleanTitle,
                  description: desc,
                  authorOrArtist: artist,
                  dateOrEra: date,
                  sourceUrl:
                    imageInfo.descriptionurl ||
                    `https://commons.wikimedia.org/wiki/${encodeURIComponent(page.title)}`,
                  source: 'Wikimedia Commons Master High-Res Collection',
                };

                // Add to gallery if not duplicate
                if (!gallery.some((g) => g.imageUrl === commonsItem.imageUrl)) {
                  gallery.push(commonsItem);
                }

                if (!primaryResult) {
                  primaryResult = {
                    found: true,
                    ...commonsItem,
                    summary: desc,
                  };
                }
              }
            }
          }
        }
      } catch (commonsErr) {
        console.warn('Commons query error:', commonsErr);
      }

      if (primaryResult) {
        return res.json({
          found: true,
          ...primaryResult,
          gallery: gallery.slice(0, 5),
        });
      }

      return res.json({
        found: false,
        message: 'No direct Wikimedia or museum image found.',
      });
    } catch (err: any) {
      console.error('Image search error:', err);
      res.json({ found: false, message: 'Image search service temporarily unavailable' });
    }
  });

  // Smart Contextual Detection & Routing with Gemini
  app.post('/api/context/lookup', async (req, res) => {
    try {
      const { term, sentenceContext, paragraphContext, bookTitle, bookAuthor } = req.body;

      if (!term || typeof term !== 'string') {
        return res.status(400).json({ error: 'Term parameter is required' });
      }

      const client = getGenAIClient();

      if (!client) {
        // Return instant intelligent contextual fallback if API key is not yet configured
        const fallback = generateFallbackLookup(term, sentenceContext || '', paragraphContext || '', bookTitle, bookAuthor);
        return res.json(fallback);
      }

      const prompt = `Analyze this word, phrase, painting, sculpture, person, or historical landmark within its reading context:
Selected Term / Phrase: "${term}"
Sentence Context: "${sentenceContext || term}"
Paragraph / Surrounding Context: "${paragraphContext || sentenceContext || ''}"
Book Information: "${bookTitle ? `${bookTitle} by ${bookAuthor || 'Unknown'}` : 'Document / Literary Work'}"

Task:
1. Classify the term into one of:
   - "named_entity" (specific person, historical figure, painting, sculpture, artwork, artifact, monument, architecture, place, city, country, mountain, river, building, ship, organization, or historical event)
   - "difficult_word" (advanced, archaic, literary, technical, or rare vocabulary word)
   - "ambiguous" (multiple distinct meanings or could be either a common noun or a proper name)
   - "general_phrase" (idiom, expression, or multi-word concept)

2. Determine entityType precisely:
   - "painting": Famous painting, fresco, canvas, altarpiece, portrait, or painted artwork (e.g. Mona Lisa, Starry Night, Girl with a Pearl Earring, The Last Supper, Guernica, The Birth of Venus, The Night Watch, The School of Athens).
   - "sculpture": Famous sculpture, statue, marble carving, bronze bust, relief, or plastic art (e.g. David by Michelangelo, Venus de Milo, Winged Victory of Samothrace, The Thinker, Pietà, Bust of Nefertiti, Apollo and Daphne).
   - "artwork": General artwork, mosaic, tapestry (e.g. Bayeux Tapestry), or master visual work.
   - "artifact": Ancient historical artifact, relic, manuscript, or archaeological treasure (e.g. Rosetta Stone, Dead Sea Scrolls, Tutankhamun's Mask, Parthenon Marbles).
   - "monument": Historic monument, obelisk, statue monument, sphinx, pyramid, or tomb (e.g. Great Sphinx of Giza, Christ the Redeemer, Statue of Liberty).
   - "architecture": Famous palace, cathedral, temple, castle, bridge, or architectural masterpiece (e.g. Versailles, Parthenon, Colosseum, Taj Mahal, Alhambra, Notre-Dame, Hagia Sophia).
   - "place": City, country, island, river, mountain, valley, or geographic setting.
   - "landmark": Famous geographic or urban landmark.
   - "historic_figure": Major world historical figure, philosopher, monarch, general, artist, or scholar (e.g. Julius Caesar, Cleopatra, Leonardo da Vinci, Napoleon, Alexander the Great, Michelangelo, Socrates, Queen Victoria).
   - "person": Character or individual in the narrative.
   - "event": Famous battle, revolution, treaty, or historical era (e.g. Renaissance, French Revolution, Great War).
   - "object", "concept", "organization", or "none".

3. Image Search Title ("imageQuery"):
   - CRITICAL: Provide the EXACT canonical Wikipedia article title or search term that directly returns the genuine, high-resolution visual photograph, painting, sculpture, or monument on Wikipedia / Wikimedia Commons.
   - For paintings: Use canonical title (e.g. "Mona Lisa", "The Starry Night", "The Last Supper (Leonardo)", "The Birth of Venus", "Girl with a Pearl Earring", "The School of Athens", "The Night Watch").
   - For sculptures: Use canonical title (e.g. "David (Michelangelo)", "Venus de Milo", "Winged Victory of Samothrace", "The Thinker (sculpture)", "Pietà (Michelangelo)", "Nefertiti bust", "Apollo and Daphne (Bernini)").
   - For historical places/landmarks: Use exact canonical landmark name (e.g. "Colosseum", "Palace of Versailles", "Taj Mahal", "Parthenon", "Great Sphinx of Giza", "Alhambra").
   - For historical figures: Use canonical full name (e.g. "Julius Caesar", "Cleopatra", "Leonardo da Vinci", "Napoleon", "Michelangelo").

4. Provide:
   - "normalizedTerm": Base dictionary form or canonical entity name.
   - "simpleDefinition": Clear, grade-school plain English explanation (1-2 sentences).
   - "contextualUsage": Explain explicitly how this word/entity is used right here in this specific sentence and passage.
   - "phonetic": Standard phonetic pronunciation guide.
   - "partOfSpeech": e.g. "proper noun", "masterpiece painting", "classical sculpture", "historical landmark", "noun", "adjective".
   - "deepEtymologyOrFact": Engaging trivia, historical origin, or artistic provenance.
   - "imageCard":
       - "title": Clean display title.
       - "oneSentenceBio": Concise 1-sentence bio or description with historical dates/artist if applicable.
       - "keyFacts": [2-3 fascinating facts, including artist, creation era, medium, and current museum/location where relevant].
       - "category": e.g. "High Renaissance Painting", "Classical Greek Sculpture", "Ancient Roman Landmark", "Historical Figure".
       - "artistOrCreator": Artist/sculptor/architect if applicable (e.g. "Leonardo da Vinci", "Michelangelo", "Auguste Rodin").
       - "yearOrEra": Year/era created or lived (e.g. "1501–1504", "c. 130 BC", "1889").
       - "mediumOrMaterial": Material or medium (e.g. "Carrara marble", "Oil on canvas", "Limestone and granite", "Bronze").
       - "currentLocationOrMuseum": Current museum or city (e.g. "Musée du Louvre, Paris", "Galleria dell'Accademia, Florence", "Rome, Italy").
   - "quickActionChips": 3 to 4 quick action chips (e.g. ["Easy Meaning", "Visual Artwork", "Museum Details", "In-Context Usage"]).
   - "synonyms": 2 to 4 accessible synonyms or related terms.`;

      try {
        const response = await client.models.generateContent({
          model: 'gemini-3.7-flash',
          contents: prompt,
          config: {
            systemInstruction:
              'You are an expert art historian, encyclopedic scholar, linguist, and contextual reading companion. You analyze paintings, sculptures, world history figures, landmarks, and vocabulary with supreme precision, visual depth, and museum-grade accuracy.',
            responseMimeType: 'application/json',
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                term: { type: Type.STRING },
                normalizedTerm: { type: Type.STRING },
                type: {
                  type: Type.STRING,
                  enum: ['named_entity', 'difficult_word', 'ambiguous', 'general_phrase'],
                },
                entityType: {
                  type: Type.STRING,
                  enum: [
                    'person',
                    'historic_figure',
                    'place',
                    'landmark',
                    'monument',
                    'painting',
                    'sculpture',
                    'artwork',
                    'artifact',
                    'architecture',
                    'event',
                    'object',
                    'concept',
                    'organization',
                    'none',
                  ],
                },
                phonetic: { type: Type.STRING },
                partOfSpeech: { type: Type.STRING },
                simpleDefinition: { type: Type.STRING },
                contextualUsage: { type: Type.STRING },
                historicalPeriodOrCategory: { type: Type.STRING },
                deepEtymologyOrFact: { type: Type.STRING },
                imageQuery: { type: Type.STRING },
                imageCard: {
                  type: Type.OBJECT,
                  properties: {
                    title: { type: Type.STRING },
                    oneSentenceBio: { type: Type.STRING },
                    keyFacts: {
                      type: Type.ARRAY,
                      items: { type: Type.STRING },
                    },
                    category: { type: Type.STRING },
                    artistOrCreator: { type: Type.STRING },
                    yearOrEra: { type: Type.STRING },
                    mediumOrMaterial: { type: Type.STRING },
                    currentLocationOrMuseum: { type: Type.STRING },
                  },
                },
                quickActionChips: {
                  type: Type.ARRAY,
                  items: { type: Type.STRING },
                },
                synonyms: {
                  type: Type.ARRAY,
                  items: { type: Type.STRING },
                },
                modernAnalogy: { type: Type.STRING },
              },
              required: [
                'term',
                'normalizedTerm',
                'type',
                'entityType',
                'phonetic',
                'partOfSpeech',
                'simpleDefinition',
                'contextualUsage',
                'deepEtymologyOrFact',
                'imageQuery',
              ],
            },
          },
        });

        const rawJson = response.text?.trim() || '{}';
        const parsed = JSON.parse(rawJson);

        const result = {
          ...parsed,
          id: `lookup_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
          sentenceContext: sentenceContext || term,
          bookTitle,
          timestamp: Date.now(),
        };

        return res.json(result);
      } catch (geminiError: any) {
        console.error('Gemini API call error:', geminiError);
        // Fallback gracefully to high quality algorithmic result
        const fallback = generateFallbackLookup(term, sentenceContext || '', paragraphContext || '', bookTitle, bookAuthor);
        return res.json(fallback);
      }
    } catch (err: any) {
      console.error('Context lookup handler error:', err);
      const fallback = generateFallbackLookup(
        req.body?.term || 'term',
        req.body?.sentenceContext || '',
        req.body?.paragraphContext || '',
        req.body?.bookTitle,
        req.body?.bookAuthor
      );
      res.json(fallback);
    }
  });

  // Interactive AI Reader Companion - Q&A on passages
  app.post('/api/ai/ask', async (req, res) => {
    try {
      const { question, passage, bookTitle, bookAuthor } = req.body;

      if (!question || !passage) {
        return res.status(400).json({ error: 'Question and passage are required' });
      }

      const client = getGenAIClient();

      if (!client) {
        return res.json({
          answer: `In this passage from ${bookTitle || 'the book'}, the text explores key themes of the scene. The excerpt highlights: "${passage.substring(0, 150)}..." To answer "${question}": Note how the author uses vivid imagery to set the mood and convey character perspective.`,
        });
      }

      const prompt = `You are a helpful and erudite reading companion for "${bookTitle || 'a book'}" by ${bookAuthor || 'the author'}.
Passage:
"""
${passage}
"""

Reader's Question: "${question}"

Provide a clear, insightful, beautifully formatted explanation (2-3 concise paragraphs or bullet points). Focus on literary themes, character motivations, historical context, or clarifying difficult subtext.`;

      const response = await client.models.generateContent({
        model: 'gemini-3.7-flash',
        contents: prompt,
      });

      res.json({
        answer: response.text || 'Unable to generate an answer at this time.',
      });
    } catch (err: any) {
      console.error('AI ask error:', err);
      res.json({
        answer: `In ${req.body?.bookTitle || 'this book'}, the author uses this passage to build atmosphere and narrative pacing. Key elements in the text focus on character perception and literary tone.`,
      });
    }
  });

  // Vite middleware setup
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Context-Aware E-Book Reader running on http://localhost:${PORT}`);
  });
}

startServer();

