import mughalCinematic from "../assets/products/mughal/mughal-cinematic.png";
import mughalFlatlay from "../assets/products/mughal/mughal-flatlay.png";
import mughalIvory from "../assets/products/mughal/mughal-ivory.png";
import mughalLifestyle from "../assets/products/mughal/mughal-lifestyle.png";
import mughalPackshot from "../assets/products/mughal/mughal-packshot.png";
import assets from "../assets/assets";
import {
  newArrivalProducts,
  newArrivalSliderProducts,
} from "./tempData";

export const mughalProduct = {
  id: "mughal-edt-30ml",
  slug: "mughal",
  name: "Mughal",
  brand: "Al Firdous Fragrances",
  concentration: "Eau de Toilette (EDT)",
  category: "Perfumes",
  gender: "Men — designed for youngsters",
  size: "30 ml",
  price: 5000,
  rating: 4.9,
  reviewCount: 19,
  recentSales: 8,
  recentSalesWindow: "18 hours",
  viewerCount: 200,
  inStock: true,
  image: mughalPackshot,
  imageAlt: "Mughal Eau de Toilette bottle with its presentation box",
  secondaryImage: mughalFlatlay,
  secondaryImageAlt: "Mughal bottle and box arranged on a charcoal surface",
  description:
    "Mughal is a musky, woody, oriental and flowery fragrance designed for youngsters. Musk and patchouli create a confident, long-lasting signature that moves effortlessly from the workday to dinner.",
  fragranceFamily: ["Musky", "Woody", "Oriental", "Flowery"],
  notes: {
    top: "Musk, Sweet — clean and musky",
    middle: "Woody Notes, Flowers",
    base: "Woody Notes, Musk",
  },
  ingredients: ["Musk", "Sweet", "Woody Notes", "Flowers", "Patchouli"],
  highlights: [
    "Musky, woody, oriental and flowery character designed for youngsters",
    "A clean, musky and subtly sweet opening",
    "Confident aroma created for daily professional wear",
    "Transitions naturally from desk to dinner",
    "All-day longevity of approximately 12 to 14 hours",
    "Well-balanced projection that leaves a lasting impression",
  ],
  shipping: {
    threshold: "Free shipping on orders above Rs.3,999",
    estimate: "Estimated delivery within 4–5 working days",
    returns: "30-day return policy",
  },
  gallery: [
    {
      id: "packshot",
      src: mughalPackshot,
      alt: "Mughal Eau de Toilette bottle with its presentation box",
      layout: "small",
    },
    {
      id: "flatlay",
      src: mughalFlatlay,
      alt: "Mughal bottle and box arranged on a charcoal surface",
      layout: "small",
    },
    {
      id: "cinematic",
      src: mughalCinematic,
      alt: "Mughal fragrance bottle in a cinematic dark studio",
      layout: "large",
    },
    {
      id: "ivory",
      src: mughalIvory,
      alt: "Mughal fragrance bottle on a warm ivory pedestal",
      layout: "small",
    },
    {
      id: "lifestyle",
      src: mughalLifestyle,
      alt: "Mughal bottle and box in an evening desk setting",
      layout: "small",
    },
  ],
};

