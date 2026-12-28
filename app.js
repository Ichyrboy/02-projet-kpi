(() => {
  "use strict";

  const STORAGE_KEY = "kpi_dashboard_state_v1";
  const REQUIRED_HEADERS = ["titre", "categorie", "valeur", "statut", "date"];

  const STATUS_ORDER = {
    "Terminé": 1,
    "En cours": 2,
    "En attente": 3,
  };

  const STATUS_ALIASES = new Map([
    ["termine", "Terminé"],
    ["terminee", "Terminé"],
    ["complete", "Terminé"],
    ["completed", "Terminé"],
    ["done", "Terminé"],
    ["fini", "Terminé"],
    ["finie", "Terminé"],
    ["cloture", "Terminé"],
    ["cloturee", "Terminé"],
    ["en cours", "En cours"],
    ["encours", "En cours"],
    ["in progress", "En cours"],
    ["actif", "En cours"],
    ["active", "En cours"],
    ["en attente", "En attente"],
    ["enattente", "En attente"],
    ["pending", "En attente"],
    ["a faire", "En attente"],
    ["todo", "En attente"],
    ["planifie", "En attente"],
    ["planifiee", "En attente"],
  ]);

  const DEFAULT_RECORDS = [
    { id: 1, titre: "Refonte du tunnel de paiement", categorie: "Produit", valeur: 1850, statut: "Terminé", date: "2026-12-26" },
    { id: 2, titre: "Campagne email de fin d'année", categorie: "Marketing", valeur: 1240, statut: "Terminé", date: "2026-12-24" },
    { id: 3, titre: "Renouvellement comptes grands clients", categorie: "Ventes", valeur: 3400, statut: "En cours", date: "2026-12-27" },
    { id: 4, titre: "Automatisation des tickets niveau 1", categorie: "Support", valeur: 920, statut: "Terminé", date: "2026-12-21" },
    { id: 5, titre: "Migration base analytique v2", categorie: "Opérations", valeur: 2150, statut: "En cours", date: "2026-12-25" },
    { id: 6, titre: "Webinaire acquisition B2B", categorie: "Marketing", valeur: 780, statut: "Terminé", date: "2026-12-18" },
    { id: 7, titre: "Déploiement tableau mobile", categorie: "Produit", valeur: 1490, statut: "En cours", date: "2026-12-23" },
    { id: 8, titre: "Prospection secteur santé", categorie: "Ventes", valeur: 2680, statut: "En attente", date: "2026-12-20" },
    { id: 9, titre: "Mise à jour base de connaissances", categorie: "Support", valeur: 540, statut: "Terminé", date: "2026-12-16" },
    { id: 10, titre: "Audit sécurité trimestriel", categorie: "Opérations", valeur: 1120, statut: "Terminé", date: "2026-12-19" },
    { id: 11, titre: "Partenariat agence régionale", categorie: "Ventes", valeur: 1960, statut: "Terminé", date: "2026-12-22" },
    { id: 12, titre: "Optimisation des pages tarifs", categorie: "Marketing", valeur: 630, statut: "En attente", date: "2026-12-15" },
    { id: 13, titre: "Export comptable automatisé", categorie: "Produit", valeur: 1310, statut: "En attente", date: "2026-12-17" },
    { id: 14, titre: "Réduction délai première réponse", categorie: "Support", valeur: 810, statut: "En cours", date: "2026-12-28" },
  ];

  const numberFormatter = new Intl.NumberFormat("fr-FR", {
    maximumFractionDigits: 2,
  });

  const percentFormatter = new Intl.NumberFormat("fr-FR", {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  });

  const dateFormatter = new Intl.DateTimeFormat("fr-FR", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });

  const dateTimeFormatter = new Intl.DateTimeFormat("fr-FR", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });

  const els = {
    sourceBadge: document.getElementById("data-source-badge"),
    csvFileInput: document.getElementById("csv-file-input"),
    importBtn: document.getElementById("import-btn"),
    exportBtn: document.getElementById("export-btn"),
    resetBtn: document.getElementById("reset-btn"),
    banner: document.getElementById("status-banner"),
    bannerTitle: document.getElementById("banner-title"),
    bannerMessage: document.getElementById("banner-message"),
    bannerDetails: document.getElementById("banner-details"),
    bannerClose: document.getElementById("banner-close"),
    kpiVolume: document.getElementById("kpi-volume"),
    kpiVolumeSub: document.getElementById("kpi-volume-sub"),
    kpiAverage: document.getElementById("kpi-average"),
    kpiAverageSub: document.getElementById("kpi-average-sub"),
    kpiCompletion: document.getElementById("kpi-completion"),
    kpiCompletionBar: document.getElementById("kpi-completion-bar"),
    kpiCompletionSub: document.getElementById("kpi-completion-sub"),
    kpiUpdated: document.getElementById("kpi-updated"),
    kpiUpdatedSub: document.getElementById("kpi-updated-sub"),
    breakdownList: document.getElementById("category-breakdown"),
    breakdownHint: document.getElementById("breakdown-hint"),
    searchInput: document.getElementById("search-input"),
    searchClear: document.getElementById("search-clear"),
    categoryFilter: document.getElementById("category-filter"),
    clearFiltersBtn: document.getElementById("clear-filters-btn"),
    rowCount: document.getElementById("row-count"),
    formatToggleBtn: document.getElementById("format-toggle-btn"),
    formatHelp: document.getElementById("csv-format-help"),
    dropZone: document.getElementById("drop-zone"),
    tableBody: document.getElementById("table-body"),
    tableFoot: document.getElementById("table-foot"),
    footTotal: document.getElementById("foot-total"),
    footMeta: document.getElementById("foot-meta"),
    emptyState: document.getElementById("empty-state"),
    emptyResetFilters: document.getElementById("empty-reset-filters"),
    sortButtons: Array.from(document.querySelectorAll(".sort-btn")),
    resetDialog: document.getElementById("reset-dialog"),
  };

  let state = {
    records: [],
    source: "sample", // "sample" | "imported"
    savedAt: null,
    selectedCategory: "",
    searchQuery: "",
    sortKey: "date",
    sortDir: "desc",
  };

  function normalizeText(value) {
    return String(value ?? "")
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .trim()
      .toLowerCase()
      .replace(/\s+/g, " ");
  }

  function isValidIsoDate(str) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(str)) {
      return false;
    }
    const [year, month, day] = str.split("-").map(Number);
    const parsed = new Date(Date.UTC(year, month - 1, day));
    return (
      parsed.getUTCFullYear() === year &&
      parsed.getUTCMonth() === month - 1 &&
      parsed.getUTCDate() === day
    );
  }

  function formatIsoDate(isoDate) {
    if (!isoDate || !isValidIsoDate(isoDate)) return "—";
    const [year, month, day] = isoDate.split("-").map(Number);
    return dateFormatter.format(new Date(Date.UTC(year, month - 1, day, 12)));
  }

  function formatTimestamp(isoString) {
    if (!isoString) return "";
    const parsed = new Date(isoString);
    if (Number.isNaN(parsed.getTime())) return "";
    return dateTimeFormatter.format(parsed);
  }

  function pluralize(count, singular, plural) {
    return count > 1 ? plural : singular;
  }

  function parseNumericValue(raw, decimalCommaAllowed) {
    let cleaned = String(raw ?? "")
      .trim()
      .replace(/[\s\u00A0\u202F]/g, "");

    if (!cleaned) return NaN;

    if (decimalCommaAllowed) {
      if (cleaned.includes(",") && !cleaned.includes(".")) {
        cleaned = cleaned.replace(",", ".");
      } else if (cleaned.includes(",") && cleaned.includes(".")) {
        cleaned = cleaned.replace(/\./g, "").replace(",", ".");
      }
    } else if (cleaned.includes(",") && !cleaned.includes(".")) {
      // Allow decimal comma inside quoted fields even with comma-separated CSV
      if (/^-?\d+,\d+$/.test(cleaned)) {
        cleaned = cleaned.replace(",", ".");
      }
    }

    const num = Number(cleaned);
    return Number.isFinite(num) ? num : NaN;
  }

  function normalizeStatus(raw) {
    const key = normalizeText(raw);
    return STATUS_ALIASES.get(key) || null;
  }

  function statusClassName(statut) {
    if (statut === "Terminé") return "status-done";
    if (statut === "En cours") return "status-progress";
    return "status-pending";
  }

  function cloneDefaults() {
    return DEFAULT_RECORDS.map((item) => ({ ...item }));
  }

  function isValidRecord(item) {
    return (
      item &&
      typeof item === "object" &&
      typeof item.titre === "string" &&
      item.titre.trim().length > 0 &&
      typeof item.categorie === "string" &&
      item.categorie.trim().length > 0 &&
      typeof item.valeur === "number" &&
      Number.isFinite(item.valeur) &&
      item.valeur >= 0 &&
      typeof item.statut === "string" &&
      Object.prototype.hasOwnProperty.call(STATUS_ORDER, item.statut) &&
      typeof item.date === "string" &&
      isValidIsoDate(item.date)
    );
  }

  function loadStateFromStorage() {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) {
        return {
          records: cloneDefaults(),
          source: "sample",
          savedAt: new Date().toISOString(),
        };
      }
      const parsed = JSON.parse(raw);
      if (
        !parsed ||
        !Array.isArray(parsed.records) ||
        parsed.records.length === 0 ||
        !parsed.records.every(isValidRecord)
      ) {
        return {
          records: cloneDefaults(),
          source: "sample",
          savedAt: new Date().toISOString(),
        };
      }
      return {
        records: parsed.records.map((item, idx) => ({
          id: idx + 1,
          titre: item.titre.trim(),
          categorie: item.categorie.trim(),
          valeur: item.valeur,
          statut: item.statut,
          date: item.date,
        })),
        source: parsed.source === "imported" ? "imported" : "sample",
        savedAt: typeof parsed.savedAt === "string" ? parsed.savedAt : new Date().toISOString(),
      };
    } catch {
      return {
        records: cloneDefaults(),
        source: "sample",
        savedAt: new Date().toISOString(),
      };
    }
  }

  function persistState() {
    try {
      window.localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          records: state.records,
          source: state.source,
          savedAt: state.savedAt,
        })
      );
      return true;
    } catch {
      return false;
    }
  }

  function showBanner(type, title, message, details = []) {
    els.banner.className = `banner is-${type}`;
    els.bannerTitle.textContent = title;
    els.bannerMessage.textContent = message;
    els.bannerDetails.replaceChildren();

    if (details.length > 0) {
      const maxVisible = 8;
      details.slice(0, maxVisible).forEach((detail) => {
        const li = document.createElement("li");
        li.textContent = detail;
        els.bannerDetails.appendChild(li);
      });
      if (details.length > maxVisible) {
        const li = document.createElement("li");
        li.textContent = `… et ${details.length - maxVisible} autre(s) erreur(s).`;
        els.bannerDetails.appendChild(li);
      }
      els.bannerDetails.hidden = false;
    } else {
      els.bannerDetails.hidden = true;
    }

    els.banner.hidden = false;
  }

  function hideBanner() {
    els.banner.hidden = true;
  }

  // RFC 4180 CSV parser supporting quoted values, escaped quotes, CRLF/LF, and delimiter detection
  function detectDelimiter(csvText) {
    const firstLine = csvText.split(/\r\n|\n|\r/, 1)[0] || "";
    let inQuotes = false;
    let commas = 0;
    let semicolons = 0;

    for (let i = 0; i < firstLine.length; i += 1) {
      const ch = firstLine[i];
      if (ch === '"') {
        if (inQuotes && firstLine[i + 1] === '"') {
          i += 1;
        } else {
          inQuotes = !inQuotes;
        }
      } else if (!inQuotes) {
        if (ch === ",") commas += 1;
        if (ch === ";") semicolons += 1;
      }
    }

    return semicolons > commas ? ";" : ",";
  }

  function parseCsvMatrix(csvText, delimiter) {
    const rows = [];
    let currentRow = [];
    let currentField = "";
    let inQuotes = false;

    for (let i = 0; i < csvText.length; i += 1) {
      const ch = csvText[i];

      if (inQuotes) {
        if (ch === '"') {
          if (csvText[i + 1] === '"') {
            currentField += '"';
            i += 1;
          } else {
            inQuotes = false;
          }
        } else {
          currentField += ch;
        }
        continue;
      }

      if (ch === '"') {
        inQuotes = true;
      } else if (ch === delimiter) {
        currentRow.push(currentField);
        currentField = "";
      } else if (ch === "\r" || ch === "\n") {
        if (ch === "\r" && csvText[i + 1] === "\n") {
          i += 1;
        }
        currentRow.push(currentField);
        rows.push(currentRow);
        currentRow = [];
        currentField = "";
      } else {
        currentField += ch;
      }
    }

    if (inQuotes) {
      return { error: "Guillemet double non fermé détecté dans le fichier CSV." };
    }

    if (currentField.length > 0 || currentRow.length > 0) {
      currentRow.push(currentField);
      rows.push(currentRow);
    }

    return { rows };
  }

  function parseAndValidateCsv(rawText) {
    const cleanedText = rawText.replace(/^\uFEFF/, "");
    if (!cleanedText.trim()) {
      return {
        ok: false,
        title: "Fichier CSV vide",
        message: "Le fichier sélectionné ne contient aucune donnée.",
        details: [],
      };
    }

    const delimiter = detectDelimiter(cleanedText);
    const parsed = parseCsvMatrix(cleanedText, delimiter);
    if (parsed.error) {
      return {
        ok: false,
        title: "Syntaxe CSV invalide",
        message: parsed.error,
        details: [],
      };
    }

    const nonEmptyRows = parsed.rows
      .map((cells, index) => ({ cells, lineNumber: index + 1 }))
      .filter(({ cells }) => cells.some((cell) => cell.trim() !== ""));

    if (nonEmptyRows.length === 0) {
      return {
        ok: false,
        title: "Fichier CSV vide",
        message: "Aucune ligne exploitable n'a été trouvée.",
        details: [],
      };
    }

    const headerRow = nonEmptyRows[0].cells.map((cell) => normalizeText(cell));
    const headerIndex = {};
    headerRow.forEach((name, idx) => {
      if (name && headerIndex[name] === undefined) {
        headerIndex[name] = idx;
      }
    });

    const missingHeaders = REQUIRED_HEADERS.filter((req) => headerIndex[req] === undefined);
    if (missingHeaders.length > 0) {
      const detected = nonEmptyRows[0].cells.map((c) => c.trim()).filter(Boolean);
      return {
        ok: false,
        title: "En-têtes CSV invalides",
        message: `Colonnes manquantes : ${missingHeaders.join(", ")}. Format attendu : ${REQUIRED_HEADERS.join(", ")}.`,
        details: [
          detected.length > 0
            ? `Colonnes détectées : ${detected.join(", ")}`
            : "Aucune colonne d'en-tête détectée.",
        ],
      };
    }

    const dataRows = nonEmptyRows.slice(1);
    if (dataRows.length === 0) {
      return {
        ok: false,
        title: "Aucune ligne de données",
        message: "Les en-têtes sont valides, mais le fichier ne contient aucune entrée sous la ligne d'en-tête.",
        details: [],
      };
    }

    const validRecords = [];
    const errors = [];
    const decimalCommaAllowed = delimiter === ";";

    dataRows.forEach(({ cells, lineNumber }) => {
      const titre = String(cells[headerIndex.titre] ?? "").trim();
      const categorie = String(cells[headerIndex.categorie] ?? "").trim();
      const rawValeur = cells[headerIndex.valeur];
      const rawStatut = cells[headerIndex.statut];
      const date = String(cells[headerIndex.date] ?? "").trim();

      const rowIssues = [];
      if (!titre) rowIssues.push("titre vide");
      if (!categorie) rowIssues.push("catégorie vide");

      const valeur = parseNumericValue(rawValeur, decimalCommaAllowed);
      if (!Number.isFinite(valeur) || valeur < 0) {
        rowIssues.push(`valeur invalide ("${String(rawValeur ?? "").trim()}")`);
      }

      const statut = normalizeStatus(rawStatut);
      if (!statut) {
        rowIssues.push(`statut non reconnu ("${String(rawStatut ?? "").trim()}")`);
      }

      if (!isValidIsoDate(date)) {
        rowIssues.push(`date invalide ("${date}", attendu AAAA-MM-JJ)`);
      }

      if (rowIssues.length > 0) {
        errors.push(`Ligne ${lineNumber} : ${rowIssues.join(" ; ")}.`);
        return;
      }

      validRecords.push({
        id: validRecords.length + 1,
        titre,
        categorie,
        valeur,
        statut,
        date,
      });
    });

    if (validRecords.length === 0) {
      return {
        ok: false,
        title: "Import impossible",
        message: "Aucune ligne valide n'a pu être importée. Vos données actuelles ont été conservées.",
        details: errors,
      };
    }

    return {
      ok: true,
      records: validRecords,
      errors,
    };
  }

  function handleCsvFile(file) {
    if (!file) return;

    const reader = new FileReader();
    reader.onload = () => {
      const text = typeof reader.result === "string" ? reader.result : "";
      const result = parseAndValidateCsv(text);

      if (!result.ok) {
        showBanner("error", result.title, result.message, result.details);
        return;
      }

      state.records = result.records;
      state.source = "imported";
      state.savedAt = new Date().toISOString();
      state.selectedCategory = "";
      state.searchQuery = "";
      els.searchInput.value = "";
      els.searchClear.hidden = true;

      const persisted = persistState();
      render();

      const storageNote = persisted
        ? " Sauvegardé dans localStorage."
        : " Attention : impossible de sauvegarder dans localStorage.";

      if (result.errors.length > 0) {
        showBanner(
          "warning",
          "Import CSV partiel",
          `${result.records.length} ${pluralize(result.records.length, "ligne importée", "lignes importées")} depuis « ${file.name} » (${result.errors.length} ignorée(s)).${storageNote}`,
          result.errors
        );
      } else {
        showBanner(
          "success",
          "Import CSV réussi",
          `${result.records.length} ${pluralize(result.records.length, "ligne importée", "lignes importées")} depuis « ${file.name} ».${storageNote}`
        );
      }
    };

    reader.onerror = () => {
      showBanner(
        "error",
        "Erreur de lecture",
        `Impossible de lire le fichier « ${file.name} ». Vérifiez qu'il s'agit d'un fichier texte CSV valide.`
      );
    };

    reader.readAsText(file, "UTF-8");
  }

  function escapeCsvField(value) {
    let str = String(value ?? "");
    if (typeof value === "string" && /^[=+\-@\t\r\n]/.test(str)) {
      str = `'${str}`;
    }
    if (/[",\r\n;]/.test(str)) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  }

  function exportFilteredCsv() {
    const rows = getFilteredAndSortedRecords();
    if (rows.length === 0) {
      showBanner("warning", "Export annulé", "Aucune ligne filtrée à exporter.");
      return;
    }

    const lines = [REQUIRED_HEADERS.join(",")];
    rows.forEach((row) => {
      lines.push(
        [
          escapeCsvField(row.titre),
          escapeCsvField(row.categorie),
          escapeCsvField(row.valeur),
          escapeCsvField(row.statut),
          escapeCsvField(row.date),
        ].join(",")
      );
    });

    const csvContent = `\uFEFF${lines.join("\r\n")}\r\n`;
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);

    const today = new Date();
    const y = today.getFullYear();
    const m = String(today.getMonth() + 1).padStart(2, "0");
    const d = String(today.getDate()).padStart(2, "0");
    const filename = `kpi-export-${y}-${m}-${d}.csv`;

    const link = document.createElement("a");
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);

    showBanner(
      "success",
      "Export CSV généré",
      `${rows.length} ${pluralize(rows.length, "ligne exportée", "lignes exportées")} dans « ${filename} ».`
    );
  }

  function getFilteredRecords() {
    const query = normalizeText(state.searchQuery);
    return state.records.filter((row) => {
      if (state.selectedCategory && row.categorie !== state.selectedCategory) {
        return false;
      }
      if (!query) return true;
      const haystack = normalizeText(
        `${row.titre} ${row.categorie} ${row.statut} ${row.date} ${row.valeur}`
      );
      return haystack.includes(query);
    });
  }

  function getFilteredAndSortedRecords() {
    const filtered = getFilteredRecords();
    const { sortKey, sortDir } = state;
    const factor = sortDir === "asc" ? 1 : -1;

    return filtered.slice().sort((a, b) => {
      let comparison = 0;
      if (sortKey === "valeur") {
        comparison = a.valeur - b.valeur;
      } else if (sortKey === "statut") {
        comparison = (STATUS_ORDER[a.statut] || 99) - (STATUS_ORDER[b.statut] || 99);
      } else if (sortKey === "date") {
        comparison = a.date.localeCompare(b.date);
      } else {
        comparison = String(a[sortKey]).localeCompare(String(b[sortKey]), "fr", {
          sensitivity: "base",
        });
      }
      if (comparison === 0) {
        comparison = a.titre.localeCompare(b.titre, "fr", { sensitivity: "base" });
      }
      return comparison * factor;
    });
  }

  function renderCategoryFilter() {
    const categories = Array.from(new Set(state.records.map((r) => r.categorie))).sort((a, b) =>
      a.localeCompare(b, "fr", { sensitivity: "base" })
    );

    if (state.selectedCategory && !categories.includes(state.selectedCategory)) {
      state.selectedCategory = "";
    }

    const fragment = document.createDocumentFragment();
    const defaultOpt = document.createElement("option");
    defaultOpt.value = "";
    defaultOpt.textContent = "Toutes les catégories";
    fragment.appendChild(defaultOpt);

    categories.forEach((cat) => {
      const opt = document.createElement("option");
      opt.value = cat;
      opt.textContent = cat;
      fragment.appendChild(opt);
    });

    els.categoryFilter.replaceChildren(fragment);
    els.categoryFilter.value = state.selectedCategory;
  }

  function renderKpis(filteredRows) {
    const totalCount = state.records.length;
    const count = filteredRows.length;
    const volume = filteredRows.reduce((sum, r) => sum + r.valeur, 0);
    const average = count > 0 ? volume / count : 0;
    const completed = filteredRows.filter((r) => r.statut === "Terminé").length;
    const completionRate = count > 0 ? (completed / count) * 100 : 0;

    // Volume total
    els.kpiVolume.textContent = numberFormatter.format(volume);
    if (count === totalCount) {
      els.kpiVolumeSub.textContent = `${count} ${pluralize(count, "entrée", "entrées")} au total`;
    } else {
      els.kpiVolumeSub.textContent = `${count} sur ${totalCount} ${pluralize(totalCount, "entrée", "entrées")} filtrées`;
    }

    // Moyenne
    els.kpiAverage.textContent = count > 0 ? numberFormatter.format(average) : "0";
    if (count > 0) {
      const values = filteredRows.map((r) => r.valeur);
      const min = Math.min(...values);
      const max = Math.max(...values);
      els.kpiAverageSub.textContent = `Étendue : ${numberFormatter.format(min)} – ${numberFormatter.format(max)}`;
    } else {
      els.kpiAverageSub.textContent = "Étendue : —";
    }

    // Taux de complétion
    els.kpiCompletion.textContent = `${percentFormatter.format(completionRate)}\u00A0%`;
    els.kpiCompletionBar.style.width = `${Math.max(0, Math.min(100, completionRate)).toFixed(1)}%`;
    els.kpiCompletionSub.textContent = `${completed} sur ${count} ${pluralize(count, "terminée", "terminées")}`;

    // Dernière mise à jour
    if (count > 0) {
      const latestDate = filteredRows.reduce(
        (latest, r) => (r.date > latest ? r.date : latest),
        filteredRows[0].date
      );
      els.kpiUpdated.textContent = formatIsoDate(latestDate);
    } else {
      els.kpiUpdated.textContent = "—";
    }

    const savedFormatted = formatTimestamp(state.savedAt);
    els.kpiUpdatedSub.textContent = savedFormatted
      ? `Sauvegardé le ${savedFormatted}`
      : "Aucune sauvegarde locale";
  }

  function renderBreakdown() {
    // When only search is applied, breakdown reflects search; clicking toggles category filter
    const query = normalizeText(state.searchQuery);
    const baseRows = state.records.filter((row) => {
      if (!query) return true;
      return normalizeText(`${row.titre} ${row.categorie} ${row.statut} ${row.date} ${row.valeur}`).includes(query);
    });

    const totalsByCat = new Map();
    baseRows.forEach((row) => {
      totalsByCat.set(row.categorie, (totalsByCat.get(row.categorie) || 0) + row.valeur);
    });

    els.breakdownList.replaceChildren();

    if (totalsByCat.size === 0) {
      const msg = document.createElement("p");
      msg.className = "breakdown-empty";
      msg.textContent = "Aucune catégorie à afficher pour la recherche actuelle.";
      els.breakdownList.appendChild(msg);
      els.breakdownHint.textContent = "";
      return;
    }

    const entries = Array.from(totalsByCat.entries()).sort((a, b) => b[1] - a[1]);
    const grandTotal = entries.reduce((sum, [, val]) => sum + val, 0);
    const maxVal = entries[0][1] || 1;

    els.breakdownHint.textContent = state.selectedCategory
      ? `Filtre actif : ${state.selectedCategory} (cliquer pour retirer)`
      : "Cliquez sur une catégorie pour filtrer";

    entries.forEach(([category, amount]) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "breakdown-item";
      const isActive = state.selectedCategory === category;
      if (isActive) btn.classList.add("is-active");
      btn.setAttribute("aria-pressed", String(isActive));

      const top = document.createElement("div");
      top.className = "breakdown-top";

      const name = document.createElement("span");
      name.className = "breakdown-name";
      name.textContent = category;

      const share = grandTotal > 0 ? Math.round((amount / grandTotal) * 100) : 0;
      const val = document.createElement("span");
      val.className = "breakdown-amount";
      val.textContent = `${numberFormatter.format(amount)} (${share}\u00A0%)`;

      top.appendChild(name);
      top.appendChild(val);

      const track = document.createElement("div");
      track.className = "breakdown-track";
      const fill = document.createElement("div");
      fill.className = "breakdown-fill";
      fill.style.width = `${Math.max(4, Math.round((amount / maxVal) * 100))}%`;
      track.appendChild(fill);

      btn.appendChild(top);
      btn.appendChild(track);
      btn.addEventListener("click", () => {
        state.selectedCategory = state.selectedCategory === category ? "" : category;
        els.categoryFilter.value = state.selectedCategory;
        render();
      });

      els.breakdownList.appendChild(btn);
    });
  }

  function renderTable(rows) {
    els.sortButtons.forEach((btn) => {
      const th = btn.closest("th");
      if (!th) return;
      if (btn.dataset.sort === state.sortKey) {
        th.setAttribute("aria-sort", state.sortDir === "asc" ? "ascending" : "descending");
      } else {
        th.setAttribute("aria-sort", "none");
      }
    });

    els.tableBody.replaceChildren();

    if (rows.length === 0) {
      els.tableFoot.hidden = true;
      els.emptyState.hidden = false;
      return;
    }

    els.emptyState.hidden = true;
    els.tableFoot.hidden = false;

    const fragment = document.createDocumentFragment();
    let totalVolume = 0;

    rows.forEach((row) => {
      totalVolume += row.valeur;

      const tr = document.createElement("tr");

      const tdTitle = document.createElement("td");
      tdTitle.className = "cell-title";
      tdTitle.textContent = row.titre;

      const tdCategory = document.createElement("td");
      const catSpan = document.createElement("span");
      catSpan.className = "category-tag";
      catSpan.textContent = row.categorie;
      tdCategory.appendChild(catSpan);

      const tdValue = document.createElement("td");
      tdValue.className = "align-right tabular-nums";
      tdValue.textContent = numberFormatter.format(row.valeur);

      const tdStatus = document.createElement("td");
      const statusSpan = document.createElement("span");
      statusSpan.className = `status-badge ${statusClassName(row.statut)}`;
      statusSpan.textContent = row.statut;
      tdStatus.appendChild(statusSpan);

      const tdDate = document.createElement("td");
      tdDate.className = "align-right cell-date";
      tdDate.textContent = formatIsoDate(row.date);

      tr.appendChild(tdTitle);
      tr.appendChild(tdCategory);
      tr.appendChild(tdValue);
      tr.appendChild(tdStatus);
      tr.appendChild(tdDate);
      fragment.appendChild(tr);
    });

    els.tableBody.appendChild(fragment);
    els.footTotal.textContent = numberFormatter.format(totalVolume);
    els.footMeta.textContent = `${rows.length} ${pluralize(rows.length, "entrée affichée", "entrées affichées")}`;
  }

  function render() {
    renderCategoryFilter();

    const filteredRows = getFilteredAndSortedRecords();
    const hasFilters = Boolean(state.selectedCategory || state.searchQuery.trim());

    els.sourceBadge.textContent = state.source === "imported" ? "Données importées" : "Données d'exemple";
    els.sourceBadge.classList.toggle("is-imported", state.source === "imported");

    els.clearFiltersBtn.hidden = !hasFilters;
    els.searchClear.hidden = !state.searchQuery;
    els.exportBtn.disabled = filteredRows.length === 0;

    if (hasFilters) {
      els.rowCount.textContent = `${filteredRows.length} / ${state.records.length} ${pluralize(state.records.length, "ligne", "lignes")}`;
    } else {
      els.rowCount.textContent = `${state.records.length} ${pluralize(state.records.length, "ligne", "lignes")}`;
    }

    renderKpis(filteredRows);
    renderBreakdown();
    renderTable(filteredRows);
  }

  function clearFilters() {
    state.selectedCategory = "";
    state.searchQuery = "";
    els.categoryFilter.value = "";
    els.searchInput.value = "";
    els.searchClear.hidden = true;
    render();
  }

  function performReset() {
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      // Ignore storage access errors
    }
    state.records = cloneDefaults();
    state.source = "sample";
    state.savedAt = new Date().toISOString();
    state.selectedCategory = "";
    state.searchQuery = "";
    state.sortKey = "date";
    state.sortDir = "desc";
    els.searchInput.value = "";
    els.searchClear.hidden = true;

    persistState();
    render();
    showBanner(
      "success",
      "Données réinitialisées",
      "Le jeu de données d'exemple initial a été restauré."
    );
  }

  function bindEvents() {
    els.importBtn.addEventListener("click", () => {
      els.csvFileInput.value = "";
      els.csvFileInput.click();
    });

    els.csvFileInput.addEventListener("change", (event) => {
      const file = event.target.files && event.target.files[0];
      handleCsvFile(file);
    });

    els.exportBtn.addEventListener("click", exportFilteredCsv);

    els.resetBtn.addEventListener("click", () => {
      if (typeof els.resetDialog.showModal === "function") {
        els.resetDialog.returnValue = "";
        els.resetDialog.showModal();
      } else if (window.confirm("Réinitialiser les données et restaurer l'exemple initial ?")) {
        performReset();
      }
    });

    els.resetDialog.addEventListener("close", () => {
      if (els.resetDialog.returnValue === "confirm") {
        performReset();
      }
    });

    els.bannerClose.addEventListener("click", hideBanner);

    els.searchInput.addEventListener("input", () => {
      state.searchQuery = els.searchInput.value;
      render();
    });

    els.searchClear.addEventListener("click", () => {
      state.searchQuery = "";
      els.searchInput.value = "";
      els.searchInput.focus();
      render();
    });

    els.categoryFilter.addEventListener("change", () => {
      state.selectedCategory = els.categoryFilter.value;
      render();
    });

    els.clearFiltersBtn.addEventListener("click", clearFilters);
    els.emptyResetFilters.addEventListener("click", clearFilters);

    els.formatToggleBtn.addEventListener("click", () => {
      const isHidden = els.formatHelp.hidden;
      els.formatHelp.hidden = !isHidden;
      els.formatToggleBtn.setAttribute("aria-expanded", String(isHidden));
    });

    els.sortButtons.forEach((btn) => {
      btn.addEventListener("click", () => {
        const key = btn.dataset.sort;
        if (!key) return;
        if (state.sortKey === key) {
          state.sortDir = state.sortDir === "asc" ? "desc" : "asc";
        } else {
          state.sortKey = key;
          state.sortDir = key === "date" || key === "valeur" ? "desc" : "asc";
        }
        render();
      });
    });

    // Drag & drop CSV onto table area
    let dragCounter = 0;
    els.dropZone.addEventListener("dragenter", (event) => {
      event.preventDefault();
      dragCounter += 1;
      els.dropZone.classList.add("is-dragover");
    });

    els.dropZone.addEventListener("dragover", (event) => {
      event.preventDefault();
    });

    els.dropZone.addEventListener("dragleave", () => {
      dragCounter = Math.max(0, dragCounter - 1);
      if (dragCounter === 0) {
        els.dropZone.classList.remove("is-dragover");
      }
    });

    els.dropZone.addEventListener("drop", (event) => {
      event.preventDefault();
      dragCounter = 0;
      els.dropZone.classList.remove("is-dragover");
      const file = event.dataTransfer && event.dataTransfer.files && event.dataTransfer.files[0];
      if (!file) return;
      handleCsvFile(file);
    });
  }

  function init() {
    const loaded = loadStateFromStorage();
    state.records = loaded.records;
    state.source = loaded.source;
    state.savedAt = loaded.savedAt;
    // Save default sample dataset on first visit so localStorage reflects current state immediately
    persistState();
    bindEvents();
    render();
  }

  init();
})();
