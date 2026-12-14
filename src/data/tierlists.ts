// Classements annuels (tier lists) des produits testés.
// Les JSON de tierlists/ sont tirés des exports du dépôt aylabs-tierlists (history/MM-AAAA.json,
// onglet Domotique) : une nouvelle année = un fichier ici + sa vidéo dans TIERLIST_VIDEOS.

export interface TierItem {
  slug: string | null;
  title: string;
  image: string | null;
}

export interface TierRow {
  label: string;
  color: string;
  items: TierItem[];
}

export interface TierList {
  year: number;
  title: string;
  rows: TierRow[];
}

/** Couleur de chaque ligne, la même pour toutes les années (palette de l'outil aylabs-tierlists). */
export const TIER_COLORS: Record<string, string> = {
  S: "#ff7f7f",
  A: "#ffbf7f",
  B: "#ffdf7f",
  C: "#bfff7f",
  D: "#7fbfff",
};

/** Couleur affichée d'une ligne : la palette commune, sinon celle de l'export. */
export const tierColor = (row: { label: string; color: string }): string => TIER_COLORS[row.label] ?? row.color;

/** Vidéo de chaque tier list, rappelée en haut de son classement. */
export const TIERLIST_VIDEOS: Record<number, { code: string; title: string }> = {
  2026: { code: "DNNOeTE-UR4", title: "Tier list domotique 2026" },
  2025: { code: "IiI2v8FUvLQ", title: "Tierlist Domotique - Mes objets connectés préférés" },
};

const files = import.meta.glob<TierList>("./tierlists/*.json", { eager: true, import: "default" });

/** Du plus récent au plus ancien. */
export const TIERLISTS: TierList[] = Object.values(files).sort((a, b) => b.year - a.year);

/** Ligne de chaque produit dans une tier list (slug → libellé et couleur). */
export function ranksOf(list: TierList | undefined): Map<string, { label: string; color: string }> {
  const out = new Map<string, { label: string; color: string }>();
  list?.rows.forEach((row) =>
    row.items.forEach((item) => {
      if (item.slug) out.set(item.slug, { label: row.label, color: tierColor(row) });
    }),
  );
  return out;
}

/** Texte noir ou blanc selon la luminosité du fond. */
export function inkOn(hex: string): string {
  const n = parseInt(hex.replace("#", ""), 16);
  const [r, g, b] = [n >> 16, (n >> 8) & 255, n & 255];
  return 0.299 * r + 0.587 * g + 0.114 * b > 150 ? "#111" : "#fff";
}