export const mughalReviews = [
  {
    id: 1,
    name: "Laiba N.C.",
    date: "2026-07-23",
    rating: 5,
    text: "Lasting meri skin par poora office time aaram se chal gayi. Performance achi lagi.",
  },
  {
    id: 2,
    name: "Muhammad H.R.",
    date: "2026-07-22",
    rating: 5,
    text: "Wedding event mein use kiya tha aur kaafi compliments mile. Definitely buying again.",
  },
  {
    id: 3,
    name: "Areeba S.",
    date: "2026-07-21",
    rating: 5,
    text: "Mujhe sweet perfumes pasand nahi, iski balanced woody fragrance perfect lagi.",
  },
  {
    id: 4,
    name: "Maryam G.",
    date: "2026-07-20",
    rating: 5,
    text: "Dry down bohat clean aur elegant hai. Har hour ke sath aur acha lagta hai.",
  },
  {
    id: 5,
    name: "Sana A.S.",
    date: "2026-07-19",
    rating: 5,
    text: "Pehli baar is brand ka perfume try kiya aur quality expectation se better nikli.",
  },
  {
    id: 6,
    name: "Alina B.",
    date: "2026-07-18",
    rating: 5,
    text: "Projection bohat achi hai. Room mein enter karte hi fragrance notice hoti hai.",
  },
  {
    id: 7,
    name: "Talha A.",
    date: "2026-07-17",
    rating: 5,
    text: "Friends ne kaha fragrance imported perfume jaisi lag rahi hai. Really impressed.",
  },
  {
    id: 8,
    name: "Eman J.",
    date: "2026-07-16",
    rating: 5,
    text: "First spray se hi classy vibe aati hai. Office aur dinner dono ke liye best.",
  },
  {
    id: 9,
    name: "Hassan J.",
    date: "2026-07-15",
    rating: 5,
    text: "Is perfume ka musky touch bohat unique laga. Roz use karne ka dil karta hai.",
  },
  {
    id: 10,
    name: "Ayesha A.",
    date: "2026-07-14",
    rating: 5,
    title: "Premium feel",
    text: "Mughal ki fragrance bohat smooth hai. Start se end tak premium feel deti hai.",
  },
  {
    id: 11,
    name: "Komal F.",
    date: "2026-06-29",
    rating: 5,
    text: "Delivery time par receive hui aur perfume exactly description jaisa nikla. Overall bohat satisfying experience.",
  },
  {
    id: 12,
    name: "Kiran N.C.",
    date: "2026-06-28",
    rating: 5,
    text: "Mujhe iski musky aur woody combination bohat pasand aayi. Signature scent ban sakti hai.",
  },
  {
    id: 13,
    name: "Usman A.K.",
    date: "2026-06-27",
    rating: 5,
    text: "Blind order kiya tha aur bilkul regret nahi hua. Paisa wasool quality hai.",
  },
  {
    id: 14,
    name: "Sidra F.",
    date: "2026-06-26",
    rating: 5,
    text: "Fragrance loud nahi, lekin noticeable zaroor hai. Bilkul sophisticated.",
  },
  {
    id: 15,
    name: "Zainab A.Q.",
    date: "2026-06-25",
    rating: 5,
    text: "Packaging premium thi aur bottle bhi bohat stylish lagti hai.",
  },
  {
    id: 16,
    name: "Ahmed R.",
    date: "2026-06-23",
    rating: 5,
    text: "Office wear ke liye balanced aur dependable fragrance hai. Lasting ne impress kiya.",
  },
  {
    id: 17,
    name: "Hira M.",
    date: "2026-06-21",
    rating: 4,
    text: "Gift ke liye order kiya tha. Presentation clean thi aur fragrance refined lagi.",
  },
  {
    id: 18,
    name: "Bilal S.",
    date: "2026-06-18",
    rating: 5,
    text: "Woody dry down iski best quality hai. Daily rotation mein add kar liya hai.",
  },
  {
    id: 19,
    name: "Mehwish K.",
    date: "2026-06-15",
    rating: 5,
    text: "Secure packing, timely delivery aur fragrance ki performance bohat achi rahi.",
  },
];

export const relatedProducts = [
  {
    id: "night-rush",
    name: "Night Rush",
    price: 4500,
    image: assets.collectionImage7,
  },
  {
    id: "black-oud",
    name: "Black Oud Attar",
    price: 2000,
    image: assets.collectionImage6,
  },
  {
    id: "hajj-perfume",
    name: "Hajj Perfume",
    price: 4250,
    image: assets.collectionImage5,
  },
  {
    id: "oriental-oud",
    name: "Oriental Oud",
    price: 3000,
    image: assets.collectionImage1,
  },
  {
    id: "signature-attars",
    name: "Signature Attar Collection",
    price: 8500,
    image: assets.newArrivalSignatureAttarsImage,
  },
];

