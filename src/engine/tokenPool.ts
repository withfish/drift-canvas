import type { TokenSpec } from "@/src/engine/types";

const KEYWORDS = [
  "const",
  "let",
  "return",
  "import",
  "export",
  "async",
  "await",
  "new",
  "for",
  "map",
  "type",
  "class",
] as const;

const OPERATORS = ["=>", "::", "&&", "||", "[]", "{}", "()", "</>", "??", ":="] as const;

const VARIABLES = [
  "ptr",
  "cfg",
  "ret",
  "end",
  "cv",
  "var",
  "buf",
  "ref",
  "seed",
  "tone",
  "ctx",
  "fps",
] as const;

const IDENTIFIERS = [
  "render",
  "tokenPool",
  "drift",
  "mask",
  "Scene",
  "Canvas2D",
  "ArcMatrix",
  "frame",
  "pulse",
  "offset",
  "layer",
  "state",
] as const;

const TEXT_TOKEN_POOL = [...KEYWORDS, ...OPERATORS, ...VARIABLES, ...IDENTIFIERS] as const;

const TEXT_CATALOG: readonly TokenSpec[] = [
  ...KEYWORDS.map<TokenSpec>((text) => ({
    kind: "text",
    tone: "neutral",
    text,
    weight: 1.6,
  })),
  ...OPERATORS.map<TokenSpec>((text) => ({
    kind: "text",
    tone: "accent",
    text,
    weight: 1.15,
  })),
  ...VARIABLES.map<TokenSpec>((text) => ({
    kind: "text",
    tone: "neutral",
    text,
    weight: 1.4,
  })),
  ...IDENTIFIERS.map<TokenSpec>((text) => ({
    kind: "text",
    tone: "accent",
    text,
    weight: 0.92,
  })),
] as const;

const RECT_CATALOG: readonly TokenSpec[] = [
  {
    kind: "rect",
    tone: "accent",
    weight: 1,
    rectStyle: "fill",
  },
  {
    kind: "rect",
    tone: "neutral",
    weight: 0.92,
    rectStyle: "fill",
  },
  {
    kind: "rect",
    tone: "neutral",
    weight: 0.74,
    rectStyle: "stroke",
  },
  {
    kind: "rect",
    tone: "accent",
    weight: 0.54,
    rectStyle: "stroke",
  },
] as const;

export const createTextTokenPool = (): string[] => {
  return [...TEXT_TOKEN_POOL];
};

export const createTextTokenCatalog = (): TokenSpec[] => {
  return [...TEXT_CATALOG];
};

export const createRectTokenCatalog = (): TokenSpec[] => {
  return [...RECT_CATALOG];
};

export const pickWeightedToken = (randomValue: number, catalog: TokenSpec[]): TokenSpec => {
  const totalWeight = catalog.reduce((sum, item) => sum + item.weight, 0);
  const target = randomValue * totalWeight;

  let accumulated = 0;
  for (const item of catalog) {
    accumulated += item.weight;
    if (target <= accumulated) {
      return item;
    }
  }

  return catalog[catalog.length - 1];
};
