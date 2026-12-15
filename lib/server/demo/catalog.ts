import type { PrismaClient } from "@/prisma/generated/client";

/**
 * Demo catalog: placeholder brand, made-up model names and prices, and real
 * photos from Unsplash (free under the Unsplash License, credits in
 * docs/demo-data.md). Every item is stored with `isDemo: true`, labelled
 * "Demo listing" on the storefront, and removable in one go. It never
 * pretends to be a supplier's real stock.
 */

export const DEMO_BRAND = "Sample Watch Co.";

const unsplash = (id: string) =>
  `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=1200&h=1200&q=80`;

export const DEMO_PHOTOS = {
  silverChrono: unsplash("1600003014608-c2ccc1570a65"),
  blackChrono: unsplash("1468421201266-ec88b2809284"),
  woodTable: unsplash("1720417360640-4db31680424f"),
  minimalBlack: unsplash("1494450157324-90244222d5eb"),
  mechanicalWhite: unsplash("1623998021450-85c29c644e0d"),
  twoToneWrist: unsplash("1618215649872-6e3143a716ec"),
  goldWhiteWrist: unsplash("1618215649514-c73c18549d63"),
  automaticArm: unsplash("1741691502775-b0b0759bc54f"),
  trio: unsplash("1634394412850-b3a7571b334b"),
} as const;

export const DEMO_CREDITS = [
  { photo: DEMO_PHOTOS.silverChrono, author: "Laurenz Heymann", page: "https://unsplash.com/photos/z6lNa2jYaVw" },
  { photo: DEMO_PHOTOS.blackChrono, author: "Dmitry Nucky Thompson", page: "https://unsplash.com/photos/ccncRDICVNk" },
  { photo: DEMO_PHOTOS.woodTable, author: "Jayrome Balicol", page: "https://unsplash.com/photos/dXXAW0D4Z28" },
  { photo: DEMO_PHOTOS.minimalBlack, author: "Bruno Nascimento", page: "https://unsplash.com/photos/Q8Szeb97fxA" },
  { photo: DEMO_PHOTOS.mechanicalWhite, author: "Saif71.com", page: "https://unsplash.com/photos/brqTWpFkmSQ" },
  { photo: DEMO_PHOTOS.twoToneWrist, author: "Gilles De Muynck", page: "https://unsplash.com/photos/Ymh6T-HAJEs" },
  { photo: DEMO_PHOTOS.goldWhiteWrist, author: "Gilles De Muynck", page: "https://unsplash.com/photos/htsyf4VLCP0" },
  { photo: DEMO_PHOTOS.automaticArm, author: "L N", page: "https://unsplash.com/photos/85dYiuMg7yU" },
  { photo: DEMO_PHOTOS.trio, author: "Jonas B", page: "https://unsplash.com/photos/AVSxYIcBxoM" },
] as const;

type DemoVariant = {
  name: string;
  description: string;
  color: string;
  /** Minor units (santim). */
  price: number;
  stockQuantity: number;
  photos: string[];
};

type DemoItem = {
  category: string;
  description: string;
  variants: DemoVariant[];
};

export const DEMO_CATEGORIES = ["Everyday", "Chronograph", "Dress", "Automatic"];

