(function () {
  const SITE = "https://euro-click.oved.chatgpt.site";
  const BRAND = "Euro Click";
  const path = location.pathname === "/" ? "/index.html" : location.pathname;
  const cleanPath = path.replace(/\.html$/, "");
  const canonical = SITE + (cleanPath === "/index" ? "/" : cleanPath);
  const title = document.title || "Euro Click | שירותים לאזרחים אירופאים";
  const description = document.querySelector('meta[name="description"]')?.content ||
    "שירותים, מסמכים ותהליכים לאזרחים אירופאים במקום אחד — בצורה פשוטה, ברורה ועם ליווי אנושי.";
  const image = SITE + "/assets/marriage-hero-v2.png";

  function meta(selector, attrs) {
    let element = document.head.querySelector(selector);
    if (!element) {
      element = document.createElement("meta");
      document.head.appendChild(element);
    }
    Object.entries(attrs).forEach(([key, value]) => element.setAttribute(key, value));
    return element;
  }

  let canonicalElement = document.head.querySelector('link[rel="canonical"]');
  if (!canonicalElement) {
    canonicalElement = document.createElement("link");
    canonicalElement.rel = "canonical";
    document.head.appendChild(canonicalElement);
  }
  canonicalElement.href = canonical;

  const privateFlowPages = ["/service-checkout", "/marriage-builder", "/track-order"];
  const robotsContent = privateFlowPages.includes(cleanPath)
    ? "noindex,nofollow,noarchive"
    : "index,follow,max-image-preview:large,max-snippet:-1,max-video-preview:-1";
  meta('meta[name="robots"]', { name: "robots", content: robotsContent });
  meta('meta[property="og:type"]', { property: "og:type", content: "website" });
  meta('meta[property="og:locale"]', { property: "og:locale", content: "he_IL" });
  meta('meta[property="og:site_name"]', { property: "og:site_name", content: BRAND });
  meta('meta[property="og:title"]', { property: "og:title", content: title });
  meta('meta[property="og:description"]', { property: "og:description", content: description });
  meta('meta[property="og:url"]', { property: "og:url", content: canonical });
  meta('meta[property="og:image"]', { property: "og:image", content: image });
  meta('meta[name="twitter:card"]', { name: "twitter:card", content: "summary_large_image" });
  meta('meta[name="twitter:title"]', { name: "twitter:title", content: title });
  meta('meta[name="twitter:description"]', { name: "twitter:description", content: description });
  meta('meta[name="twitter:image"]', { name: "twitter:image", content: image });

  const schema = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Organization",
        "@id": SITE + "/#organization",
        name: BRAND,
        url: SITE,
        logo: SITE + "/assets/euro-hero.png",
        email: "info@euroclick.co.il",
        areaServed: ["IL", "PT"],
        knowsLanguage: ["he", "en", "pt"]
      },
      {
        "@type": "WebSite",
        "@id": SITE + "/#website",
        url: SITE,
        name: BRAND,
        inLanguage: "he-IL",
        publisher: { "@id": SITE + "/#organization" }
      },
      {
        "@type": "WebPage",
        "@id": canonical + "#webpage",
        url: canonical,
        name: title,
        description,
        inLanguage: "he-IL",
        isPartOf: { "@id": SITE + "/#website" },
        about: { "@id": SITE + "/#organization" }
      }
    ]
  };

  const heading = document.querySelector("h1")?.textContent?.trim();
  if (heading && cleanPath !== "/index") {
    schema["@graph"].push({
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "עמוד הבית", item: SITE + "/" },
        { "@type": "ListItem", position: 2, name: heading, item: canonical }
      ]
    });
  }

  if (cleanPath === "/faq") {
    const questions = Array.from(document.querySelectorAll(".faq-list details")).map((item) => ({
      "@type": "Question",
      name: item.querySelector("summary")?.textContent?.trim(),
      acceptedAnswer: {
        "@type": "Answer",
        text: item.querySelector("p")?.textContent?.trim()
      }
    })).filter((item) => item.name && item.acceptedAnswer.text);
    if (questions.length) schema["@graph"].push({ "@type": "FAQPage", mainEntity: questions });
  }

  if (cleanPath === "/information-center") {
    const articles = Array.from(document.querySelectorAll(".guide-card")).map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      url: new URL(item.querySelector("a")?.getAttribute("href") || "/", SITE).href,
      name: item.querySelector("h3")?.textContent?.trim()
    })).filter((item) => item.name);
    schema["@graph"].push({
      "@type": "CollectionPage",
      name: heading || title,
      description,
      url: canonical,
      inLanguage: "he-IL",
      mainEntity: { "@type": "ItemList", itemListElement: articles }
    });
  }

  if (["/marriage-booking", "/apostille-marriage", "/product-portugal-reader"].includes(cleanPath)) {
    const priceText = document.body.textContent.match(/(?:€\s?\d+|\d+\s?€)/)?.[0] || "";
    const price = priceText.replace(/[^\d.]/g, "");
    schema["@graph"].push({
      "@type": "Service",
      name: heading || title,
      description,
      provider: { "@id": SITE + "/#organization" },
      areaServed: ["IL", "PT"],
      availableLanguage: ["he", "pt"],
      ...(price ? { offers: { "@type": "Offer", price, priceCurrency: "EUR", availability: "https://schema.org/InStock", url: canonical } } : {})
    });
  }

  const schemaElement = document.createElement("script");
  schemaElement.type = "application/ld+json";
  schemaElement.textContent = JSON.stringify(schema);
  document.head.appendChild(schemaElement);
})();
