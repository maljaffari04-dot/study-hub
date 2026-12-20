/* Links this device to your others through a small relay (server/relay.js).
   - All linked devices share the same spaces, folders, checklist, timer and photo.
   - A controller (iPad or phone) can open links on the PC instead of on itself.
   The link code is the only key, so it is long and random. */
Hub.remote = (() => {
  const { $ } = Hub;
  const KEY = "study-hub:link"; // this device only: { code, role, openOnPc, dirty }
  const BACKUP = "study-hub:before-link"; // what a controller had before it joined
  const LETTERS = "ABCDEFGHJKMNPQRSTUVWXYZ23456789"; // no 0/O or 1/I/L
  const LENGTH = 12;

  let link = null;
  let socket = null;
  let joining = false; // a typed code that hasn't been confirmed yet
  let pcOnline = false;
  let retry = 0;
  let heard = 0; // when the relay last answered
  let nextId = 1;
  const waiting = new Map(); // links sent to the PC that it hasn't confirmed yet

  const connected = () => socket !== null && socket.readyState === WebSocket.OPEN;
  const controlling = () => link !== null && link.role === "controller" && link.openOnPc && connected() && pcOnline;
  const pretty = (code) => code.match(/.{1,4}/g).join("-");
  const send = (message) => { if (connected()) socket.send(JSON.stringify(message)); };

  function remember() {
    try {
      if (link && !joining) localStorage.setItem(KEY, JSON.stringify(link));
      else localStorage.removeItem(KEY);
    } catch { /* storage blocked: the link lasts until the page closes */ }
  }

  function newCode() {
    let code = "";
    while (code.length < LENGTH) {
      const [n] = crypto.getRandomValues(new Uint8Array(1));
      if (n < 248) code += LETTERS[n % LETTERS.length]; // 248 = 8 x 31, so every letter is equally likely
    }
    return code;
  }

  /* Connection */

  function connect() {
    clearTimeout(retry);
    if (!link) return;
    if (socket) {
      socket.onclose = null;
      socket.close();
    }
    const role = link.role === "pc" ? "pc" : "controller";
    const ws = new WebSocket(`${Hub.config.relayUrl}/room/${link.code}?role=${role}`);
    socket = ws;
    ws.onmessage = (event) => {
      heard = Date.now();
      if (event.data !== "pong") receive(JSON.parse(event.data));
    };
    ws.onclose = () => {
      if (socket !== ws) return;
      socket = null;
      pcOnline = false;
      if (joining) return joinFailed("Couldn't reach the relay. Check the internet connection and try again.");
      retry = setTimeout(connect, 4000);
      render();
    };
  }

  /** Ask the relay to answer; reconnect if it has gone quiet (iPads drop sockets in the background). */
  function checkAlive() {
    if (!link || document.hidden) return;
    if (!connected()) {
      if (!socket || socket.readyState !== WebSocket.CONNECTING) connect();
      return;
    }
    const asked = Date.now();
    socket.send("ping");
    setTimeout(() => { if (link && heard < asked) connect(); }, 5000);
  }

  function receive(message) {
    if (message.t === "hello") {
      pcOnline = message.pcs > 0;
      if (joining) {
        if (!message.data && !pcOnline) return joinFailed("No PC found with that code. Check it and try again.");
        joining = false;
        try { localStorage.setItem(BACKUP, JSON.stringify(Hub.store.data)); } catch { /* storage blocked */ }
        $("link-dialog").close();
        Hub.toast("Linked. This device now controls your PC.");
      }
      if (message.data && !link.dirty) adopt(message.data);
      else pushState();
      remember();
    } else if (message.t === "state") {
      if (!link.dirty) adopt(message.data);
    } else if (message.t === "peers") {
      pcOnline = message.pcs > 0;
    } else if (message.t === "open") {
      openHere(message);
    } else if (message.t === "ack" && waiting.has(message.id)) {
      clearTimeout(waiting.get(message.id));
      waiting.delete(message.id);
      Hub.toast(message.ok ? "Opened on your PC" : "Your PC blocked the new tab. Allow pop-ups for the hub there.");
    }
    render();
  }

  /* Shared data: the newest change wins */

  function adopt(data) {
    Hub.store.replace(data);
    Hub.refresh();
  }

  function pushState() {
    send({ t: "state", data: Hub.store.data });
    link.dirty = !connected(); // not sent: send it when the connection is back
    remember();
  }

  /* Opening links on the PC */

  function openOnPc(url) {
    const id = `${Date.now()}-${nextId++}`;
    send({ t: "open", id, url });
    Hub.toast("Sending to your PC...");
    waiting.set(id, setTimeout(() => {
      waiting.delete(id);
      Hub.toast("Your PC didn't answer. Is the hub open on it?");
    }, 6000));
  }

  function openHere({ id, url }) {
    const safe = Hub.cleanUrl(url);
    if (link.role !== "pc" || !safe) return;
    const tab = window.open("", "_blank");
    if (tab) {
      tab.opener = null;
      tab.location.href = safe;
    } else {
      $("blocked-link").href = safe;
      $("blocked-link").textContent = `Open ${new URL(safe).hostname}`;
      $("blocked").hidden = false;
    }
    send({ t: "ack", id, ok: Boolean(tab) });
  }

  /** On a controller, links and Drive searches go to the PC. */
  function redirect(event) {
    if (!controlling()) return;
    if (event.type === "submit") {
      if (event.target.id !== "drive-search") return;
      event.preventDefault();
      openOnPc(`${event.target.action}?${new URLSearchParams(new FormData(event.target))}`);
    } else {
      const anchor = event.target.closest('a[target="_blank"]');
      if (!anchor) return;
      event.preventDefault();
      openOnPc(anchor.href);
    }
  }

  /* Linking and unlinking */

  function becomePc() {
    link = { code: newCode(), role: "pc", openOnPc: false, dirty: true };
    remember();
    connect();
    render();
  }

  function join(event) {
    event.preventDefault();
    const code = $("link-code-input").value.toUpperCase().replace(/[^A-Z0-9]/g, "");
    if (code.length !== LENGTH) return joinFailed(`The code has ${LENGTH} letters and numbers.`);
    link = { code, role: "controller", openOnPc: true, dirty: false };
    joining = true;
    $("link-error").textContent = "Connecting...";
    connect();
  }

  function joinFailed(message) {
    joining = false;
    disconnect();
    render();
    $("link-error").textContent = message;
    $("link-code-input").focus();
  }

  function disconnect() {
    clearTimeout(retry);
    link = null;
    pcOnline = false;
    if (socket) {
      socket.onclose = null;
      socket.close();
    }
    socket = null;
  }

  function unlink() {
    const wasController = link.role === "controller";
    disconnect();
    remember();
    if (wasController) {
      try {
        const before = localStorage.getItem(BACKUP);
        if (before) adopt(JSON.parse(before));
        localStorage.removeItem(BACKUP);
      } catch { /* storage blocked: keep what is on the screen */ }
    }
    render();
  }

  /* Screen */

  function render() {
    const linked = link !== null && !joining;
    const isPc = linked && link.role === "pc";
    const status = !linked ? "Link devices"
      : !connected() ? "Reconnecting"
      : isPc ? "PC ready"
      : pcOnline ? "PC connected" : "PC offline";
    const good = linked && connected() && (isPc || pcOnline);

    $("link-status").textContent = status;
    $("link-btn").classList.toggle("is-good", good);
    $("link-new").hidden = linked;
    $("link-pc").hidden = !isPc;
    $("link-controller").hidden = !linked || isPc;
    $("link-remove").hidden = !linked;
    if (isPc) $("link-code").textContent = pretty(link.code);
    if (linked) {
      $("link-open-on-pc").checked = link.openOnPc;
      $("link-state").textContent = pcOnline ? "Your PC is connected." : "Your PC isn't connected. Open the hub on it.";
    }
  }

  function init() {
    if (!Hub.config.relayUrl) return; // linking isn't set up
    $("link-btn").hidden = false;
    $("link-btn").onclick = () => {
      $("link-error").textContent = "";
      $("link-code-input").value = "";
      render();
      $("link-dialog").showModal();
    };
    $("link-close").onclick = () => $("link-dialog").close();
    $("link-dialog").onclose = () => { if (joining) { joining = false; disconnect(); render(); } };
    $("link-make-pc").onclick = becomePc;
    $("link-form").onsubmit = join;
    $("link-remove").onclick = unlink;
    $("link-open-on-pc").onchange = (event) => { link.openOnPc = event.target.checked; remember(); };
    $("blocked-link").onclick = () => { $("blocked").hidden = true; };
    $("blocked-close").onclick = () => { $("blocked").hidden = true; };
    document.addEventListener("click", redirect);
    document.addEventListener("submit", redirect);

    Hub.store.onSave = () => { if (link && !joining) pushState(); };
    document.addEventListener("visibilitychange", checkAlive);
    window.addEventListener("online", checkAlive);
    setInterval(checkAlive, 25000);

    try { link = JSON.parse(localStorage.getItem(KEY)); } catch { /* storage blocked or damaged */ }
    render();
    connect();
  }

  return { init };
})();
