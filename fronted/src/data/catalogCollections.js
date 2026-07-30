import { productCatalog } from "./productDetailsData";
import { newArrivalProducts } from "./tempData";

const uniqueProducts = Array.from(
  new Map(
    productCatalog.map((product) => [
      product.name.toLowerCase().trim(),
      product,
    ]),
  ).values(),
);

const normalize = (value = "") => value.toLowerCase().trim();
const productText = (product) =>
  normalize(
    [
      product?.name,
      product?.category,
      product?.categoryId,
      product?.concentration,
    ].join(" "),
  );

const perfumeProducts = uniqueProducts.filter((product) => {
  const category = normalize(product.category);
  const categoryId = normalize(product.categoryId);

  return (
    categoryId === "perfumes" ||
    ["perfumes", "eau de parfum", "women's fragrance"].includes(category)
  );
});

const oudAttarProducts = uniqueProducts.filter((product) => {
  const searchableText = productText(product);
  const isHomeFragrance =
    searchableText.includes("bakhoor") ||
    searchableText.includes("home fragrance");

  return (
    !isHomeFragrance &&
    (normalize(product.categoryId) === "oud-attar" ||
      searchableText.includes("attar") ||
      searchableText.includes("oud"))
  );
});

const bakhoorProducts = uniqueProducts.filter(
  (product) =>
    normalize(product.categoryId) === "bakhoor" ||
    productText(product).includes("bakhoor"),
);

const assignCollectionCategory = (products, category) =>
  products.map((product) => ({ ...product, category }));

const electricBakhoorBurners = assignCollectionCategory(
  bakhoorProducts.filter((product) => {
    const searchableText = productText(product);

    return (
      searchableText.includes("burner") ||
      searchableText.includes("majestic") ||
      searchableText.includes("arabian incense")
    );
  }),
  "Electric Bakhoor Burner",
);

const nonElectricBakhoorBurners = assignCollectionCategory(
  bakhoorProducts.filter((product) => {
    const searchableText = productText(product);

    return (
      searchableText.includes("majestic") ||
      searchableText.includes("arabian incense")
    );
  }),
  "Non-Electric Bakhoor Burner",
);

const bakhoorWoodProducts = assignCollectionCategory(
  bakhoorProducts.filter((product) => {
    const searchableText = productText(product);

    return (
      searchableText.includes("wood") ||
      searchableText.includes("chips") ||
      searchableText.includes("blend") ||
      searchableText.includes("signature")
    );
  }),
  "Bakhoor Wood",
);

const newArrivalNames = new Set(
  newArrivalProducts.map((product) => normalize(product.name)),
);
const newArrivalCollection = uniqueProducts.filter(
  (product) =>
    newArrivalNames.has(normalize(product.name)) ||
    normalize(product.badge) === "new",
);

const bestSellerProducts = [...uniqueProducts]
  .sort((firstProduct, secondProduct) => {
    const getScore = (product) =>
      (product.recentSales || 0) * 8 +
      (product.reviewCount || 0) * 3 +
      (product.rating || 0);

    return getScore(secondProduct) - getScore(firstProduct);
  })
  .slice(0, Math.min(16, uniqueProducts.length));

