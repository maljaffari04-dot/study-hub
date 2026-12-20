/* Saved data. Only what you change on the page is stored; everything else comes from config.js,
   so later edits to config.js still show up. */
window.Hub = {};

Hub.store = (() => {
  const KEY = "study-hub:v1";
  const defaults = () => ({
    courses: { added: [], removed: [], edited: {} }, // the folders; named before there were spaces
    tasks: { added: [], removed: [], edited: {} },
    ticks: { date: "", ids: [] },
    timer: { endAt: null, remainingMs: null }, // both null: not started
    sessions: {}, // finished focus sessions per day, e.g. { "2026-3-9": 2 }
    space: "", // the open space; empty means the first one
    scene: "home", // the photo on screen: "home" or a folder ID
  });

  let data = defaults();
  let onSave = () => {};

  /** Fill in anything missing, and upgrade data saved by an older version. */
  function complete(saved) {
    const full = { ...defaults(), ...saved };
    const { date, count } = full.sessions;
    if (date !== undefined) full.sessions = date ? { [date]: count } : {};
    for (const folder of full.courses.added) folder.space ??= "University"; // from before there were spaces
    return full;
  }

  /** Read the latest saved data (another tab may have changed it). */
  function load() {
    try {
      const saved = localStorage.getItem(KEY);
      if (saved) data = complete(JSON.parse(saved));
    } catch {
      // Storage is blocked or damaged: keep working with what is in memory.
    }
  }

  function write() {
    try {
      localStorage.setItem(KEY, JSON.stringify(data));
    } catch {
      // Storage is blocked or full: the page still works until it is closed.
    }
  }

  function save() {
    write();
    onSave();
  }

  /** Take over data that came from a linked device. */
  function replace(other) {
    data = complete(other);
    write();
  }

  load();
  return { KEY, load, save, replace, get data() { return data; }, set onSave(callback) { onSave = callback; } };
})();

/** Local calendar day, e.g. "2026-3-9". */
Hub.dayKey = (time = Date.now()) => {
  const d = new Date(time);
  return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
};

/**
 * A list that starts from config.js and can be changed on the page.
 * @param section "courses" or "tasks" in the saved data
 * @param configItems objects from config.js
 * @param nameOf gives the text that identifies a config item
 */
Hub.editableList = (section, configItems, nameOf) => {
  const seen = {};
  const base = configItems.map((item) => {
    const name = nameOf(item).trim().toLowerCase();
    seen[name] = (seen[name] || 0) + 1;
    return { ...item, id: `config:${name}${seen[name] > 1 ? `#${seen[name]}` : ""}` };
  });
  const saved = () => Hub.store.data[section];

  return {
    items: () => [
      ...base.filter((i) => !saved().removed.includes(i.id)).map((i) => ({ ...i, ...saved().edited[i.id] })),
      ...saved().added,
    ],
    add(item) {
      const id = `added:${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`;
      saved().added.push({ ...item, id });
      Hub.store.save();
    },
    edit(id, changes) {
      const own = saved().added.find((i) => i.id === id);
      if (own) Object.assign(own, changes);
      else saved().edited[id] = changes;
      Hub.store.save();
    },
    /** Removes an item and returns a function that puts it back where it was. */
    remove(id) {
      const index = saved().added.findIndex((i) => i.id === id);
      const own = saved().added[index];
      if (own) saved().added.splice(index, 1);
      else saved().removed.push(id);
      Hub.store.save();
      return () => {
        if (own) saved().added.splice(index, 0, own);
        else saved().removed = saved().removed.filter((i) => i !== id);
        Hub.store.save();
      };
    },
    hasRemoved: () => base.some((i) => saved().removed.includes(i.id)),
    restore() {
      saved().removed = [];
      Hub.store.save();
    },
  };
};
