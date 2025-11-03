import { Readability } from "@mozilla/readability";
import { JSDOM, VirtualConsole } from "jsdom";
import TurndownService from "turndown";
import path from "path";
import os from "os";
import fs from "fs";

export async function fetchArticle(url) {
  try {
    const response = await fetch(url);
    if (!response.ok) {
      throw new Error(`Failed to fetch article: ${response.statusText}`);
    }
    const html = await response.text();

    const virtualConsole = new VirtualConsole();
    virtualConsole.on("error", () => {});
    virtualConsole.on("warn", () => {});

    const dom = new JSDOM(html, { url, virtualConsole });
    const reader = new Readability(dom.window.document);
    const article = reader.parse();

    if (!article) {
      throw new Error(
        "Failed to parse article content: readability returned null"
      );
    }

    return {
      title: article.title,
      byline: article.byline,
      url: url,
      excerpt: article.excerpt,
      length: article.length,
      siteName: article.siteName,
      content: article.content,
    };
  } catch (error) {
    throw new Error(`Failed to fetch article: ${error.message}`);
  }
}

export const saveArticle = async (url, format = "markdown") => {
  let article;
  try {
    article = await fetchArticle(url);
  } catch (error) {
    console.error(`✗ Error: ${error.message}`);
    process.exit(1);
  }

  const articlesDir = path.join(os.homedir(), "Documents", "articles");
  if (!fs.existsSync(articlesDir)) {
    fs.mkdirSync(articlesDir, { recursive: true });
  }
  if (!fs.existsSync(articlesDir + "/meta")) {
    fs.mkdirSync(articlesDir + "/meta", { recursive: true });
  }

  const timestamp = new Date().toISOString().replace(/[:.]/g, "-");

  let filename;
  let extension;
  let content;

  if (format === "markdown") {
    const turndown = new TurndownService();
    content = turndown.turndown(article.content);
    extension = "md";
  } else {
    extension = "html";
    content = `
<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <title>${article.title || "Saved Article"}</title>
  <style>
    * { background-color: black; }
    body { max-width: 700px; margin: 40px auto; font-family: Georgia, serif; 
           line-height: 1.6; padding: 0 20px; }
    h1, h2, h3, p { color: antiquewhite; }
    a { color: cornflowerblue; }
    h1 { font-size: 2em; margin-bottom: 10px; }
    .meta { color: #999; margin-bottom: 30px; }
    img { max-width: 100%; height: auto; }
  </style>
</head>
<body>
  <h1>${article.title || "Untitled Article"}</h1>
  <div class="meta">
    <div>Source: <a href="${url}">${url}</a></div>
    <div>Saved: ${new Date().toLocaleString()}</div>
  </div>
  ${article.content}
</body>
</html>
    `;
  }

  if (article.title && article.title.trim()) {
    const titleSlug = article.title
      .replace(/[^a-z0-9]/gi, "-")
      .toLowerCase()
      .replace(/-+/g, "-")
      .replace(/^-|-$/g, "")
      .substring(0, 80);
    filename = `${timestamp}-${titleSlug}`;
  } else {
    const urlSlug = url
      .replace(/^https?:\/\//, "")
      .replace(/[^a-z0-9]/gi, "-")
      .substring(0, 50);
    filename = `${timestamp}-${urlSlug}`;
  }

  const metadata = {
    title: article.title,
    byline: article.byline,
    url: url,
    savedAt: new Date().toISOString(),
    excerpt: article.excerpt,
    length: article.length,
    siteName: article.siteName,
  };

  const filepath = path.join(articlesDir, filename);

  fs.writeFileSync(filepath + `.${extension}`, content, "utf-8");
  fs.writeFileSync(
    articlesDir + "/meta" + filename + ".json",
    JSON.stringify(metadata, null, 2),
    "utf-8"
  );
  console.log(`✓ Saved to: ${filepath}`);

  return {
    title: article.title,
    path: filepath + `.${extension}`,
  };
};
