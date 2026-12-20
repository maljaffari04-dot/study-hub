/* Browse and search the whole Google Drive inside the hub (live version only). */
Hub.liveDrive = (() => {
  const { $, el } = Hub;
  const SERVER = "Google Drive";
  const FOLDER = "application/vnd.google-apps.folder";
  const ROOT = { title: "My Drive", url: "https://drive.google.com/drive/my-drive", query: "parentId = 'root'" };
  const VIEWS = {
    "my-drive": ROOT,
    recent: { title: "Recent", query: `mimeType != '${FOLDER}'`, orderBy: "viewedByMeTime desc" },
    starred: { title: "Starred", query: "starred = true" },
    "shared-with-me": { title: "Shared with me", query: "sharedWithMe = true" },
  };
  const KINDS = [
    [/folder$/, "Folder"], [/pdf$/, "PDF"], [/document|word/, "Doc"], [/spreadsheet|excel|csv/, "Sheet"],
    [/presentation|powerpoint/, "Slides"], [/^image/, "Image"], [/^video/, "Video"], [/^audio/, "Audio"],
  ];

  let mcp;
  let trail = []; // the open folder and the ones above it
  let request = 0;

  const kind = (type) => (KINDS.find(([pattern]) => pattern.test(type)) || [0, "File"])[1];

  /** What to list for a Drive link, or null if it isn't a folder or one of Drive's own views. */
  function placeFor(url, title) {
    const id = Hub.drive.folderId(url);
    if (id) return { title, url, query: `parentId = '${id}'` };
    const view = VIEWS[(/^https:\/\/drive\.google\.com\/drive\/(?:u\/\d+\/)?([\w-]+)/.exec(url) || [])[1]];
    return view ? { url, ...view } : null;
  }

  function row(file) {
    const isFolder = file.mimeType === FOLDER;
    const url = Hub.cleanUrl(file.viewUrl);
    const changed = new Date(file.modifiedTime);
    const text = [
      el("span", { className: "link-letter file-kind", textContent: kind(file.mimeType || "") }),
      el("span", { className: "file-text" },
        el("span", { className: "file-name", textContent: file.title }),
        el("span", { className: "muted", textContent: isNaN(changed) ? "" : `Changed ${changed.toLocaleDateString("en", { day: "numeric", month: "short", year: "numeric" })}` })),
    ];
    if (!isFolder) {
      const link = Hub.externalLink(url || ROOT.url, file.title, "file", ...text);
      link.dataset.title = file.title;
      return el("li", {}, link);
    }
    return el("li", {},
      el("button", { type: "button", className: "file", onclick: () => go([...trail, placeFor(url, file.title)]) }, ...text),
      el("button", {
        type: "button", className: "btn btn-small", textContent: "Add",
        "aria-label": `Add ${file.title} to ${Hub.folders.currentSpace().name}`,
        onclick: (event) => {
          Hub.folders.add(file.title, url);
          event.target.textContent = "Added";
          event.target.disabled = true;
        },
      }));
  }

  async function load(pageToken) {
    const place = trail.at(-1);
    const mine = ++request;
    const input = { query: place.query, pageSize: 100, excludeContentSnippets: true };
    if (place.orderBy) input.orderBy = place.orderBy;
    if (pageToken) input.pageToken = pageToken;
    $("files-status").textContent = "Loading...";
    $("files-retry").hidden = $("files-more").hidden = true;
    try {
      const { payload } = await mcp.callTool(SERVER, "search_files", input, { cache: { staleTime: 60000 } });
      if (mine !== request) return; // another folder was opened meanwhile
      const files = payload?.files || [];
      if (!place.orderBy && !place.search) {
        files.sort((a, b) => (b.mimeType === FOLDER) - (a.mimeType === FOLDER)
          || a.title.localeCompare(b.title, undefined, { numeric: true }));
      }
      $("files-list").append(...files.map(row));
      $("files-status").textContent = $("files-list").children.length ? "" : place.search ? "Nothing found." : "This folder is empty.";
      $("files-more").hidden = !payload?.nextPageToken;
      $("files-more").onclick = () => load(payload.nextPageToken);
    } catch (error) {
      if (mine !== request) return;
      $("files-status").textContent = Hub.live.explain(error, SERVER);
      $("files-retry").hidden = false;
      $("files-retry").onclick = () => load(pageToken);
    }
  }

  function go(places) {
    trail = places;
    const place = trail.at(-1);
    $("files-title").textContent = place.title;
    $("files-back").hidden = trail.length < 2;
    $("files-open").hidden = !place.url;
    if (place.url) {
      $("files-open").href = place.url;
      $("files-open").dataset.title = place.title;
    }
    $("files-list").replaceChildren();
    load();
    if (!$("files-dialog").open) $("files-dialog").showModal();
    $("files-title").focus();
  }

  function search(text) {
    const words = text.replace(/\\/g, "\\\\").replace(/'/g, "\\'");
    go([{ title: `Search: ${text}`, search: true, query: `title contains '${words}' or fullText contains '${words}'` }]);
  }

  function init(connection) {
    mcp = connection;
    $("open-drive").textContent = "Browse Drive";
    $("folders-empty").textContent = 'No folders here yet. Tap "Add folder", then "Add" next to a folder in your Drive.';
    $("folders-add").onclick = () => go([ROOT]);
    $("files-close").onclick = () => $("files-dialog").close();
    $("files-back").onclick = () => go(trail.slice(0, -1));
    $("drive-search").addEventListener("submit", (event) => {
      event.preventDefault();
      search(new FormData(event.target).get("q").trim());
    });
    // Folder links open here instead of leaving the hub.
    document.addEventListener("click", (event) => {
      const link = event.target.closest("#open-drive, .folder-actions a, #scene-action a");
      const name = link?.closest(".folder")?.querySelector("h3").textContent || $("scene-text").lastChild?.textContent;
      const place = link && placeFor(link.href, link.id === "open-drive" ? ROOT.title : name);
      if (!place) return;
      event.preventDefault();
      event.stopPropagation();
      go([place]);
    }, true);
  }

  return { init };
})();
