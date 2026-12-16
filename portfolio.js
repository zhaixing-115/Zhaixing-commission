/*
 * The Green Gazette — portfolio gallery
 * Add artwork records to portfolio.json. Images are stored in assets/images/ on GitHub.
 */
(() => {
  const grid = document.getElementById("portfolio-grid");
  const filtersRoot = document.getElementById("portfolio-filters");
  const count = document.getElementById("portfolio-count");
  const lightbox = document.getElementById("artwork-lightbox");
  const lightboxImage = document.getElementById("artwork-lightbox-image");
  const lightboxTitle = document.getElementById("artwork-lightbox-title");
  const lightboxMeta = document.getElementById("artwork-lightbox-meta");
  const closeButton = document.getElementById("artwork-lightbox-close");
  if (!grid || !filtersRoot || !count) return;

  let works = [];
  let activeCategory = "全部作品";
  const safeText = (value, fallback = "") => String(value ?? fallback);

  function closeLightbox() {
    lightbox.classList.add("hidden");
    lightboxImage.removeAttribute("src");
    document.body.style.overflow = "";
  }

  function openLightbox(work) {
    lightboxImage.src = work.image;
    lightboxImage.alt = safeText(work.alt, work.title || "作品");
    lightboxTitle.textContent = safeText(work.title, "未命名作品");
    lightboxMeta.textContent = [work.category, work.year].filter(Boolean).join(" · ");
    lightbox.classList.remove("hidden");
    document.body.style.overflow = "hidden";
    closeButton.focus();
  }

  function renderFilters() {
    const categories = ["全部作品", ...new Set(works.map(work => work.category).filter(Boolean))];
    filtersRoot.replaceChildren();
    categories.forEach(category => {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "portfolio-filter" + (category === activeCategory ? " active" : "");
      button.textContent = category;
      button.setAttribute("aria-pressed", String(category === activeCategory));
      button.addEventListener("click", () => {
        activeCategory = category;
        renderFilters();
        renderWorks();
      });
      filtersRoot.append(button);
    });
  }

  function renderWorks() {
    const visibleWorks = activeCategory === "全部作品"
      ? works
      : works.filter(work => work.category === activeCategory);
    count.textContent = `THE COLLECTION · ${visibleWorks.length} WORK${visibleWorks.length === 1 ? "" : "S"}`;
    grid.replaceChildren();

    if (!visibleWorks.length) {
      const empty = document.createElement("div");
      empty.className = "portfolio-empty";
      empty.textContent = works.length
        ? "此分類目前沒有作品。"
        : "作品典藏正在整理中。請稍後再來，或期待下一期刊物。";
      grid.append(empty);
      return;
    }

    visibleWorks.forEach((work, index) => {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "portfolio-item";
      button.setAttribute("aria-label", `放大檢視：${safeText(work.title, "作品")}`);

      const imageWrap = document.createElement("span");
      imageWrap.className = "portfolio-item-image-wrap";
      const image = document.createElement("img");
      image.src = work.image;
      image.alt = safeText(work.alt, work.title || "作品");
      image.loading = "lazy";
      image.decoding = "async";
      image.addEventListener("error", () => {
        imageWrap.replaceChildren();
        imageWrap.textContent = "IMAGE NOT FOUND · 請檢查 portfolio.json 圖片路徑";
        imageWrap.style.display = "grid";
        imageWrap.style.placeItems = "center";
        imageWrap.style.padding = "18px";
        imageWrap.style.color = "var(--muted)";
        imageWrap.style.fontSize = "10px";
        imageWrap.style.textAlign = "center";
      }, { once: true });
      imageWrap.append(image);

      const indexLine = document.createElement("span");
      indexLine.className = "portfolio-item-index";
      const serial = document.createElement("span");
      serial.textContent = `ARCHIVE No. ${String(works.indexOf(work) + 1).padStart(3, "0")}`;
      const meta = document.createElement("span");
      meta.textContent = [work.category, work.year].filter(Boolean).join(" · ");
      indexLine.append(serial, meta);

      const title = document.createElement("span");
      title.className = "portfolio-item-title";
      title.textContent = safeText(work.title, "未命名作品");
      const description = document.createElement("span");
      description.className = "portfolio-item-description";
      description.textContent = safeText(work.description);

      button.append(imageWrap, indexLine, title, description);
      button.addEventListener("click", () => openLightbox(work));
      grid.append(button);
    });
  }

  closeButton?.addEventListener("click", closeLightbox);
  lightbox?.addEventListener("click", event => {
    if (event.target === lightbox) closeLightbox();
  });
  document.addEventListener("keydown", event => {
    if (event.key === "Escape" && lightbox && !lightbox.classList.contains("hidden")) closeLightbox();
  });

  fetch("portfolio.json", { cache: "no-cache" })
    .then(response => {
      if (!response.ok) throw new Error(`portfolio.json 載入失敗 (${response.status})`);
      return response.json();
    })
    .then(data => {
      if (!Array.isArray(data)) throw new Error("portfolio.json 格式必須是 JSON 陣列。");
      works = data.filter(work => work && typeof work.image === "string" && work.image.trim());
      renderFilters();
      renderWorks();
    })
    .catch(error => {
      console.error(error);
      count.textContent = "THE COLLECTION · UNAVAILABLE";
      grid.textContent = "無法讀取作品清單，請確認 portfolio.json 已上傳至 GitHub 專案根目錄。";
    });
})();
