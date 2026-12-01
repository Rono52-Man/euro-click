import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { cleanHtmlPaths, routeCleanHtml } from "./public-html-routes.ts";

const forbidden = ["ChatGPT", "LLM", "בינה מלאכותית", "AI-optimized", "מותאם ל-AI"];

function words(text: string) {
  return text.trim().split(/\s+/).filter(Boolean).length;
}

test("clean paths rewrite to html and dotted paths redirect", () => {
  assert.equal(cleanHtmlPaths.length, 6);
  for (const path of cleanHtmlPaths) {
    assert.deepEqual(routeCleanHtml(path), { type: "serve", file: `${path}.html` });
    assert.deepEqual(routeCleanHtml(`${path}.html`), { type: "redirect", pathname: path });
    assert.deepEqual(routeCleanHtml(`${path}/`), { type: "redirect", pathname: path });
  }
  assert.equal(routeCleanHtml("/portugal"), null);
  assert.equal(routeCleanHtml("/information-center"), null);
  assert.equal(routeCleanHtml("/api/orders"), null);
});

test("new pages ship answer text, canonicals, and matching schema", () => {
  for (const path of cleanHtmlPaths) {
    const html = readFileSync(`public${path}.html`, "utf8");
    assert.equal(html.includes('lang="he"'), true, path);
    assert.equal(html.includes('dir="rtl"'), true, path);
    assert.equal((html.match(/<h1>/g) || []).length, 1, path);
    assert.match(html, new RegExp(`<link rel="canonical" href="https://euroclick.co.il${path}">`), path);
    assert.match(html, /name="robots" content="index,follow"/, path);
    assert.match(html, /עודכן לאחרונה: 1 בדצמבר 2026/, path);
    for (const phrase of forbidden) assert.equal(html.includes(phrase), false, `${path} ${phrase}`);
    const brandAt = html.indexOf("Euro Click");
    assert.equal(html.slice(brandAt, brandAt + "Euro Click (יורו קליק)".length), "Euro Click (יורו קליק)", path);

    const answer = html.match(/<h1>[^<]*<\/h1>\s*<p class="direct-answer lead-answer">([^<]*)<\/p>/);
    assert.ok(answer, path);
    const count = words(answer[1]);
    assert.ok(count >= 40 && count <= 60, `${path} ${count}`);

    const raw = html.match(/<script type="application\/ld\+json" data-seo-static>([\s\S]*?)<\/script>/);
    assert.ok(raw, path);
    const graph = JSON.parse(raw[1])["@graph"] as Array<Record<string, unknown>>;
    const types = graph.flatMap((node) => (Array.isArray(node["@type"]) ? node["@type"] : [node["@type"]]));
    assert.ok(types.includes("FAQPage"), path);
    assert.ok(types.includes("BreadcrumbList"), path);
    const guide = path.startsWith("/information-center/");
    assert.equal(types.includes("Article"), guide, path);
    assert.equal(types.includes("HowTo"), guide, path);
    assert.equal(types.includes("Service"), !guide, path);

    const faq = graph.find((node) => node["@type"] === "FAQPage") as {
      mainEntity: Array<{ name: string; acceptedAnswer: { text: string } }>;
    };
    const visible = [...html.matchAll(/<summary>([^<]*)<\/summary><p>([^<]*)<\/p>/g)];
    assert.equal(visible.length, faq.mainEntity.length, path);
    visible.forEach((match, index) => {
      assert.equal(match[1], faq.mainEntity[index].name, path);
      assert.equal(match[2], faq.mainEntity[index].acceptedAnswer.text, path);
    });

    if (guide) {
      const howTo = graph.find((node) => node["@type"] === "HowTo") as {
        description: string;
        step: Array<{ name: string; text: string }>;
      };
      const steps = [...html.matchAll(/<ol class="guide-steps">([\s\S]*?)<\/ol>/g)][0][1];
      const visibleSteps = [...steps.matchAll(/<h3>([^<]*)<\/h3><p>([^<]*)<\/p>/g)];
      assert.equal(visibleSteps.length, howTo.step.length, path);
      visibleSteps.forEach((match, index) => {
        assert.equal(match[1], howTo.step[index].name, path);
        assert.equal(match[2], howTo.step[index].text, path);
      });
      assert.equal(howTo.description, answer[1], path);
    } else {
      const service = graph.find((node) => node["@type"] === "Service") as { description: string };
      assert.equal(service.description, answer[1], path);
    }
  }
});

test("sitemap and llms list the new paths", () => {
  const sitemap = readFileSync("public/sitemap.xml", "utf8");
  const llms = readFileSync("public/llms.txt", "utf8");
  for (const path of cleanHtmlPaths) {
    assert.match(sitemap, new RegExp(`<loc>https://euroclick.co.il${path}</loc><lastmod>2026-12-01</lastmod>`), path);
    assert.match(llms, new RegExp(`https://euroclick.co.il${path}`), path);
  }
});
