// Custom element: shows recent papers in a research topic, fetched live from the
// OpenAlex API. The topic is driven by an observed attribute ("topic") that a
// <select> on the surrounding page controls, and the choice is remembered across
// reloads with localStorage. Mirrors the HW5 fetch pattern: check the response,
// render remote text safely, and report loading / success / failure.
const TOPIC_KEY = "papers-topic";
const DEFAULT_TOPIC = "program synthesis";
const TOPICS = ["program synthesis", "neurosymbolic AI", "mechanistic interpretability"];

class ResearchPapers extends HTMLElement {
  static get observedAttributes() {
    return ["topic"];
  }

  connectedCallback() {
    this.status = document.createElement("p");
    this.status.setAttribute("role", "status");

    this.list = document.createElement("ol");
    this.list.className = "paper-list";

    this.retryButton = document.createElement("button");
    this.retryButton.type = "button";
    this.retryButton.textContent = "Try again";
    this.retryButton.hidden = true;
    this.retryButton.addEventListener("click", () => this.loadPapers());

    this.append(this.status, this.list, this.retryButton);

    // Restore the saved topic (falling back to the markup attribute, then default).
    let saved = null;
    try {
      saved = localStorage.getItem(TOPIC_KEY);
    } catch {}
    const initial = TOPICS.includes(saved)
      ? saved
      : (this.getAttribute("topic") || DEFAULT_TOPIC);

    // Wire the page control so changing it updates the observed attribute.
    this.control = document.querySelector("#paper-topic");
    if (this.control) {
      this.control.value = initial;
      this.control.addEventListener("change", () => {
        this.setAttribute("topic", this.control.value);
        try {
          localStorage.setItem(TOPIC_KEY, this.control.value);
        } catch {}
      });
    }

    this.ready = true;

    if (this.getAttribute("topic") !== initial) {
      this.setAttribute("topic", initial); // triggers attributeChangedCallback → loadPapers()
    } else {
      this.loadPapers();
    }
  }

  attributeChangedCallback(name, oldValue, newValue) {
    if (name === "topic" && this.ready && oldValue !== newValue) {
      this.loadPapers();
    }
  }

  async loadPapers() {
    const topic = this.getAttribute("topic") || DEFAULT_TOPIC;
    this.retryButton.hidden = true;
    this.list.replaceChildren();
    this.status.textContent = `Status: Finding recent papers on ${topic}…`;

    try {
      const url =
        "https://api.openalex.org/works?search=" +
        encodeURIComponent(topic) +
        "&filter=from_publication_date:2023-01-01,type:article&per-page=5" +
        "&select=title,publication_year,cited_by_count,doi,id,authorships,primary_location";

      const response = await fetch(url, { headers: { Accept: "application/json" } });
      if (!response.ok) {
        throw new Error(`HTTP status ${response.status}`);
      }

      const data = await response.json();
      const works = Array.isArray(data?.results) ? data.results : null;
      if (!works) {
        throw new Error("Unexpected response shape.");
      }

      const usable = works.filter(
        (work) => typeof work.title === "string" && work.title.trim(),
      );
      if (usable.length === 0) {
        this.status.textContent = `Status: No recent papers found on ${topic}.`;
        return;
      }

      for (const work of usable) {
        const item = document.createElement("li");

        // textContent, so remote text is never parsed as HTML.
        const title = document.createElement("a");
        title.textContent = work.title;
        const href =
          work.doi || work.primary_location?.landing_page_url || work.id;
        if (typeof href === "string" && /^https?:/i.test(href)) {
          title.href = href;
        }

        const meta = document.createElement("p");
        meta.className = "paper-meta";
        const authorList = work.authorships || [];
        const authors = authorList
          .slice(0, 3)
          .map((entry) => entry.author?.display_name)
          .filter(Boolean)
          .join(", ");
        const parts = [];
        if (authors) parts.push(authorList.length > 3 ? `${authors} et al.` : authors);
        if (work.publication_year) parts.push(String(work.publication_year));
        if (typeof work.cited_by_count === "number") {
          parts.push(
            `${work.cited_by_count} citation${work.cited_by_count === 1 ? "" : "s"}`,
          );
        }
        meta.textContent = parts.join(" · ");

        item.append(title, meta);
        this.list.appendChild(item);
      }

      this.status.textContent = `Status: Showing ${usable.length} recent papers on ${topic}.`;
    } catch (error) {
      console.error("Could not load papers.", error);
      this.status.textContent =
        "Status: Couldn't load papers right now. Please try again.";
      this.retryButton.hidden = false;
    }
  }
}

customElements.define("research-papers", ResearchPapers);
