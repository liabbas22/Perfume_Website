const renderInlineContent = (content) => {
  const parts = Array.isArray(content) ? content : [content];

  return parts.map((part, index) => {
    if (typeof part === "string") {
      return <span key={`${part}-${index}`}>{part}</span>;
    }

    return (
      <a
        className="font-medium text-neutral-950 underline decoration-neutral-400 underline-offset-4 transition-colors duration-300 hover:decoration-neutral-950 focus-visible:rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neutral-950 focus-visible:ring-offset-2"
        href={part.href}
        key={`${part.href}-${index}`}
      >
        {part?.label}
      </a>
    );
  });
};

const EditorialList = ({ items, ordered, title }) => {
  const List = ordered ? "ol" : "ul";

  return (
    <List
      className={`mt-6 space-y-3.5 pl-5 text-[0.98rem] leading-8 text-neutral-600 marker:font-semibold marker:text-neutral-950 sm:text-base ${
        ordered ? "list-decimal" : "list-disc"
      }`}
    >
      {items?.map((item, itemIndex) => (
        <li key={`${title}-item-${itemIndex}`}>
          {renderInlineContent(item)}
        </li>
      ))}
    </List>
  );
};

const CatalogEditorial = ({ sections }) => {
  if (!sections?.length) return null;

  return (
    <section
      aria-label="Collection guide"
      className="border-y border-neutral-200 bg-neutral-50/70 px-4 py-10 sm:px-6 sm:py-12 lg:px-8"
    >
      <div className="relative mx-auto max-w-[90rem]">
        <div
          aria-label="Scroll to read the complete collection guide"
          className="catalog-editorial-scroll h-[34rem] overflow-y-auto overscroll-y-auto rounded-2xl border border-neutral-200
           bg-white px-5 pb-16 pt-7 shadow-[0_18px_55px_rgba(0,0,0,0.045)] focus-visible:outline-none focus-visible:ring-2
            focus-visible:ring-neutral-950 focus-visible:ring-offset-4 focus-visible:ring-offset-neutral-50 sm:h-[30rem] 
            sm:px-8 sm:pt-9 lg:h-[28rem] lg:px-12"
          tabIndex="0"
        >
          <div className="mx-auto max-w-5xl space-y-10 sm:space-y-12">
            {sections?.map((section, sectionIndex) => (
              <article
                className={
                  sectionIndex === 0
                    ? ""
                    : "border-t border-neutral-200 pt-10 sm:pt-12"
                }
                key={section.title}
              >
                <h2 className="text-2xl font-semibold tracking-[-0.035em] text-neutral-950 sm:text-[1.7rem]">
                  {section?.title}
                </h2>

                {section?.paragraphs?.length > 0 && (
                  <div className="mt-5 space-y-5 text-[0.98rem] leading-8 text-neutral-600 sm:text-base">
                    {section.paragraphs.map((paragraph, paragraphIndex) => (
                      <p key={`${section.title}-paragraph-${paragraphIndex}`}>
                        {renderInlineContent(paragraph)}
                      </p>
                    ))}
                  </div>
                )}

                {section?.items?.length > 0 && (
                  <EditorialList
                    items={section.items}
                    ordered={section.listType === "ordered"}
                    title={section.title}
                  />
                )}

                {section?.afterParagraphs?.length > 0 && (
                  <div className="mt-6 space-y-5 text-[0.98rem] leading-8 text-neutral-600 sm:text-base">
                    {section.afterParagraphs.map(
                      (paragraph, paragraphIndex) => (
                        <p
                          key={`${section.title}-after-paragraph-${paragraphIndex}`}
                        >
                          {renderInlineContent(paragraph)}
                        </p>
                      ),
                    )}
                  </div>
                )}

                {section?.faqs?.length > 0 && (
                  <dl className="mt-6 divide-y divide-neutral-200 rounded-xl border border-neutral-200 bg-neutral-50/70 px-5 sm:px-7">
                    {section.faqs.map((faq) => (
                      <div className="py-5" key={faq.question}>
                        <dt className="font-semibold leading-7 text-neutral-950">
                          {faq.question}
                        </dt>
                        <dd className="mt-2 text-[0.98rem] leading-8 text-neutral-600 sm:text-base">
                          {renderInlineContent(faq.answer)}
                        </dd>
                      </div>
                    ))}
                  </dl>
                )}
              </article>
            ))}
          </div>
        </div>

        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-3 bottom-px h-12 rounded-b-2xl bg-gradient-to-t from-white via-white/75 to-transparent sm:inset-x-5"
        />
      </div>
    </section>
  );
};

export default CatalogEditorial;