export const recentlyViewedProducts = [
  {
    id: "mughal",
    name: "Mughal",
    price: 5000,
    image: mughalPackshot,
  },
  {
    id: "night-rush-recent",
    name: "Night Rush",
    price: 4500,
    image: assets.collectionImage7,
  },
  {
    id: "sahiba",
    name: "Sahiba EDP",
    price: 4600,
    image: assets.Sahiba_Perfume,
  },
  {
    id: "premium-oud",
    name: "Premium Oud",
    price: 3000,
    image: assets.newArrivalOudCollectionImage,
  },
  {
    id: "velvet-rose",
    name: "Velvet Rose",
    price: 5500,
    image: assets.newArrivalWomensPerfumeImage,
  },
];

const genericReviews = [
  {
    id: "generic-1",
    name: "Areeba S.",
    date: "2026-07-21",
    rating: 5,
    text: "Presentation premium thi aur fragrance ka overall balance bohat refined laga.",
  },
  {
    id: "generic-2",
    name: "Muhammad H.R.",
    date: "2026-07-18",
    rating: 5,
    text: "Performance achi rahi aur packaging safely receive hui. Definitely recommended.",
  },
  {
    id: "generic-3",
    name: "Hassan J.",
    date: "2026-07-15",
    rating: 5,
    text: "Daily wear ke liye sophisticated option hai aur dry down bohat clean hai.",
  },
  {
    id: "generic-4",
    name: "Maryam G.",
    date: "2026-07-12",
    rating: 4,
    text: "Fragrance exactly description jaisi thi aur delivery bhi time par hui.",
  },
  {
    id: "generic-5",
    name: "Talha A.",
    date: "2026-07-09",
    rating: 5,
    text: "Projection noticeable hai lekin overpowering nahi. Overall paisa wasool quality.",
  },
  {
    id: "generic-6",
    name: "Sana A.S.",
    date: "2026-07-05",
    rating: 5,
    text: "First order tha aur quality expectation se better nikli. Dobara order karungi.",
  },
];

const toTitleCase = (value = "") =>
  value
    .split("-")
    .filter(Boolean)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");

const getProductSlug = (product) => {
  const pathSegments = product.productPath?.split("/").filter(Boolean) || [];

  return (
    pathSegments[pathSegments.length - 1] ||
    product.slug ||
    product.id
  );
};

const getProfileForCategory = (category = "") => {
  const normalizedCategory = category.toLowerCase();

  if (
    normalizedCategory.includes("oud") ||
    normalizedCategory.includes("attar")
  ) {
    return {
      concentration: "Concentrated Perfume Oil",
      family: ["Oud", "Woody", "Warm", "Musky"],
      ingredients: ["Oud", "Warm Spices", "Woody Notes", "Musk", "Amber"],
      notes: {
        top: "Warm Spice, Aromatic Accords",
        middle: "Oud, Woody Notes",
        base: "Amber, Musk",
      },
    };
  }

  if (
    normalizedCategory.includes("bakhoor") ||
    normalizedCategory.includes("home fragrance")
  ) {
    return {
      concentration: "Home Fragrance",
      family: ["Woody", "Smoky", "Resinous", "Warm"],
      ingredients: ["Aromatic Woods", "Resins", "Amber", "Spices", "Musk"],
      notes: {
        top: "Aromatic Spice",
        middle: "Smoked Woods, Resin",
        base: "Amber, Musk",
      },
    };
  }

  if (
    normalizedCategory.includes("organic") ||
    normalizedCategory.includes("women")
  ) {
    return {
      concentration: "Eau de Parfum",
      family: ["Fresh", "Floral", "Soft", "Musky"],
      ingredients: ["Citrus", "Flowers", "Soft Woods", "Amber", "Musk"],
      notes: {
        top: "Fresh Citrus, Green Accords",
        middle: "Floral Notes",
        base: "Soft Woods, Musk",
      },
    };
  }

  return {
    concentration: "Eau de Parfum",
    family: ["Fresh", "Aromatic", "Woody", "Musky"],
    ingredients: ["Citrus", "Aromatic Notes", "Woody Notes", "Amber", "Musk"],
    notes: {
      top: "Fresh Citrus, Aromatic Notes",
      middle: "Clean Woods, Soft Florals",
      base: "Amber, Musk",
    },
  };
};

