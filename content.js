(() => {
  "use strict";

  // 1. Strict environment & origin verification
  if (window.location.protocol !== "https:" || window.location.hostname !== "cdn.cs50.net") {
    return;
  }

  const pre = document.querySelector("body > pre");
  if (!pre || !pre.textContent) return;

  // Guard against excessively large payloads (cap at 2 MB)
  const MAX_LENGTH = 2 * 1024 * 1024;
  const rawText = pre.textContent.slice(0, MAX_LENGTH);

  // 2. Deterministic, ReDoS-safe text normalization
  function cleanTranscript(text) {
    return text
      .replace(/\s+/g, " ")
      .replace(/\b([a-zA-Z]{2,20})[,\s]+\1\b/gi, "$1")
      .replace(/\. ([a-z])/g, " $1")
      .replace(/\bcrack\.ie\b/gi, "crack.py")
      .replace(/\b(Ay|AI|Asky|asking) letters\b/g, "ASCII letters")
      .replace(/\bIter ?Tools\b/gi, "itertools")
      .replace(/\bQWERY\b/g, "QWERTY")
      .replace(/\b2 factor authentication\b/gi, "two-factor authentication")
      .replace(/\bpassword list\b/gi, "passwordless")
      .replace(/\bweight rate limiting\b/gi, "rate limiting")
      .trim();
  }

  function structureContent(cleanedText) {
    const sentences = cleanedText.match(/[^.!?]+[.!?]+(?=\s+[A-Z0-9]|$)/g) || [cleanedText];
    const paragraphs = [];
    let currentPara = [];
    const topicStarters = /^(Now,|So what|Well, what if|Alternatively|Here though|Now whereas|All right, but|So how else|Let's consider|Today then)/i;

    for (const sentence of sentences) {
      const trimmed = sentence.trim();
      if (!trimmed) continue;

      const startsNewTopic = topicStarters.test(trimmed) && currentPara.length >= 2;
      const reachedMaxLength = currentPara.length >= 4;

      if (startsNewTopic || reachedMaxLength) {
        paragraphs.push(currentPara.join(" "));
        currentPara = [trimmed];
      } else {
        currentPara.push(trimmed);
      }
    }

    if (currentPara.length > 0) {
      paragraphs.push(currentPara.join(" "));
    }
    return paragraphs;
  }

  const cleaned = cleanTranscript(rawText);
  const paragraphs = structureContent(cleaned);

  const urlMatch = window.location.pathname.match(/\/lectures\/(\d{1,3})\//);
  const lectureTitle = urlMatch ? `Lecture ${urlMatch[1]} Transcript` : "CS50 Lecture Transcript";

  // 3. Wipe original DOM safely and mount a Closed Shadow DOM
  while (document.body.firstChild) {
    document.body.removeChild(document.body.firstChild);
  }
  document.body.style.margin = "0";

  const host = document.createElement("div");
  const shadow = host.attachShadow({ mode: "closed" });

  // Encapsulated styles inside Shadow DOM
  const style = document.createElement("style");
  style.textContent = `
    :host {
      --bg: #ffffff;
      --text: #1a1a1a;
      --toolbar-bg: #f8f9fa;
      --border: #e2e8f0;
      --accent: #a51c30;
      display: block;
      min-height: 100vh;
      background-color: var(--bg);
      color: var(--text);
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Georgia, serif;
    }
    :host(.dark-mode) {
      --bg: #121212;
      --text: #e4e4e7;
      --toolbar-bg: #1e1e1e;
      --border: #2e2e2e;
    }
    .toolbar {
      position: sticky;
      top: 0;
      background: var(--toolbar-bg);
      border-bottom: 1px solid var(--border);
      padding: 12px 24px;
      z-index: 100;
    }
    .toolbar-inner {
      max-width: 760px;
      margin: 0 auto;
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 12px;
    }
    .title {
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
      font-weight: 700;
      font-size: 1rem;
      color: var(--accent);
    }
    .controls {
      display: flex;
      gap: 8px;
    }
    input, button {
      padding: 6px 12px;
      border: 1px solid var(--border);
      border-radius: 4px;
      background: var(--bg);
      color: var(--text);
      font-size: 0.875rem;
    }
    button { cursor: pointer; }
    button:hover { border-color: var(--accent); }
    .reader {
      max-width: 720px;
      margin: 0 auto;
      padding: 40px 24px 80px;
      font-size: 1.125rem;
      line-height: 1.75;
    }
    .reader p { margin: 0 0 1.5em 0; }
    .raw {
      max-width: 900px;
      margin: 0 auto;
      padding: 24px;
      white-space: pre-wrap;
      font-family: monospace;
      font-size: 0.9rem;
    }
    .hidden { display: none; }
  `;

  // 4. Construct UI strictly via safe DOM nodes (Zero innerHTML)
  const toolbar = document.createElement("header");
  toolbar.className = "toolbar";

  const toolbarInner = document.createElement("div");
  toolbarInner.className = "toolbar-inner";

  const titleSpan = document.createElement("span");
  titleSpan.className = "title";
  titleSpan.textContent = lectureTitle;

  const controlsDiv = document.createElement("div");
  controlsDiv.className = "controls";

  const searchInput = document.createElement("input");
  searchInput.type = "text";
  searchInput.placeholder = "Filter paragraphs...";
  searchInput.maxLength = 100;
  searchInput.setAttribute("aria-label", "Filter paragraphs");

  const themeBtn = document.createElement("button");
  themeBtn.type = "button";
  themeBtn.textContent = "Theme";

  const rawBtn = document.createElement("button");
  rawBtn.type = "button";
  rawBtn.textContent = "Raw";

  controlsDiv.append(searchInput, themeBtn, rawBtn);
  toolbarInner.append(titleSpan, controlsDiv);
  toolbar.appendChild(toolbarInner);

  const container = document.createElement("main");
  container.className = "reader";

  const pElements = paragraphs.map((pText) => {
    const p = document.createElement("p");
    p.textContent = pText;
    container.appendChild(p);
    return p;
  });

  const rawView = document.createElement("pre");
  rawView.className = "raw hidden";
  rawView.textContent = rawText;

  shadow.append(style, toolbar, container, rawView);
  document.body.appendChild(host);

  // 5. Event listeners bound inside closed shadow scope
  searchInput.addEventListener("input", (e) => {
    const term = e.target.value.toLowerCase();
    for (const p of pElements) {
      p.style.display = p.textContent.toLowerCase().includes(term) ? "block" : "none";
    }
  });

  themeBtn.addEventListener("click", () => {
    host.classList.toggle("dark-mode");
  });

  rawBtn.addEventListener("click", () => {
    const showingRaw = !rawView.classList.contains("hidden");
    rawView.classList.toggle("hidden", showingRaw);
    container.classList.toggle("hidden", !showingRaw);
    rawBtn.textContent = showingRaw ? "Raw" : "Formatted";
  });
})();