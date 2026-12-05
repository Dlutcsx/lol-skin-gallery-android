"use strict";

(() => {
  const el = (id) => document.getElementById(id);
  const fileInput = el("file");
  const search = el("search");
  const championSelect = el("champion");
  const qualitySelect = el("quality");
  const sortSelect = el("sort");
  const groupSelect = el("grouping");
  const gallery = el("cards");
  const loadTrigger = el("load-trigger");
  const groupNav = el("groups");
  const matchSkin = SkinGallery.catalogLookup(SKIN_CATALOG);
  const number = new Intl.NumberFormat("zh-CN");
  const byName = new Intl.Collator("zh").compare;
  const batchSize = 48;
  const releaseDateSortOptions = [
    ["release-desc", "发布日期降序"],
    ["release-asc", "发布日期升序"],
  ];
  const ownedSortOptions = [
    ["date-desc", "获取时间降序"],
    ["date-asc", "获取时间升序"],
    ...releaseDateSortOptions,
  ];
  const otherSortOptions = [["excel", "Excel 原始顺序"], ...releaseDateSortOptions];
  const sortByColumn = new Map();
  const groupingByColumn = new Map();
  const renderedGroups = new Map();
  const groupCounts = new Map();
  let groupContainer = gallery;
  const groupNames = {
    champion: ({ skin }) => skin?.championName ?? "未识别英雄",
    quality: ({ skin }) => skin?.quality ?? "未识别品质",
  };
  let activeColumn;
  let columnEntries = [];
  let shown = 0;
  let filtered = [];
  let importAttempt = 0;
  const loadObserver = new IntersectionObserver((entries) => {
    if (shown < filtered.length && entries.some((entry) => entry.isIntersecting)) render();
  }, { rootMargin: "0px 0px 900px" });

  function make(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  }

  function setNotice(message = "") {
    const notice = el("notice");
    notice.textContent = message;
    notice.hidden = !message;
  }

  const sheetSelect = make("select");
  const sheetPicker = make("div", "sheet-picker");
  sheetSelect.id = "worksheet";
  sheetPicker.hidden = true;
  const sheetLabel = make("label", "", "工作表");
  sheetLabel.htmlFor = sheetSelect.id;
  sheetPicker.append(sheetLabel, sheetSelect);
  el("file-kind").after(sheetPicker);
  let sheets = [];

  function showBook(book) {
    el("file-name").textContent = book.fileName;
    el("file-name").title = book.fileName;
    el("file-kind").textContent = "本地工作簿";
    sheets = book.sheets;
    sheetSelect.replaceChildren(...sheets.map(({ name }, index) => new Option(name, String(index))));
    sheetPicker.hidden = sheets.length < 2;
    sheetSelect.value = "0";
    showSheet(sheets[0]);
  }

  function showSheet(sheet) {
    sortByColumn.clear();
    groupingByColumn.clear();
    const columns = SkinGallery.displayColumns(sheet);
    groupNav.replaceChildren();
    for (const column of columns) {
      const button = make("button", "group");
      button.type = "button";
      button.dataset.column = column.id;
      const marker = make("span", "group-marker", "◆");
      marker.setAttribute("aria-hidden", "true");
      button.append(marker, make("span", "group-name", column.title), make("span", "group-count", number.format(column.entries.length)));
      button.addEventListener("click", () => {
        if (activeColumn === column) return;
        showColumn(column);
        window.scrollTo(0, 0);
        button.scrollIntoView({ block: "nearest", inline: "nearest" });
      });
      groupNav.append(button);
    }
    showColumn(columns[0]);
  }

  function showColumn(column) {
    activeColumn = column;
    for (const button of groupNav.children) {
      if (Number(button.dataset.column) === column?.id) button.setAttribute("aria-current", "true");
      else button.removeAttribute("aria-current");
    }
    el("heading").textContent = column?.title ?? "皮肤图鉴";
    columnEntries = (column?.entries ?? []).map((entry) => {
      const skin = matchSkin(entry.value);
      const searchTerms = [entry.value, skin?.name, skin?.championName, skin?.quality, entry.date]
        .filter(Boolean).map(SkinGallery.compactName);
      return { ...entry, skin, searchTerms, acquiredAt: SkinGallery.acquisitionTime(entry.date) };
    });
    const champions = [...new Set(columnEntries.map(({ skin }) => skin?.championName).filter(Boolean))].sort(byName);
    championSelect.replaceChildren(new Option("全部英雄", ""), ...champions.map((name) => new Option(name, name)));
    championSelect.disabled = !champions.length;
    const qualities = [...new Set(columnEntries.map(({ skin }) => skin?.quality).filter(Boolean))]
      .sort(SkinGallery.compareQuality);
    qualitySelect.replaceChildren(new Option("全部品质", ""), ...qualities.map((label) => new Option(label, label)));
    qualitySelect.disabled = !qualities.length;
    const sortOptions = SkinGallery.isOwnedColumn(column) ? ownedSortOptions : otherSortOptions;
    sortSelect.replaceChildren(...sortOptions.map(([value, label]) => new Option(label, value)));
    sortSelect.value = sortByColumn.get(column?.id) ?? sortOptions[0][0];
    sortSelect.disabled = !columnEntries.length;
    groupSelect.value = groupingByColumn.get(column?.id) ?? "";
    groupSelect.disabled = !columnEntries.length;
    search.value = "";
    search.disabled = !columnEntries.length;
    render(true);
  }

  function makePosterImage(className) {
    const image = make("img", className);
    image.alt = "";
    image.loading = "lazy";
    image.decoding = "async";
    image.referrerPolicy = "no-referrer";
    return image;
  }

  function makeCard(entry, heading = "h2") {
    const { value: name, date, skin } = entry;
    const urls = SkinGallery.imagesFor(skin);
    const card = make("li", "card");
    const poster = make("div", "poster");
    const placeholder = make("span", "placeholder", "未匹配到皮肤图片");
    poster.append(placeholder);
    if (urls.length) {
      const image = makePosterImage("skin-art");
      image.addEventListener("load", () => poster.classList.add("art-loaded"));
      placeholder.textContent = "图片暂不可用";
      placeholder.hidden = true;
      let index = 0;
      function requestImage() {
        const next = urls[index++];
        if (!next) {
          image.remove();
          placeholder.hidden = false;
          return;
        }
        image.src = next;
      }
      image.addEventListener("error", requestImage);
      poster.append(image);
      requestImage();
      if (skin.emblemUrls.length) {
        const emblem = makePosterImage("skin-emblem");
        let nextEmblem = 0;
        function requestEmblem() {
          const url = skin.emblemUrls[nextEmblem++];
          if (url) emblem.src = url;
          else emblem.remove();
        }
        emblem.addEventListener("load", () => emblem.classList.add("emblem-loaded"), { once: true });
        emblem.addEventListener("error", requestEmblem);
        poster.append(emblem);
        requestEmblem();
      }
    }

    const caption = make("div", "card-copy");
    const displayName = skin?.name ?? name;
    const nameHeading = make(heading, "skin-name");
    nameHeading.title = displayName;
    for (const part of displayName.split(/(\s+)/)) {
      nameHeading.append(part.trim() ? make("span", "skin-name-part", part) : part);
    }
    caption.append(nameHeading);
    if (skin) {
      const details = make("div", "skin-details");
      details.append(make("span", "skin-champion", skin.championName));
      if (skin.quality !== "普通") {
        const badge = make("span", "skin-quality", skin.quality);
        badge.dataset.quality = skin.quality;
        details.append(badge);
      }
      caption.append(details);
    }
    if (date) caption.append(make("p", "skin-date", "获取时间：" + date));
    card.append(poster, caption);
    return card;
  }

  function byChampion(a, b) {
    if (!a.skin || !b.skin) return Number(Boolean(b.skin)) - Number(Boolean(a.skin));
    return byName(a.skin.championName, b.skin.championName);
  }

  function sortByAcquisition(entries, direction) {
    entries.sort((a, b) => {
      if (a.acquiredAt === null && b.acquiredAt === null) {
        return byChampion(a, b) || (a.skin?.number ?? 0) - (b.skin?.number ?? 0);
      }
      if (a.acquiredAt === null) return 1;
      if (b.acquiredAt === null) return -1;
      return direction * (a.acquiredAt - b.acquiredAt);
    });
  }

  function sortByReleaseDate(entries, direction) {
    entries.sort((a, b) => {
      const first = a.skin?.releaseDate;
      const second = b.skin?.releaseDate;
      if (!first || !second) return Number(Boolean(second)) - Number(Boolean(first));
      return direction * first.localeCompare(second);
    });
  }

  function appendGroup(container, name, count, heading = "h2") {
    const panel = make("li", "skin-group");
    const cards = make("ul", "cards");
    const title = make(heading, "skin-group-title");
    title.append(make("span", "skin-group-name", name),
      make("span", "skin-group-count", number.format(count) + " 款"));
    panel.append(title, cards);
    container.append(panel);
    return cards;
  }

  function appendGroupedCards(entries, groupName) {
    const nested = groupContainer !== gallery;
    for (const entry of entries) {
      const name = groupName(entry);
      let cards = renderedGroups.get(name);
      if (!cards) {
        cards = appendGroup(groupContainer, name, groupCounts.get(name), nested ? "h3" : "h2");
        renderedGroups.set(name, cards);
      }
      cards.append(makeCard(entry, nested ? "h4" : "h3"));
    }
  }

  function render(reset = false) {
    const order = sortSelect.value;
    const quality = qualitySelect.value;
    const grouping = groupSelect.value;
    const groupName = groupNames[grouping];
    if (reset) {
      const query = SkinGallery.compactName(search.value.trim());
      const champion = championSelect.value;
      filtered = columnEntries.filter(({ skin, searchTerms }) =>
        (!champion || skin?.championName === champion) &&
        (!quality || skin?.quality === quality) &&
        (!query || searchTerms.some((term) => term.includes(query))));
      if (order === "date-asc" || order === "date-desc") {
        sortByAcquisition(filtered, order === "date-asc" ? 1 : -1);
      } else if (order === "release-asc" || order === "release-desc") {
        sortByReleaseDate(filtered, order === "release-asc" ? 1 : -1);
      }
      const hasFilters = Boolean(query || champion || quality);
      el("summary").textContent = hasFilters
        ? number.format(filtered.length) + " / " + number.format(columnEntries.length) + " 款"
        : number.format(columnEntries.length) + " 款";
      const empty = el("empty");
      empty.hidden = filtered.length > 0;
      empty.textContent = !activeColumn ? "工作表第一行没有列标题。" :
        hasFilters ? "没有符合筛选条件的项目。" : "这一列没有条目。";
      gallery.classList.toggle("cards-grouped", Boolean(groupName));
      gallery.replaceChildren();
      renderedGroups.clear();
      groupCounts.clear();
      if (groupName) {
        const entriesByGroup = new Map();
        for (const entry of filtered) {
          const name = groupName(entry);
          if (!entriesByGroup.has(name)) entriesByGroup.set(name, []);
          entriesByGroup.get(name).push(entry);
        }
        for (const [name, entries] of entriesByGroup) groupCounts.set(name, entries.length);
        filtered = [...entriesByGroup.values()].flat();
      }
      groupContainer = gallery;
      if (quality && grouping === "champion" && filtered.length) {
        groupContainer = appendGroup(gallery, quality, filtered.length);
        groupContainer.classList.add("cards-grouped");
      }
      shown = 0;
    }

    const end = Math.min(shown + batchSize, filtered.length);
    const batch = filtered.slice(shown, end);
    if (groupName) appendGroupedCards(batch, groupName);
    else gallery.append(...batch.map((entry) => makeCard(entry)));
    shown = end;
    loadTrigger.hidden = shown === filtered.length;
    loadObserver.unobserve(loadTrigger);
    if (!loadTrigger.hidden) loadObserver.observe(loadTrigger);
  }

  el("import").addEventListener("click", () => fileInput.click());
  sheetSelect.addEventListener("change", () => {
    const sheet = sheets[Number(sheetSelect.value)];
    if (!sheet) return;
    setNotice();
    showSheet(sheet);
    window.scrollTo(0, 0);
  });
  search.addEventListener("input", () => render(true));
  championSelect.addEventListener("change", () => render(true));
  qualitySelect.addEventListener("change", () => render(true));
  sortSelect.addEventListener("change", () => {
    sortByColumn.set(activeColumn.id, sortSelect.value);
    render(true);
  });
  groupSelect.addEventListener("change", () => {
    groupingByColumn.set(activeColumn.id, groupSelect.value);
    render(true);
  });
  fileInput.addEventListener("change", async () => {
    const file = fileInput.files[0];
    fileInput.value = "";
    if (!file) return;
    const attempt = ++importAttempt;
    setNotice();
    if (!/\.(xlsx|xlsm|xlsb|xls|csv)$/i.test(file.name)) {
      setNotice("请选择 .xlsx、.xlsm、.xlsb、.xls 或 .csv 文件。");
      return;
    }
    try {
      const bytes = await file.arrayBuffer();
      if (attempt !== importAttempt) return;
      const book = SkinGallery.readWorkbook(file.name, new Uint8Array(bytes));
      if (!book.sheets.length) {
        setNotice("此工作簿没有可读取的工作表。");
        return;
      }
      showBook(book);
      window.scrollTo(0, 0);
    } catch {
      if (attempt === importAttempt) setNotice("无法读取这个 Excel 文件。请确认文件未损坏或加密，再试一次。");
    }
  });
})();