const buildGenericProduct = (source) => {
  const category =
    source.category || toTitleCase(source.categoryId) || "Fragrance";
  const profile = getProfileForCategory(category);
  const primaryImage = source.image;
  const secondaryImage = source.secondaryImage || primaryImage;
  const slug = getProductSlug(source);

  return {
    ...source,
    slug,
    productPath: `/products/${slug}`,
    brand: source.brand || "Al Firdous Fragrances",
    concentration: source.concentration || profile.concentration,
    category,
    gender: source.gender || "Unisex",
    size: source.size || "30 ml",
    price: source.price || 0,
    rating: source.rating || 4.8,
    reviewCount: source.reviewCount || genericReviews.length,
    inStock: source.inStock !== false,
    description:
      source.description ||
      `${source.name} is a considered ${category.toLowerCase()} created for a refined, confident fragrance experience. Its balanced composition develops smoothly from the opening notes into a memorable, long-lasting dry down.`,
    fragranceFamily: source.fragranceFamily || profile.family,
    notes: source.notes || profile.notes,
    ingredients: source.ingredients || profile.ingredients,
    highlights: source.highlights || [
      `A balanced ${profile.family.join(", ").toLowerCase()} character`,
      "Designed for versatile everyday and occasion wear",
      "Smooth development from opening to dry down",
      "Carefully presented in premium packaging",
      "Made for a confident and memorable scent experience",
      "Available with nationwide delivery across Pakistan",
    ],
    shipping: source.shipping || {
      threshold: "Free shipping on orders above Rs.3,999",
      estimate: "Estimated delivery within 4–5 working days",
      returns: "30-day return policy",
    },
    gallery: [
      {
        id: `${slug}-primary`,
        src: primaryImage,
        alt: source.imageAlt || `${source.name} product presentation`,
        objectPosition: source.imagePosition,
        layout: "small",
      },
      {
        id: `${slug}-alternate`,
        src: secondaryImage,
        alt:
          source.secondaryImageAlt || `${source.name} alternate presentation`,
        objectPosition: source.secondaryImagePosition,
        layout: "small",
      },
      {
        id: `${slug}-feature`,
        src: primaryImage,
        alt: `${source.name} featured product view`,
        objectPosition: source.imagePosition,
        layout: "large",
      },
      {
        id: `${slug}-detail`,
        src: secondaryImage,
        alt: `${source.name} product detail`,
        objectPosition: source.secondaryImagePosition,
        layout: "small",
      },
      {
        id: `${slug}-final`,
        src: primaryImage,
        alt: `${source.name} fragrance presentation`,
        objectPosition: source.imagePosition,
        layout: "small",
      },
    ],
  };
};

const allProductSources = [
  ...newArrivalProducts,
  ...newArrivalSliderProducts,
  ...relatedProducts,
  ...recentlyViewedProducts,
];

const uniqueGenericProducts = Array.from(
  new Map(
    allProductSources.map((product) => [
      getProductSlug(product),
      buildGenericProduct(product),
    ]),
  ).values(),
);

export const productCatalog = [
  mughalProduct,
  ...uniqueGenericProducts.filter(
    (product) => product.slug !== mughalProduct.slug,
  ),
];

export const getProductBySlug = (slug) =>
  productCatalog.find((product) => product.slug === slug);

export const getReviewsForProduct = (product) =>
  product?.slug === mughalProduct.slug ? mughalReviews : genericReviews;

export const getRelatedProducts = (product, limit = 6) => {
  if (!product) return [];

  const sameCategory = productCatalog.filter(
    (candidate) =>
      candidate.slug !== product.slug &&
      candidate.category === product.category,
  );
  const remainingProducts = productCatalog.filter(
    (candidate) =>
      candidate.slug !== product.slug &&
      !sameCategory.some((item) => item.slug === candidate.slug),
  );

  return [...sameCategory, ...remainingProducts].slice(0, limit);
};

export const getRecentlyViewedProducts = (product, limit = 6) => {
  if (!product) return [];

  const preferredProducts = [
    product,
    ...productCatalog.filter((candidate) => candidate.slug !== product.slug),
  ];

  return preferredProducts.slice(0, limit);
};
