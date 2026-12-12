import { isPublished, isUpcoming, publishTimestamp } from './publishDate';

interface MarkdownFile {
  frontmatter: Record<string, any>;
  content: string;
}

export const parseMarkdown = (markdownContent: string): MarkdownFile => {
  const frontmatterRegex = /^---\s*\n([\s\S]*?)\n---\s*\n([\s\S]*)$/;
  const match = markdownContent.match(frontmatterRegex);
  
  if (!match) {
    return {
      frontmatter: {},
      content: markdownContent
    };
  }
  
  const [, frontmatterStr, content] = match;
  const frontmatter: Record<string, any> = {};
  
  // Parse YAML-like frontmatter (supports arrays and one level of nested objects)
  const lines = frontmatterStr.split('\n');
  let currentKey = '';
  let isArray = false;
  let isObject = false;

  const parseScalar = (raw: string): any => {
    const v = raw.replace(/^"(.*)"$/, '$1');
    if (v === 'null') return null;
    if (v === 'true') return true;
    if (v === 'false') return false;
    if (v.startsWith('[') && v.endsWith(']')) {
      try { return JSON.parse(v); } catch { /* fall through */ }
    }
    const num = Number(v);
    return isNaN(num) || v === '' ? v : num;
  };

  for (const line of lines) {
    const trimmedLine = line.trim();
    if (!trimmedLine) continue;

    const isIndented = line.startsWith('  ') || line.startsWith('\t');

    if (isIndented && isObject && currentKey && trimmedLine.includes(':')) {
      // Nested object field
      const colonIndex = trimmedLine.indexOf(':');
      const key = trimmedLine.substring(0, colonIndex).trim();
      const value = trimmedLine.substring(colonIndex + 1).trim();
      if (typeof frontmatter[currentKey] !== 'object' || Array.isArray(frontmatter[currentKey])) {
        frontmatter[currentKey] = {};
      }
      frontmatter[currentKey][key] = parseScalar(value);
    } else if (isIndented && isArray && currentKey && trimmedLine.startsWith('- ')) {
      // Array item
      frontmatter[currentKey].push(parseScalar(trimmedLine.substring(2)));
    } else if (!isIndented && trimmedLine.includes(':')) {
      // Top-level key
      const colonIndex = trimmedLine.indexOf(':');
      const key = trimmedLine.substring(0, colonIndex).trim();
      const value = trimmedLine.substring(colonIndex + 1).trim();
      currentKey = key;
      if (value === '') {
        // Will be determined by next indented line
        isArray = false;
        isObject = false;
        frontmatter[key] = null;
      } else {
        isArray = false;
        isObject = false;
        frontmatter[key] = parseScalar(value);
      }
    } else if (isIndented && trimmedLine.startsWith('- ')) {
      // First array item — init array
      if (!isArray) { isArray = true; isObject = false; frontmatter[currentKey] = []; }
      frontmatter[currentKey].push(parseScalar(trimmedLine.substring(2)));
    } else if (isIndented && trimmedLine.includes(':')) {
      // First object field — init object
      if (!isObject) { isObject = true; isArray = false; frontmatter[currentKey] = {}; }
      const colonIndex = trimmedLine.indexOf(':');
      const key = trimmedLine.substring(0, colonIndex).trim();
      const value = trimmedLine.substring(colonIndex + 1).trim();
      frontmatter[currentKey][key] = parseScalar(value);
    }
  }
  
  return {
    frontmatter,
    content: content.trim()
  };
};

// Dynamic content loaders using import.meta.glob
const loadContentFromFiles = async (pattern: string, transform: (data: any, slug: string) => any) => {
  const modules = import.meta.glob('/src/content/**/*.md', { as: 'raw', eager: true });
  const items = [];
  
  for (const [path, content] of Object.entries(modules)) {
    if (path.includes(pattern)) {
      const slug = path.split('/').pop()?.replace('.md', '') || '';
      const parsed = parseMarkdown(content as string);
      const item = transform(parsed, slug);
      items.push(item);
    }
  }
  
  // Tri du plus récent au plus ancien, heure de sortie comprise.
  return items.sort(
    (a, b) =>
      publishTimestamp(b.publishedAt || b.pubDate || b.testedDate, b.publishedTime) -
      publishTimestamp(a.publishedAt || a.pubDate || a.testedDate, a.publishedTime)
  );
};

export const loadTutorials = async () => {
  return loadContentFromFiles('/tutorials/', (parsed, slug) => ({
    id: slug,
    slug,
    title: parsed.frontmatter.title,
    description: parsed.frontmatter.description,
    publishedAt: parsed.frontmatter.pubDate,
    createdAt: parsed.frontmatter.pubDate,
    updatedAt: parsed.frontmatter.pubDate,
    content: parsed.content
  }));
};

/** Ajoute `https://` à un lien saisi sans protocole (sinon `new URL` plante et le href devient relatif). */
const withProtocol = (link: string): string =>
  /^[a-z][a-z0-9+.-]*:\/\//i.test(link.trim()) ? link.trim() : `https://${link.trim().replace(/^\/\//, '')}`;

