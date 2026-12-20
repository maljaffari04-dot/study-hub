/* Folders panel: the spaces (such as University and Personal) and the folders in each. */
Hub.folders = (() => {
  const { $, el } = Hub;
  let list;
  let editing = false;
  let dialogFolder = null; // the folder being edited, or null for a new one

  const spaces = () => Hub.config.spaces;
  const currentSpace = () => spaces().find((s) => s.name === Hub.store.data.space) || spaces()[0];

  /** The folders in the open space. One whose space was renamed in config.js shows in the first space. */
  function items() {
    const open = currentSpace();
    const known = (name) => spaces().some((s) => s.name === name);
    return list.items().filter((f) => (known(f.space) ? f.space : spaces()[0].name) === open.name);
  }

  function openSpace(name) {
    Hub.store.data.space = name;
    Hub.store.data.scene = "home";
    Hub.store.save();
    render();
    Hub.scene.render();
    if (!matchMedia("(prefers-reduced-motion: reduce)").matches) {
      for (const id of ["folder-list", "space-stats"]) {
        $(id).animate([{ opacity: 0, transform: "translateY(8px)" }, { opacity: 1, transform: "none" }], { duration: 260, easing: "ease-out" });
      }
    }
  }

  const smallButton = (text, label, onclick) =>
    el("button", { type: "button", className: "btn btn-small", textContent: text, "aria-label": label, onclick });

  /** "Open folder", or a button to add the link if there isn't one yet. */
  function folderButton(folder, className) {
    const url = Hub.cleanUrl(folder.folderUrl);
    if (url) return Hub.externalLink(url, `Open folder: ${folder.name}`, className, Hub.drive.folderId(url) ? "Open folder" : "Open");
    return el("button", {
      type: "button", className, textContent: "Add folder link",
      "aria-label": `Add folder link: ${folder.name}`, onclick: () => openDialog(folder),
    });
  }

  function card(folder, index) {
    const actions = el("div", { className: "folder-actions" }, folderButton(folder, "btn btn-small"));
    if (editing) {
      actions.append(
        smallButton("Edit", `Edit ${folder.name}`, () => openDialog(folder)),
        smallButton("Remove", `Remove ${folder.name}`, () => remove(folder)));
    }

    return el("li", { className: "folder" },
      el("img", { className: "folder-photo", alt: "", decoding: "async", src: folder.picture || Hub.scene.thumb(Hub.scene.photoFor(folder, index)) }),
      el("button", {
        type: "button", className: "folder-pick", "aria-label": `Show ${folder.name}`,
        onclick: () => Hub.scene.select(Hub.store.data.scene === folder.id ? "home" : folder.id),
      }),
      el("span", { className: "folder-number", textContent: String(index + 1).padStart(2, "0") }),
      el("h3", { textContent: folder.name }),
      actions);
  }

  /** Outline the card whose photo is open, without rebuilding the cards. */
  function mark() {
    items().forEach(({ id }, i) => {
      const card = $("folder-list").children[i];
      const current = Hub.store.data.scene === id;
      card.classList.toggle("is-on", current);
      card.querySelector(".folder-pick").setAttribute("aria-pressed", String(current));
    });
  }

  function stat({ label, value, done, of }) {
    const bar = el("span", { className: "stat-bar", "aria-hidden": "true" }, el("span", {}));
    if (of) bar.firstChild.style.width = `${Math.min(100, (done / of) * 100)}%`;
    return el("div", { className: of ? "stat has-bar" : "stat" },
      el("dt", { textContent: label }), el("dd", {}, value, ...(of ? [bar] : [])));
  }

  function render() {
    const shown = items();
    const { stats = [] } = currentSpace();
    $("space-stats").hidden = !stats.length;
    $("space-stats").replaceChildren(...stats.map(stat));
    $("space-list").replaceChildren(...spaces().map(({ name }) => el("button", {
      type: "button", className: "space", textContent: name, "aria-pressed": String(name === currentSpace().name),
      onclick: () => {
        openSpace(name);
        $("space-list").querySelector('[aria-pressed="true"]').focus({ preventScroll: true });
      },
    })));
    $("folder-list").replaceChildren(...shown.map(card));
    mark();
    $("folders-empty").hidden = shown.length > 0;
    $("folders-restore").hidden = !(editing && list.hasRemoved());
    $("folders-edit").setAttribute("aria-pressed", String(editing));
  }

  /** Redraw, then put focus on the panel title because the pressed button is gone. */
  function renderAndFocus() {
    render();
    Hub.scene.render();
    $("folders-title").focus();
  }

  function remove(folder) {
    const undo = list.remove(folder.id);
    renderAndFocus();
    Hub.toast(`Removed ${folder.name}`, () => { undo(); renderAndFocus(); });
  }

  /** Add a folder to the open space. */
  function add(name, folderUrl) {
    list.add({ name, folderUrl, space: currentSpace().name });
    render();
    Hub.scene.render();
  }

  function openDialog(folder) {
    dialogFolder = folder;
    $("folder-dialog-title").textContent = folder ? "Edit folder" : "Add folder";
    $("folder-name").value = folder ? folder.name : "";
    $("folder-url").value = folder ? folder.folderUrl || "" : "";
    showError("");
    $("folder-dialog").showModal();
    $(folder ? "folder-url" : "folder-name").focus();
  }

  function showError(message, field) {
    $("folder-error").textContent = message;
    for (const id of ["folder-name", "folder-url"]) $(id).setAttribute("aria-invalid", String(id === field));
    if (field) $(field).focus();
  }

  function submit(event) {
    event.preventDefault();
    const name = $("folder-name").value.trim();
    const folderUrl = Hub.cleanUrl($("folder-url").value);
    if (!name) return showError("Enter a name for the folder.", "folder-name");
    if (folderUrl === null) return showError("That doesn't look like a web link. Copy it from Google Drive.", "folder-url");

    if (dialogFolder) list.edit(dialogFolder.id, { name, folderUrl });
    else add(name, folderUrl);
    $("folder-dialog").close();
    renderAndFocus();
    Hub.announce(`Saved ${name}`);
  }

  function init() {
    const configured = spaces().flatMap((s) => s.folders.map((f) => ({ ...f, space: s.name })));
    list = Hub.editableList("courses", configured, (f) => f.name);
    $("folders-add").onclick = () => openDialog(null);
    $("folders-edit").onclick = () => { editing = !editing; render(); };
    $("folders-restore").onclick = () => { list.restore(); renderAndFocus(); };
    $("folder-cancel").onclick = () => $("folder-dialog").close();
    $("folder-form").onsubmit = submit;
    render();
  }

  return { init, render, mark, add, folderButton, items, currentSpace };
})();