export const catalogCollections = {
  shop: {
    breadcrumb: "Products",
    eyebrow: "Explore the collection",
    id: "shop-products",
    products: uniqueProducts,
    title: "Products",
  },
  perfumes: {
    breadcrumb: "Perfumes",
    description:
      "Explore our perfume collection of eau de toilette and eau de parfum sprays, selected for polished everyday wear and memorable occasions. Each fragrance is presented with clear concentration, size and availability details so you can choose confidently.",
    editorial: [
      {
        paragraphs: [
          "Good perfume starts with good material, and the best material rarely comes from one place. We source ours from the regions each is known for: oud from Cambodia and India, rose from Turkey and Taif, florals from France, and the oriental blends that Arab perfumery does better than anyone. That is why our collections carry the names they do. Six years of buying from the same houses is what lets us sell a 30 ml bottle at this price rather than at import-shop prices.",
          "If you are close by, the simplest thing is to come and smell all six at our shop in Bahria Orchard on Raiwind Road. If you are ordering from elsewhere in Pakistan, delivery takes four to five working days, cash on delivery is available nationwide, and there is a 15-day exchange if a scent does not suit you once you have worn it.",
        ],
        title: "Where these scents come from",
      },
      {
        paragraphs: [
          [
            "The difference is concentration, not quality. An eau de toilette carries a lower percentage of fragrance oil, so it feels lighter and fresher and typically holds for four to six hours. An eau de parfum is more concentrated, so it sits heavier, projects longer and is the more long lasting of the two, usually running six to eight hours or more. Neither is better in the abstract. EDT suits daytime, work and hot weather, where something strong becomes tiring. EDP suits evenings, winter and occasions where you want the scent to last through the whole event. Our ",
            {
              href: "https://usmanbaig.com/products/wave-edp-by-usman-baig-fragrances",
              label: "Wave EDP",
            },
            " is the eau de parfum in the range; the rest are eau de toilette.",
          ],
        ],
        title: "Eau de toilette and eau de parfum, explained",
      },
      {
        items: [
          [
            { href: "https://usmanbaig.com/products/mughal", label: "Mughal" },
            ": the richest of the six, a signature scent for weddings, Eid and formal evenings.",
          ],
          [
            {
              href: "https://usmanbaig.com/products/office-1",
              label: "Office",
            },
            ": clean and restrained, designed for working hours and daily wear.",
          ],
          [
            { href: "https://usmanbaig.com/products/18", label: "18+" },
            ": warm and bold, an evening scent.",
          ],
          [
            {
              href: "https://usmanbaig.com/products/night-rush",
              label: "Night Rush",
            },
            ": fresh and aquatic, the easiest to wear of the group.",
          ],
          [
            {
              href: "https://usmanbaig.com/products/hajj-perfume",
              label: "Hajj Perfume",
            },
            ": soft and clean, made with travel and prayer in mind.",
          ],
          [
            {
              href: "https://usmanbaig.com/products/wave-edp-by-usman-baig-fragrances",
              label: "Wave EDP",
            },
            ": our eau de parfum, citrus over a smooth woody base, and the longest lasting spray we make.",
          ],
        ],
        title: "The collection",
      },
      {
        paragraphs: [
          "To buy perfume online in Pakistan is to face one obvious difficulty: you cannot smell it first. Two things help. The first is to read what a scent is built from rather than what it is called, which is why each product page lists its character honestly instead of promising the world. The second is our exchange window, which exists precisely because a fragrance can read differently on your skin than it does in a description. If you are near Lahore, the simplest answer is to come and smell all six at the shop before deciding. Usman Baig Fragrance has been blending here long enough that most of our customers arrive by recommendation rather than by advertisement.",
        ],
        title: "Buying perfume in Pakistan",
      },
      {
        paragraphs: [
          "Our sprays run from Rs.4,250 to Rs.5,000 for a 30 ml bottle. It is a fair question why these cost more than the perfumes sold for a thousand rupees or less online, so here is the straight answer: concentration. A cheap spray is mostly alcohol and thins out within an hour or two, which is why you end up reapplying it and finishing the bottle in weeks. These are mixed at a strength that holds for most of a working day, so a 30 ml lasts months rather than weeks and works out cheaper over the year. If you want longer wear again for less, an attar is the better value still, because the oil is undiluted and one dab does the work of several sprays.",
        ],
        title: "Perfume price in Pakistan",
      },
      {
        paragraphs: [
          "For the office and daytime, Office and Night Rush are the safe choices, light enough not to fill a meeting room. For evenings, dinners and events, Mughal and 18+ carry further and last longer. For travel, Umrah or Hajj, and for anywhere you want something unobtrusive, Hajj Perfume was made for exactly that. And if you want one bottle that covers most situations, Wave EDP is the most versatile in the range: fresh enough for day, strong enough for evening. Perfume is also among the safest gifts you can give at a shaadi or on Eid, and Mughal and Wave EDP are the two most often bought for someone else, since both are easy to like without being ordinary.",
        ],
        title: "Choosing by occasion",
      },
      {
        paragraphs: [
          [
            "Most of these are worn by men and women alike, and we do not label them otherwise. Office, Night Rush, Hajj Perfume and Wave EDP are genuinely unisex; Mughal and 18+ lean a little more masculine but are worn by plenty of women who like a stronger scent. If you would rather browse by gender, our ",
            {
              href: "https://usmanbaig.com/collections/men",
              label: "men's",
            },
            " and ",
            {
              href: "https://usmanbaig.com/collections/women",
              label: "women's",
            },
            " collections split the whole range that way, attars included.",
          ],
        ],
        title: "Unisex by design",
      },
      {
        paragraphs: [
          "Spray onto skin rather than clothing, and onto warm points: the base of the neck, the inside of the elbows, the chest under a shirt. Moisturised skin holds fragrance considerably better than dry skin, so applying after a shower makes a real difference. Do not rub it in. Two or three sprays is plenty for a 30ml bottle at this concentration, and if you need more than that, the honest answer is that you want an eau de parfum or an attar rather than more sprays. A drop of attar underneath a spray is the oldest trick here: the spray gives you the opening, the oil keeps it going all day.",
        ],
        title: "Making a spray last longer",
      },
      {
        paragraphs: [
          [
            "Everything on this page is a spray. We also sell attars, which are the same idea in a different form: undiluted perfume oil, worn a dab at a time, quieter on the opening but lasting far longer and containing no alcohol. A spray is the better choice when you want to be noticed as you walk in. An oil is the better choice when you want the scent to stay with you all day, or when you need something alcohol-free for prayer. Plenty of our customers keep one of each. If that sounds like you, start with ",
            {
              href: "https://usmanbaig.com/collections/oud-attar",
              label: "oud attar",
            },
            " for something deep and woody, ",
            {
              href: "https://usmanbaig.com/collections/pure-attar",
              label: "pure attar",
            },
            " for rare single-note oils, or ",
            {
              href: "https://usmanbaig.com/collections/arabic-attar",
              label: "arabic attar",
            },
            " for the traditional Arabian style.",
          ],
        ],
        title: "If you would prefer an oil",
      },
    ],
    eyebrow: "Signature spray fragrances",
    id: "perfume-products",
    products: perfumeProducts,
    title: "Perfumes",
  },
  "best-sellers": {
    breadcrumb: "Best Sellers",
    defaultSort: "best-selling",
    description:
      "Discover the fragrances customers return to most—trusted signatures selected for their presentation, performance and consistently strong customer response.",
    eyebrow: "Most loved fragrances",
    id: "best-selling-products",
    products: bestSellerProducts,
    title: "Best Sellers",
  },
  "new-arrivals": {
    breadcrumb: "New Arrivals",
    description:
      "Meet the newest additions to our fragrance wardrobe, from contemporary perfume sprays to concentrated attars and limited seasonal presentations.",
    eyebrow: "Just landed",
    id: "new-arrival-products",
    products: newArrivalCollection,
    title: "New Arrivals",
  },
  "electric-bakhoor-burner": {
    breadcrumb: "Electric Bakhoor Burner",
    defaultSort: "best-selling",
    description:
      "Discover convenient electric bakhoor burners designed for clean, controlled and effortless home fragrance without charcoal or an open flame.",
    eyebrow: "Clean everyday diffusion",
    id: "electric-bakhoor-burner-products",
    products: electricBakhoorBurners,
    title: "Electric Bakhoor Burner",
  },
  "non-electric-bakhoor-burner": {
    breadcrumb: "Non-Electric Bakhoor Burner",
    defaultSort: "best-selling",
    description:
      "Explore traditional charcoal-style mabkhara burners created for the classic bakhoor ritual, richer smoke and memorable ceremonial fragrance.",
    eyebrow: "The traditional ritual",
    id: "non-electric-bakhoor-burner-products",
    products: nonElectricBakhoorBurners,
    title: "Non-Electric Bakhoor Burner",
  },
  "bakhoor-wood": {
    breadcrumb: "Bakhoor Wood",
    defaultSort: "best-selling",
    description:
      "Shop aromatic bakhoor wood, resin-rich oud chips and signature home fragrance blends selected for slow burning and a lasting scent in fabric and rooms.",
    eyebrow: "Aromatic wood and resin",
    id: "bakhoor-wood-products",
    products: bakhoorWoodProducts,
    title: "Bakhoor Wood",
  },
  "oud-attar": {
    breadcrumb: "Oud Attar",
    defaultSort: "best-selling",
    description:
      "Discover concentrated oud and attar oils with warm, woody and deeply aromatic profiles. These alcohol-free fragrances develop slowly on the skin and are selected for richness, character and lasting presence.",
    editorial: [
      {
        paragraphs: [
          "Agarwood does not start out fragrant. When an agar tree is wounded or infected, it defends itself by producing a dark, aromatic resin, and it is that resin-soaked heartwood which is distilled into oud attar. Only a small share of trees ever form it, which is why oud is scarce. As a wearable fragrance it behaves nothing like a spray. A single drop of pure oudh attar opens sharp and almost smoky, then settles over an hour into a rich woody aroma, warm and sweet and leathery, that stays close to the skin all day. It is a long lasting scent in the truest sense, and that staying power is why oud based fragrances have been highly valued here for centuries. In Pakistan it has been the fragrance of choice for Jummah, Eid, weddings and formal events for generations, and it remains the most respected thing you can wear.",
        ],
        title: "What is oud attar?",
      },
      {
        paragraphs: [
          "Oud attar price in Pakistan depends almost entirely on the wood: where it grew, how old it is, and whether it was wild or cultivated. Our collection spans the full range:",
        ],
        items: [
          [
            "Everyday ouds, from Rs.1,500: ",
            {
              href: "https://usmanbaig.com/products/oud-raheeq-1",
              label: "Oud Raheeq",
            },
            ", ",
            {
              href: "https://usmanbaig.com/products/oriental-oud",
              label: "Oriental Oud",
            },
            ", ",
            {
              href: "https://usmanbaig.com/products/jazral-oud",
              label: "Jazral Oud",
            },
            " and Wesal Oud. Approachable, wearable oud for daily use.",
          ],
          [
            "Signature blends, Rs.1,950 to Rs.5,500: ",
            {
              href: "https://usmanbaig.com/products/white-oud-attar",
              label: "White Oud Attar",
            },
            ", Vanilla Oud, ",
            {
              href: "https://usmanbaig.com/products/precious-oud",
              label: "Precious Oud",
            },
            ", ",
            {
              href: "https://usmanbaig.com/products/premium-oud",
              label: "Premium Oud",
            },
            " and Swiss Oud.",
          ],
          [
            "Rare single-origin oils, Rs.10,500 to Rs.25,000: Oud 01, ",
            {
              href: "https://usmanbaig.com/collections/cambodian-oud",
              label: "Cambodian oud",
            },
            " and ",
            {
              href: "https://usmanbaig.com/collections/oud-e-hindi",
              label: "Oud-e-Hindi",
            },
            ", the collector grades.",
          ],
        ],
        afterParagraphs: [
          "Bottles come in 3 ml, 6 ml, 10 ml and 12 ml, so a luxury oud attar can be tried in a small size first. When you compare the oud attar original price between sellers, compare like with like: a pure oud attar and a scented blend are different products at different costs. If you are searching the oud oil price in Pakistan and seeing figures in the low hundreds, that is not oud. It is a synthetic oud accord, which smells like oud for twenty minutes and then like nothing at all.",
        ],
        title: "Oud attar price in Pakistan",
      },
      {
        paragraphs: [
          "Three things drive the price of any oud attar. The first is rarity: resin forms in only a fraction of agar trees, the species is now endangered and protected, and wild agarwood is increasingly hard to find. The second is yield, because a large quantity of wood produces a very small quantity of oil after a slow distillation. The third is age. Like fine spirits, oud improves as it rests, and an oil aged for decades is smoother and more complex than one distilled last season. Put together, that is why the most expensive attar in Pakistan is almost always an aged, wild, single-origin oud rather than a blend. It is also why buying oud by the smallest bottle is sensible: a 3 ml of something genuinely rare will outlast and out-perform a large bottle of something ordinary.",
        ],
        title: "Why oud costs what it does",
      },
      {
        paragraphs: [
          "An asli oud attar reveals itself over time, and that is the simplest test. Put one small dab on the back of your hand and leave it alone. Real oud changes: the first few minutes can be sharp, even barnyard, before it warms into resin, sweetness and soft leather. A synthetic stays exactly as it started and then disappears. Look at the oil too. Genuine oud attar is dark and viscous, slow to run down the side of a bottle, not thin and watery. And trust the smell on your clothes the following morning, because that faint remaining warmth is something no imitation manages. Every oud attar we sell is pure and alcohol-free, and you are welcome to test any of them at our Lahore store before deciding.",
        ],
        title: "How to tell an original oud attar",
      },
      {
        paragraphs: [
          [
            "If oud is new to you, begin with a rounded blend rather than a pure single origin. White Oud Attar and Vanilla Oud are gentle introductions, sweet and easy to wear, and Premium Oud gives you the classic Arabian oud attar character without the intensity of a raw oil. Once you know you like it, the single origins are where oud becomes fascinating: Cambodian for a sweet, fruity smoke, and Hindi for the deepest, most traditional profile. Whichever you buy oud attar in, start with the 3 ml so you can live with a scent before scaling up. For oud blended with rose, musk and amber, our ",
            {
              href: "https://usmanbaig.com/collections/mukhalat-oud",
              label: "mukhalat oud",
            },
            " collection is the place to look. Our full oud attar collection covers every grade, and for rare non-oud oils such as deer musk and Taif rose, see ",
            {
              href: "https://usmanbaig.com/collections/pure-attar",
              label: "pure attar",
            },
            ".",
          ],
        ],
        title: "Which oud attar should you start with?",
      },
      {
        paragraphs: [
          "Oud has been valued for far more than its smell. It is burned before prayer, brought out to welcome guests, and has long been regarded as calming and grounding, which is why agarwood holds such a settled place in traditional therapeutic use and aromatherapy and why so many wearers describe it as relaxing rather than simply pleasant. Those are traditional associations built over centuries rather than medical claims, but they are a large part of why oud endures. There are many benefits on the practical side too. Because it is made from natural ingredients, chiefly agarwood oil, it suits people who prefer to avoid synthetics, and because it is concentrated it replaces a whole bottle of spray as your go-to perfume or cologne. Our everyday grades keep that affordable, so a high quality luxury fragrance does not have to be reserved for special occasions.",
        ],
        title: "The benefits of wearing oud attar",
      },
      {
        paragraphs: [
          "They are not the same product. An oud attar is a concentrated oil with no alcohol: it sits close to the skin, lasts all day and into the next, and reveals itself slowly. An oud perfume is that scent diluted in alcohol and sprayed: it projects further in the first hour, fills a room faster, and fades sooner. The difference in fragrance profile between oud attar and other perfumes is real too. Attars and other natural perfumes tend to smell closer to the raw material, while alcohol-based sprays are built to open loudly. Attar suits anyone who prefers a personal scent, avoids alcohol, or finds sprays harsh on the skin. Many people keep both, wearing a spray during the day and attar for the evening.",
        ],
        title: "Oud attar or oud perfume?",
      },
      {
        paragraphs: [
          [
            "Apply less than you think you need. Touch the glass rod to the pulse points at the wrists and the base of the neck, and behind the ears for a formal evening, then let it dry rather than rubbing it in, since rubbing bruises the top notes. One or two dabs carry a full day. Oud attar suits men and women alike, though the smokier oils are especially popular as oud attar for men. A bottle also makes a considered gift, particularly for a wedding or Eid, since a good oud is something people keep for years. Store bottles upright, tightly closed and away from sunlight and heat, and a good oud will not merely keep but slowly improve. If you also enjoy oud at home, the same agarwood scent comes as ",
            {
              href: "https://usmanbaig.com/collections/bakhoor",
              label: "bakhoor",
            },
            " for burning.",
          ],
        ],
        title: "Applying and storing oud attar",
      },
      {
        faqs: [
          {
            answer:
              "At Usman Baig it runs from Rs.1,500 for everyday oud attars to Rs.25,000 for rare single-origin oils such as Cambodian oud and Oud-e-Hindi.",
            question: "What is the oud attar price in Pakistan?",
          },
          {
            answer:
              "Agarwood resin forms in only a small share of agar trees, the tree is endangered and protected, and distillation yields very little oil, so genuine oud is rare and slow to produce.",
            question: "Why is oud attar so valuable?",
          },
          {
            answer:
              "Yes, it is safe for normal use. It is a natural, non alcoholic oil applied in small amounts to the pulse points, and it is usually gentler than alcohol-based sprays. As with any concentrated fragrance, patch test first if your skin is sensitive.",
            question:
              "Is oud attar safe to use, and are there any side effects?",
          },
          {
            answer:
              "Nothing. Oud, oudh, ood and ittar oud are all spellings of the same agarwood fragrance.",
            question: "What is the difference between oudh and oud?",
          },
          {
            answer:
              "A softer blend such as White Oud Attar or Vanilla Oud, before moving to pure single-origin oils.",
            question:
              "Which is the best oud attar in Pakistan for beginners?",
          },
          {
            answer:
              "A full day, and often you will still catch it on your clothes the next morning.",
            question: "How long does oud attar last on the skin?",
          },
        ],
        title: "Questions about oud attar",
      },
    ],
    eyebrow: "Concentrated perfume oils",
    id: "oud-attar-products",
    products: oudAttarProducts,
    title: "Oud Attar",
  },
};

export const getCatalogCollection = (collectionKey = "shop") =>
  catalogCollections[collectionKey] || catalogCollections.shop;
