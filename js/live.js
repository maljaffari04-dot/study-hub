/* Live features, used when the hub runs as a private page inside Claude (window.claude exists).
   There it can use the owner's own connections, so no keys are stored here:
   - live.js: shared data on every device, and sending links to another screen
   - live-drive.js: browse and search Google Drive
   - live-agenda.js: Google Calendar (Moodle deadlines arrive through it) and Notion
   On the public website none of this runs. */
Hub.live = (() => {
  const { $ } = Hub;
  const SEND_KEY = "study-hub:send"; // this device only

  /** What to show when a connection fails, depending on why. */
  function explain(error, name) {
    switch (error.code) {
      case "needs_reauth":
        return `${name} needs you to sign in again: claude.ai > Settings > Connectors.`;
      case "server_not_connected":
      case "selection_required":
        return `${name} isn't connected. Check claude.ai > Settings > Connectors.`;
      case "not_in_manifest":
      case "approval_required":
      case "consent_required":
        return `This page isn't allowed to use ${name} yet. Tap Try again and choose Allow.`;
      case "held_export":
        return error.message || `${name} isn't available in this view.`;
      default:
        return `${name} didn't answer.`;
    }
  }

  /* Shared data. One private document per person; the newest change wins. */

  async function startSync() {
    const [db, user] = await Promise.all([claude.use("db"), claude.use("user")]);
    const id = await user?.id();
    if (!db || !id) return;
    const doc = db.doc(`data/users/${id}/hub`);
    let ready = false; // don't write before the saved data has been read
    let saving = false;
    let stored = ""; // the last version known to be saved

    async function push() {
      if (!ready || saving) return;
      saving = true;
      try {
        while (JSON.stringify(Hub.store.data) !== stored) {
          const next = JSON.stringify(Hub.store.data);
          await doc.set({ json: next });
          stored = next;
        }
      } catch {
        Hub.toast("Couldn't sync. Your changes are kept on this device.");
      }
      saving = false;
    }

    doc.onSnapshot((snap) => {
      if (snap.metadata.fromCache || snap.metadata.hasPendingWrites) return;
      const json = snap.data()?.json;
      const changedHere = ready && JSON.stringify(Hub.store.data) !== stored;
      ready = true;
      if (json && json !== stored && !saving && !changedHere) {
        Hub.store.replace(JSON.parse(json));
        stored = JSON.stringify(Hub.store.data);
        Hub.refresh();
      } else if (!json || changedHere) {
        push();
      }
    }, () => { ready = false; });
    Hub.store.onSave = push;
  }

  /* Send links to another screen: tap on the iPad, open on the PC */

  async function startSending() {
    const room = await claude.use("room");
    if (!room) return;
    const button = $("link-btn");
    let sending = false;
    let others = false;
    try { sending = localStorage.getItem(SEND_KEY) === "on"; } catch { /* storage blocked */ }

    const render = () => {
      button.hidden = !others && !sending;
      button.classList.toggle("is-good", sending && others);
      button.setAttribute("aria-pressed", String(sending));
      $("link-status").textContent = !sending ? "Send to PC" : others ? "Sending to PC" : "PC not open";
    };
    button.onclick = () => {
      sending = !sending;
      try { localStorage.setItem(SEND_KEY, sending ? "on" : "off"); } catch { /* storage blocked */ }
      render();
      Hub.toast(sending ? "Links you tap here now show up on your other screen." : "Links open on this device again.");
    };
    room.onPeers(({ peers }) => {
      others = peers.some((p) => p.isMe && !p.sameTab);
      render();
    });
    room.on("open", ({ isMe, sameTab, data }) => {
      const url = Hub.cleanUrl(data?.url);
      if (!isMe || sameTab || sending || !url) return;
      $("blocked-text").textContent = "From your other device:";
      $("blocked-link").href = url;
      $("blocked-link").textContent = `Open ${String(data.title || new URL(url).hostname).slice(0, 80)}`;
      $("blocked").hidden = false;
    });
    document.addEventListener("click", (event) => {
      const anchor = event.target.closest('a[target="_blank"]');
      if (!anchor || event.defaultPrevented || !sending || !others) return;
      event.preventDefault();
      const title = anchor.dataset.title || (anchor.getAttribute("aria-label") || anchor.textContent)
        .replace(/^Open (folder: )?/, "").replace(/ \(opens in a new tab\)$/, "").trim();
      room.emit("open", { url: anchor.href, title }).then(
        () => Hub.toast(`Sent to your PC: ${title}`),
        () => Hub.toast("Couldn't reach your PC."),
      );
    });
    $("blocked-link").onclick = $("blocked-close").onclick = () => { $("blocked").hidden = true; };
    render();
  }

  async function init() {
    if (!window.claude?.use) return;
    startSync();
    startSending();
    const mcp = await claude.use("mcp");
    if (!mcp) return;
    document.body.classList.add("is-live");
    Hub.liveDrive.init(mcp);
    Hub.liveAgenda.init(mcp);
  }

  return { init, explain };
})();