export const DEMO_ITEMS: DemoItem[] = [
  {
    category: "Chronograph",
    description: "Demo listing: a steel chronograph with a busy, legible dial.",
    variants: [
      {
        name: "Demo Chronograph 42",
        description: "Sample product for testing the store. Steel case, black dial, stopwatch sub-dials.",
        color: "Black",
        price: 1_850_000,
        stockQuantity: 5,
        photos: [DEMO_PHOTOS.blackChrono, DEMO_PHOTOS.trio],
      },
      {
        name: "Demo Chronograph 42 Silver",
        description: "Sample product for testing the store. Same case with a silver dial.",
        color: "Silver",
        price: 1_850_000,
        stockQuantity: 3,
        photos: [DEMO_PHOTOS.silverChrono],
      },
    ],
  },
  {
    category: "Chronograph",
    description: "Demo listing: a two-tone chronograph on a steel bracelet.",
    variants: [
      {
        name: "Demo Two-Tone Chronograph",
        description: "Sample product for testing the store. Steel and gold-tone finish.",
        color: "Gold",
        price: 2_400_000,
        stockQuantity: 2,
        photos: [DEMO_PHOTOS.twoToneWrist],
      },
    ],
  },
  {
    category: "Everyday",
    description: "Demo listing: a clean everyday watch with no numerals.",
    variants: [
      {
        name: "Demo Minimal 38",
        description: "Sample product for testing the store. Black dial, leather strap.",
        color: "Black",
        price: 650_000,
        stockQuantity: 12,
        photos: [DEMO_PHOTOS.minimalBlack],
      },
    ],
  },
  {
    category: "Dress",
    description: "Demo listing: a slim dress watch in a warm gold tone.",
    variants: [
      {
        name: "Demo Dress 36",
        description: "Sample product for testing the store. White dial, gold-tone case.",
        color: "White",
        price: 980_000,
        stockQuantity: 6,
        photos: [DEMO_PHOTOS.goldWhiteWrist],
      },
    ],
  },
  {
    category: "Automatic",
    description: "Demo listing: a mechanical watch you never have to change a battery in.",
    variants: [
      {
        name: "Demo Automatic 40",
        description: "Sample product for testing the store. Self-winding movement, exhibition dial.",
        color: "Silver",
        price: 1_420_000,
        stockQuantity: 4,
        photos: [DEMO_PHOTOS.mechanicalWhite, DEMO_PHOTOS.automaticArm],
      },
      {
        name: "Demo Automatic 40 Brown",
        description: "Sample product for testing the store. Same movement on a brown leather strap.",
        color: "Brown",
        price: 1_460_000,
        stockQuantity: 1,
        photos: [DEMO_PHOTOS.woodTable],
      },
    ],
  },
];

type Db = PrismaClient;

/**
 * Adds the demo catalog. Replaces any earlier demo items first, so running it
 * twice gives the same result. Real (non-demo) items and categories are never
 * touched; demo categories are reused if they exist.
 */
export async function loadDemoCatalog(prisma: Db): Promise<{ items: number; variants: number }> {
  await removeDemoCatalog(prisma);

  const categoryIds = new Map<string, string>();
  for (const name of DEMO_CATEGORIES) {
    const existing = await prisma.category.findFirst({ where: { name: { equals: name, mode: "insensitive" } } });
    const category = existing ?? (await prisma.category.create({ data: { name } }));
    categoryIds.set(name, category.id);
  }

  let variants = 0;
  for (const item of DEMO_ITEMS) {
    await prisma.item.create({
      data: {
        brand: DEMO_BRAND,
        description: item.description,
        isDemo: true,
        categoryId: categoryIds.get(item.category) as string,
        itemVariants: {
          create: item.variants.map((v) => ({
            name: v.name,
            description: v.description,
            color: v.color,
            price: v.price,
            stockQuantity: v.stockQuantity,
            assets: {
              create: v.photos.map((url, position) => ({
                url,
                position,
                originalName: "Unsplash stock photo",
              })),
            },
          })),
        },
      },
    });
    variants += item.variants.length;
  }
  return { items: DEMO_ITEMS.length, variants };
}

/** Removes every item marked demo (and demo categories left empty). Orders keep their snapshots. */
export async function removeDemoCatalog(prisma: Db): Promise<{ items: number }> {
  const items = await prisma.item.findMany({ where: { isDemo: true }, select: { id: true } });
  const ids = items.map((i) => i.id);
  if (ids.length > 0) {
    await prisma.$transaction([
      prisma.itemVariant.deleteMany({ where: { itemId: { in: ids } } }),
      prisma.item.deleteMany({ where: { id: { in: ids } } }),
    ]);
  }
  await prisma.category.deleteMany({ where: { name: { in: DEMO_CATEGORIES }, items: { none: {} } } });
  return { items: ids.length };
}
