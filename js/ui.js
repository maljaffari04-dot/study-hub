/* Small shared helpers for building the page. */
Hub.$ = (id) => document.getElementById(id);

/** Make an element. Text is always set as plain text, never as HTML. */
Hub.el = (tag, props = {}, ...children) => {
  const node = document.createElement(tag);
  for (const [key, value] of Object.entries(props)) {
    if (key.startsWith("aria-")) node.setAttribute(key, value);
    else node[key] = value;
  }
  node.append(...children);
  return node;
};

/** A link to another site that opens in a new tab. */
Hub.externalLink = (url, label, className, ...children) =>
  Hub.el("a", {
    className, href: url, target: "_blank", rel: "noopener",
    "aria-label": `${label} (opens in a new tab)`,
  }, ...children);

/** Returns a safe web address, "" for an empty one, or null if it is not a web address. */
Hub.cleanUrl = (text) => {
  const value = (text || "").trim();
  if (!value) return "";
  try {
    const url = new URL(/^[a-z][a-z\d+.-]*:/i.test(value) ? value : `https://${value}`);
    return /^https?:$/.test(url.protocol) && url.hostname.includes(".") ? url.href : null;
  } catch {
    return null;
  }
};

/** Say something to screen readers. */
Hub.announce = (text) => { Hub.$("announcer").textContent = text; };

/** Show a short message, with an Undo button when `undo` is given. */
Hub.toast = (() => {
  let timeout;
  return (text, undo) => {
    const box = Hub.$("toast");
    const button = Hub.$("toast-undo");
    Hub.$("toast-text").textContent = text;
    Hub.announce(text);
    button.hidden = !undo;
    button.onclick = () => {
      box.hidden = true;
      undo();
    };
    box.hidden = false;
    clearTimeout(timeout);
    timeout = setTimeout(() => { box.hidden = true; }, 10000);
  };
})();