/** Un lien d'achat peut porter un label perso : `Mon label | https://...` (utilisé pour les liens génériques). */
export const splitBuyLink = (raw: string): { url: string; label?: string } => {
  const idx = raw.indexOf(' | ');
  if (idx === -1) return { url: withProtocol(raw) };
  const label = raw.slice(0, idx).trim();
  return { url: withProtocol(raw.slice(idx + 3)), label: label || undefined };
};

export const loadProducts = async () => {
  return loadContentFromFiles('/products/', (parsed, slug) => {
    const parsedLinks = (parsed.frontmatter.buyLinks as string[] | undefined)?.map(splitBuyLink);
    const buyLinks: string[] | undefined = parsedLinks?.map((l) => l.url);
    const labels = new Map(parsedLinks?.map((l) => [l.url, l.label]));
    return {
    id: slug,
    name: parsed.frontmatter.title,
    slug,
    category: parsed.frontmatter.category || 'Domotique',
    image: parsed.frontmatter.image,
    description: parsed.frontmatter.description,
    price: parsed.frontmatter.price || 0,
    rating: parsed.frontmatter.rating || 0,
    testedDate: parsed.frontmatter.pubDate,
    videoUrl: parsed.frontmatter.videoCode ? `https://youtube.com/watch?v=${parsed.frontmatter.videoCode}` : '',
    videoCode: parsed.frontmatter.videoCode,
    amazonLink: buyLinks?.find((link: string) => link.includes('amzn.to') || link.includes('amazon')),
    domadooLink: buyLinks?.find((link: string) => link.includes('domadoo')),
    geekbuyingLink: buyLinks?.find((link: string) => link.includes('geekbuying')),
    minixLink: buyLinks?.find((link: string) => link.includes('minix')),
    reolinkLink: buyLinks?.find((link: string) => link.includes('reolink')),
    bambuLink: buyLinks?.find((link: string) => link.includes('bambu')),
    merossLink: buyLinks?.find((link: string) => link.includes('meross')),
    otherLinks: buyLinks?.filter((link: string) =>
      !link.includes('amzn.to') && !link.includes('amazon') &&
      !link.includes('domadoo') && !link.includes('geekbuying') &&
      !link.includes('minix') && !link.includes('reolink') &&
      !link.includes('bambu') && !link.includes('meross')
    ).map((url: string) => ({ url, label: labels.get(url) })) || [],
    promoCode: parsed.frontmatter.promoCode || null,
    pros: parsed.frontmatter.pros || [],
    cons: parsed.frontmatter.cons || [],
    verdict: parsed.frontmatter.verdict || '',
    tags: parsed.frontmatter.tags || [],
    protocols: parsed.frontmatter.protocols || [],
    compatible: parsed.frontmatter.compatible || [],
    content: parsed.content
    };
  });
};

export interface LoadVideosOptions {
  /**
   * Garde aussi les fiches programmées (date lisible, pas encore passée). Seules
   * la liste `/videos` et la page `/video/<slug>` le demandent : hero,
   * recherche et blocs de rebond n'affichent que des vidéos sorties.
   */
  includeScheduled?: boolean;
}

export const loadVideos = async ({ includeScheduled = false }: LoadVideosOptions = {}) => {
  const videos = await loadContentFromFiles('/videos/', (parsed, slug) => ({
    id: slug,
    title: parsed.frontmatter.title,
    description: parsed.frontmatter.description,
    publishedAt: parsed.frontmatter.pubDate,
    publishedTime: parsed.frontmatter.pubTime ? String(parsed.frontmatter.pubTime) : '',
    duration: parsed.frontmatter.duration || '0:00',
    url: parsed.frontmatter.code ? `https://youtube.com/watch?v=${parsed.frontmatter.code}` : '',
    tags: parsed.frontmatter.tags || [],
    content: parsed.content
  }));

  // Par défaut, une fiche programmée reste invisible tant que sa date + heure
  // de sortie ne sont pas passées. Une date illisible est toujours écartée.
  return videos.filter(
    (video) =>
      isPublished(video.publishedAt, video.publishedTime) ||
      (includeScheduled && isUpcoming(video.publishedAt, video.publishedTime))
  );
};

/**
 * Codes YouTube de toutes les fiches vidéo du dépôt — c'est la liste des vidéos
 * « ajoutées manuellement ». Le Media Kit s'en sert pour n'afficher que les
 * vidéos qui ont une fiche, ce qui écarte d'office shorts et lives.
 *
 * Les fiches programmées sont **incluses** : leur vidéo est déjà en ligne sur
 * YouTube si l'API la remonte, la date de sortie ne concerne que l'affichage de
 * la fiche sur le site. Les exclure creuserait un trou dans les statistiques.
 */
export const loadVideoCodes = async (): Promise<Set<string>> => {
  const videos = await loadContentFromFiles('/videos/', (parsed) => ({
    code: parsed.frontmatter.code,
    publishedAt: parsed.frontmatter.pubDate,
    publishedTime: parsed.frontmatter.pubTime ? String(parsed.frontmatter.pubTime) : '',
  }));

  return new Set(
    videos
      .map((video: { code?: unknown }) => video.code)
      .filter((code: unknown): code is string => typeof code === 'string' && code !== '')
  );
};
