/* "Today" checklist. */
Hub.checklist = (() => {
  const { $, el } = Hub;
  let list;

  /** IDs of ticked items. Starts empty on a new day unless clearTicksDaily is false. */
  function ticks() {
    const saved = Hub.store.data.ticks;
    const today = Hub.dayKey();
    if (Hub.config.clearTicksDaily && saved.date !== today) saved.ids = [];
    saved.date = today;
    return saved;
  }

  function toggle(id, done) {
    const saved = ticks();
    saved.ids = saved.ids.filter((i) => i !== id);
    if (done) saved.ids.push(id);
    Hub.store.save();
    renderCount();
  }

  function removeButton(task) {
    const button = el("button", {
      type: "button", className: "icon-btn", "aria-label": `Remove: ${task.text}`, onclick: () => remove(task),
    });
    button.innerHTML = '<svg viewBox="0 0 18 18" aria-hidden="true"><path d="M4 4l10 10M14 4L4 14"/></svg>';
    return button;
  }

  function row(task) {
    return el("li", { className: "task" },
      el("label", {},
        el("input", {
          type: "checkbox", checked: ticks().ids.includes(task.id),
          onchange: (event) => toggle(task.id, event.target.checked),
        }),
        el("span", { textContent: task.text })),
      removeButton(task));
  }

  function renderCount() {
    const items = list.items();
    const done = items.filter((task) => ticks().ids.includes(task.id)).length;
    $("today-count").textContent = `${done} of ${items.length} done`;
    $("today-bar").style.width = `${items.length ? (100 * done) / items.length : 0}%`;
  }

  function render() {
    const items = list.items();
    $("task-list").replaceChildren(...items.map(row));
    $("tasks-empty").hidden = items.length > 0;
    $("tasks-restore").hidden = !list.hasRemoved();
    renderCount();
  }

  /** Redraw, then put focus on the panel title because the pressed button is gone. */
  function renderAndFocus() {
    render();
    $("today-title").focus();
  }

  function remove(task) {
    const undo = list.remove(task.id);
    renderAndFocus();
    Hub.toast(`Removed "${task.text}"`, () => { undo(); renderAndFocus(); });
  }

  function init() {
    list = Hub.editableList("tasks", Hub.config.checklist.map((text) => ({ text })), (task) => task.text);
    $("task-form").onsubmit = (event) => {
      event.preventDefault();
      const input = $("task-input");
      const text = input.value.trim();
      input.value = "";
      if (!text) return;
      list.add({ text });
      render();
    };
    $("tasks-restore").onclick = () => { list.restore(); renderAndFocus(); };
    render();
  }

  return { init, render };
})();
