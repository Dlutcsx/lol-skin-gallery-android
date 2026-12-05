"use strict";

globalThis.SkinGallery = (() => {
  const compactName = (value) => value.normalize("NFKC").toLowerCase().replace(/[\p{P}\p{S}\s]/gu, "");
  const prestigeName = (key) => key.includes("至臻") ? "至臻" + key.replace("至臻", "") : key;

  const isOwnedColumn = (column) => compactName(column?.title ?? "") === "已拥有皮肤";

  function acquisitionColumn(columns) {
    const [owned, dates] = columns;
    if (owned?.id === 0 && isOwnedColumn(owned) && dates?.id === 1 &&
        ["获得时间", "获取时间"].includes(compactName(dates.title))) return dates;
    return null;
  }

  function readWorkbook(fileName, bytes) {
    const workbook = XLSX.read(bytes, { type: "array", cellFormula: false, cellHTML: false, cellNF: true });
    const dateOptions = { date1904: workbook.Workbook?.WBProps?.date1904 };
    const sheets = workbook.SheetNames.map((name) => ({
      name,
      columns: readColumns(workbook.Sheets?.[name] ?? {}, dateOptions),
    }));
    return { fileName, sheets };
  }

  function readColumns(sheet, dateOptions) {
    const columns = new Map();
    const values = [];
    for (const [address, cell] of Object.entries(sheet)) {
      if (!/^[A-Z]+[1-9]\d*$/.test(address) || cell.t === "e") continue;
      const value = String(cell.w ?? cell.v ?? "").trim();
      if (!value) continue;
      const { r: row, c: column } = XLSX.utils.decode_cell(address);
      if (row === 0) {
        columns.set(column, { id: column, title: value, entries: [] });
      } else {
        values.push({ row, column, value, cell });
      }
    }
    const orderedColumns = [...columns.values()].sort((a, b) => a.id - b.id);
    const dates = acquisitionColumn(orderedColumns);
    values.sort((a, b) => a.row - b.row);
    for (const { row, column, value, cell } of values) {
      const isExcelDate = column === dates?.id && cell.t === "n" && XLSX.SSF.is_date(cell.z ?? "");
      const text = isExcelDate ? XLSX.SSF.format("yyyy-mm-dd hh:mm:ss", cell.v, dateOptions) : value;
      columns.get(column)?.entries.push({ row, value: text });
    }
    return orderedColumns;
  }

  const artworkBase = "https://game.gtimg.cn/images/lol/act/img/";
  const emblemHost = "https://raw.communitydragon.org/";
  const emblemResourcePath = "/plugins/rcp-be-lol-game-data/global/";
  const packagedEmblemVersion = "16.23";
  const emblemPaths = {
    "1 Year Celebration": "zh_cn/v1/emblem-images/34.png",
    "10 Year Anniversary": "zh_cn/v1/emblem-images/63.png",
    "11 Year Celebration": "zh_cn/v1/emblem-images/71.png",
    "12 Year Celebration": "zh_cn/v1/emblem-images/80.png",
    "13 Year Celebration": "zh_cn/v1/emblem-images/85.png",
    "14 Year Anniversary": "zh_cn/v1/emblem-images/90.png",
    "15 Year Celebration": "zh_cn/v1/emblem-images/94.png",
    "2 Year Celebration": "zh_cn/v1/emblem-images/35.png",
    "2021 Worlds Final": "zh_cn/v1/emblem-images/65.png",
    "3 Year Celebration": "zh_cn/v1/emblem-images/36.png",
    "4 Year Celebration": "zh_cn/v1/emblem-images/37.png",
    "5 Year Celebration": "zh_cn/v1/emblem-images/38.png",
    "6 Year Celebration": "zh_cn/v1/emblem-images/42.png",
    "7 Year Celebration": "zh_cn/v1/emblem-images/50.png",
    "8 Years Celebration": "zh_cn/v1/emblem-images/55.png",
    "9 Year celebration": "zh_cn/v1/emblem-images/59.png",
    "Champion Limited": "zh_cn/v1/emblem-images/54.png",
    "Courage of the Guardian": "zh_cn/v1/emblem-images/69.png",
    "Dignity of Order": "zh_cn/v1/emblem-images/26.png",
    "Dream Chaser": "zh_cn/v1/emblem-images/56.png",
    "Dream Chaser New": "zh_cn/v1/emblem-images/87.png",
    "EgameLimitednew": "zh_cn/v1/emblem-images/78.png",
    "Emperor": "zh_cn/v1/emblem-images/32.png",
    "Epic": "zh_cn/v1/emblem-images/29.png",
    "Esports Manager Limited": "zh_cn/v1/emblem-images/70.png",
    "Exalted": "zh_cn/v1/emblem-images/88.png",
    "Faith of the Guardian": "zh_cn/v1/emblem-images/60.png",
    "Forge of the Guardian": "zh_cn/v1/emblem-images/77.png",
    "Glory of Harbinger": "zh_cn/v1/emblem-images/25.png",
    "Glory of Justice": "zh_cn/v1/emblem-images/24.png",
    "Glory of the Summit": "zh_cn/v1/emblem-images/52.png",
    "Guardians Dedication": "zh_cn/v1/emblem-images/91.png",
    "Hope of the Guardian": "zh_cn/v1/emblem-images/57.png",
    "Halloween_a": "zh_cn/v1/emblem-images/10.png",
    "Halloween_b": "zh_cn/v1/emblem-images/11.png",
    "Hextech Limited": "zh_cn/v1/emblem-images/43.png",
    "HOL": "zh_cn/v1/emblem-images/84.png",
    "Killer": "zh_cn/v1/emblem-images/39.png",
    "Kindness of Guardian": "zh_cn/v1/emblem-images/49.png",
    "Last Hit": "zh_cn/v1/emblem-images/20.png",
    "Legend": "zh_cn/v1/emblem-images/31.png",
    "Limited": "zh_cn/v1/emblem-images/1.png",
    "LPL": "zh_cn/v1/emblem-images/22.png",
    "lpl 10 years": "zh_cn/v1/emblem-images/74.png",
    "LPL 5th Anniversary": "zh_cn/v1/emblem-images/48.png",
    "LPL Limited": "zh_cn/v1/emblem-images/45.png",
    "MSI": "zh_cn/v1/emblem-images/17.png",
    "Mythic": "zh_cn/v1/emblem-images/68.png",
    "Passion of the Guardian": "zh_cn/v1/emblem-images/86.png",
    "PC Bang Championship": "zh_cn/v1/emblem-images/6.png",
    "PC Bang Prime": "zh_cn/v1/emblem-images/7.png",
    "Perseverence of the Guardian": "zh_cn/v1/emblem-images/62.png",
    "Prestige": "zh_cn/v1/emblem-images/51.png",
    "PrestigeCrystalsmall": "zh_cn/v1/emblem-images/73.png",
    "Pride of Dreamchaser": "zh_cn/v1/emblem-images/64.png",
    "QQ Blue Diamond": "zh_cn/v1/emblem-images/2.png",
    "QQ Club": "zh_cn/v1/emblem-images/3.png",
    "RiftSummitLimited": "zh_cn/v1/emblem-images/76.png",
    "SaverLimited": "zh_cn/v1/emblem-images/79.png",
    "Sincerity of the Guardian": "zh_cn/v1/emblem-images/93.png",
    "Snowdown": "zh_cn/v1/emblem-images/9.png",
    "Superior Warrior": "zh_cn/v1/emblem-images/23.png",
    "Superior Warrior Limited": "zh_cn/v1/emblem-images/46.png",
    "TGA": "zh_cn/v1/emblem-images/5.png",
    "TGC": "zh_cn/v1/emblem-images/4.png",
    "the City Hero": "zh_cn/v1/emblem-images/18.png",
    "Treasures": "zh_cn/v1/emblem-images/33.png",
    "Ultimate": "zh_cn/v1/emblem-images/44.png",
    "Valentine": "zh_cn/v1/emblem-images/8.png",
    "Valentine New": "zh_cn/v1/emblem-images/67.png",
    "Victory Champion": "zh_cn/v1/emblem-images/82.png",
    "Vision of Explorer": "zh_cn/v1/emblem-images/27.png",
    "Warrior": "zh_cn/v1/emblem-images/30.png",
    "We are Champions": "zh_cn/v1/emblem-images/81.png",
    "Wisdom of Pioneer": "zh_cn/v1/emblem-images/28.png",
    "Year of Bunny": "zh_cn/v1/emblem-images/72.png",
    "Year of Loong 2024": "zh_cn/v1/emblem-images/83.png",
    "Year of mouse": "zh_cn/v1/emblem-images/58.png",
    "Year of Ox": "zh_cn/v1/emblem-images/61.png",
    "Year of Pig": "zh_cn/v1/emblem-images/53.png",
    "Year of the Dog": "zh_cn/v1/emblem-images/47.png",
    "Year of the Dragon": "zh_cn/v1/emblem-images/13.png",
    "Year of the Goat": "zh_cn/v1/emblem-images/15.png",
    "Year of the Horse": "zh_cn/v1/emblem-images/14.png",
    "Year of the Horse 2026": "zh_cn/v1/emblem-images/92.png",
    "Year of the Monkey": "zh_cn/v1/emblem-images/12.png",
    "Year of the Rooster": "zh_cn/v1/emblem-images/41.png",
    "Year of the Snake": "zh_cn/v1/emblem-images/16.png",
    "Year of the Snake 2025": "zh_cn/v1/emblem-images/89.png",
    "Year of Tiger": "zh_cn/v1/emblem-images/66.png",
  };
  const qualityNames = {
    common: "普通",
    HOL: "传奇殿堂",
    Exalted: "圣堂级",
    Treasures: "典藏",
    Ultimate: "终极",
    Mythic: "神话",
    Prestige: "至臻",
    PrestigeCrystalsmall: "至臻",
    Limited: "限定",
    Legend: "传说",
    Epic: "史诗",
    Emperor: "王者",
    Warrior: "勇士",
    "Superior Warrior": "勇士",
    "Superior Warrior Limited": "勇士限定",
    "Hextech Limited": "海克斯限定",
    "Champion Limited": "冠军限定",
    "LPL Limited": "LPL 限定",
    Snowdown: "冰雪节限定",
    Halloween_a: "万圣节限定",
    Halloween_b: "万圣节限定",
    Valentine: "情人节限定",
    "Valentine New": "情人节限定",
    "Year of mouse": "鼠年限定",
    "Year of Ox": "牛年限定",
    "Year of Tiger": "虎年限定",
    "Year of Bunny": "兔年限定",
    "Year of the Dragon": "龙年限定",
    "Year of Loong 2024": "龙年限定",
    "Year of the Snake": "蛇年限定",
    "Year of the Snake 2025": "蛇年限定",
    "Year of the Horse": "马年限定",
    "Year of the Horse 2026": "马年限定",
    "Year of the Goat": "羊年限定",
    "Year of the Monkey": "猴年限定",
    "Year of the Rooster": "鸡年限定",
    "Year of the Dog": "狗年限定",
    "Year of Pig": "猪年限定",
    "2021 Worlds Final": "全球总决赛限定",
    "LPL 5th Anniversary": "LPL 五周年",
    "lpl 10 years": "LPL 十周年",
    "Esports Manager Limited": "电竞经理限定",
    // Text transcribed from the Simplified Chinese client emblems.
    "Courage of the Guardian": "守护者的勇气",
    "Dignity of Order": "守序者的尊严",
    "Dream Chaser": "逐梦者的初心",
    "Dream Chaser New": "逐梦者的初心",
    EgameLimitednew: "电竞经理限定",
    "Faith of the Guardian": "守护者的信念",
    "Forge of the Guardian": "守护者的奋进",
    "Glory of Harbinger": "先驱者的荣耀",
    "Glory of Justice": "正义的荣耀",
    "Glory of the Summit": "巅峰的荣耀",
    "Guardians Dedication": "守护者的奉献",
    "Hope of the Guardian": "守护者的希望",
    Killer: "杀敌大神",
    "Kindness of Guardian": "守护者的善良",
    LPL: "英雄联盟职业联赛",
    "Last Hit": "补刀大神",
    MSI: "MSI专属",
    "PC Bang Championship": "网吧冠军",
    "PC Bang Prime": "网吧特权",
    "Passion of the Guardian": "守护者的热情",
    "Perseverence of the Guardian": "守护者的坚毅",
    "Pride of Dreamchaser": "筑梦者的骄傲",
    "QQ Blue Diamond": "蓝钻贵族",
    "QQ Club": "QQ会员",
    RiftSummitLimited: "峡谷之巅限定",
    SaverLimited: "拯救者限定",
    "Sincerity of the Guardian": "守护者的赤诚",
    TGA: "TGA限定",
    TGC: "TGC限定",
    "Victory Champion": "英雄必胜",
    "Vision of Explorer": "探索者的远见",
    "We are Champions": "吾辈皆英雄",
    "Wisdom of Pioneer": "开拓者的卓识",
    "the City Hero": "城市英雄",
  };

  const qualityOrder = [
    "传奇殿堂", "圣堂级", "典藏", "终极", "神话", "至臻", "限定", "传说", "史诗", "王者", "勇士",
  ];
  const qualityRanks = new Map(qualityOrder.map((label, rank) => [label, rank]));
  const byLabel = new Intl.Collator("zh", { numeric: true }).compare;

  function qualityLabel(code) {
    const anniversary = /^(\d+) Years? (?:Celebration|Anniversary)$/i.exec(code);
    if (anniversary) return anniversary[1] + " 周年限定";
    return Object.hasOwn(qualityNames, code) ? qualityNames[code] : code;
  }

  function qualityRank(label) {
    if (label === "普通") return qualityOrder.length + 1;
    if (!label) return qualityOrder.length + 2;
    return qualityRanks.get(label) ?? (label.includes("限定") ? qualityRanks.get("限定") : qualityOrder.length);
  }

  function compareQuality(a, b) {
    const rank = qualityRank(a) - qualityRank(b);
    if (rank) return rank;
    if (a === "限定" || b === "限定") return Number(b === "限定") - Number(a === "限定");
    return byLabel(a ?? "", b ?? "");
  }

  function emblemUrlsFor(tag, file, version) {
    const known = Object.hasOwn(emblemPaths, tag) ? emblemPaths[tag] : null;
    if (!/^\d+\.\d+$/.test(version ?? "") || !/^[a-z0-9_-]+\.png$/.test(file ?? "")) {
      return known ? [emblemHost + packagedEmblemVersion + emblemResourcePath + known] : [];
    }

    const relative = "/v1/emblem-images/" + file;
    const base = emblemHost + version + emblemResourcePath;
    if (version === packagedEmblemVersion && known?.endsWith(relative)) return [base + known];
    return [base + "zh_cn" + relative, base + "default" + relative];
  }

  function validReleaseDate(date) {
    if (typeof date !== "string" || !/^(?!0000)\d{4}-\d{2}-\d{2}$/.test(date)) return null;
    const day = new Date(date + "T00:00:00Z");
    return Number.isFinite(day.getTime()) && day.toISOString().slice(0, 10) === date ? date : null;
  }

  function catalogLookup(catalog) {
    const ids = new Map();
    const officialNames = new Map();
    const nameAliases = new Map();

    function addName(target, name, skin) {
      if (!name) return;
      const key = compactName(name);
      if (!key) return;
      const existing = target.get(key);
      if (existing === undefined) target.set(key, skin);
      else if (existing !== skin) target.set(key, null);
    }

    const { champions, aliases, clientVersion, emblemFiles, releaseDates } = catalog;
    for (const [, championName, skins] of champions) {
      for (const [id, number, name, sourceTag = "common", loadingFile, splashFile = loadingFile] of skins) {
        // Preserve the corrected label for older Tencent-only catalogs.
        const tag = !clientVersion && id === "114051" && sourceTag === "common" ? "Prestige" : sourceTag;
        const emblemUrls = emblemUrlsFor(tag, emblemFiles?.[id], clientVersion);
        const releaseDate = validReleaseDate(releaseDates?.[id]);
        const skin = { id, number, name, championName, quality: qualityLabel(tag), loadingFile, splashFile, emblemUrls, releaseDate };
        ids.set(id, skin);
        addName(officialNames, name, skin);
        addName(nameAliases, prestigeName(compactName(name)), skin);
        if (!compactName(name).includes(compactName(championName))) {
          addName(nameAliases, name + championName, skin);
        }
      }
    }

    for (const [name, id] of Object.entries(aliases)) {
      const skin = ids.get(id);
      if (skin) addName(nameAliases, name, skin);
    }

    return (query) => {
      const key = compactName(query);
      if (/^\d+$/.test(key) && ids.has(key)) return ids.get(key);
      if (officialNames.has(key)) return officialNames.get(key);
      return nameAliases.get(key) ?? nameAliases.get(prestigeName(key));
    };
  }

  function displayColumns(sheet) {
    const dates = acquisitionColumn(sheet.columns);
    if (!dates) return sheet.columns;
    const [owned, , ...otherColumns] = sheet.columns;

    const datesByRow = new Map(dates.entries.map(({ row, value }) => [row, value]));
    const ownedEntries = owned.entries.map((entry) => ({
      ...entry,
      date: datesByRow.get(entry.row) ?? "未知",
    }));
    return [{ ...owned, title: "已拥有皮肤", entries: ownedEntries }, ...otherColumns];
  }

  function acquisitionTime(value) {
    const parts = /^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})(?:[T\s]+(\d{1,2}):(\d{2})(?::(\d{2}))?)?$/.exec(value ?? "");
    if (!parts) return null;
    const [, year, month, day, hour = "0", minute = "0", second = "0"] = parts;
    return Date.UTC(+year, +month - 1, +day, +hour, +minute, +second);
  }

  function imagesFor(skin) {
    if (!skin) return [];
    const { loadingFile, splashFile } = skin;
    const images = [];
    if (loadingFile) images.push(artworkBase + "skinloading/" + loadingFile);
    if (splashFile) images.push(artworkBase + "skin/big_" + splashFile);
    return images;
  }

  return { readWorkbook, catalogLookup, displayColumns, isOwnedColumn, acquisitionTime, imagesFor, compareQuality, compactName, validReleaseDate };
})();

if (typeof module !== "undefined") module.exports = SkinGallery;
