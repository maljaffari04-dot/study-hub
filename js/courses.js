/* Courses panel: cards, plus adding, editing and removing them. */
Hub.courses = (() => {
  const { $, el } = Hub;
  let list;
  let editing = false;
  let dialogCourse = null; // the course being edited, or null for a new one

  const smallButton = (text, label, onclick) =>
    el("button", { type: "button", className: "btn btn-small", textContent: text, "aria-label": label, onclick });

  /** "Open folder", or a button to add the link if there isn't one yet. */
  function folderButton(course, className) {
    const url = Hub.cleanUrl(course.folderUrl);
    if (url) return Hub.externalLink(url, `Open folder: ${course.name}`, className, "Open folder");
    return el("button", {
      type: "button", className, textContent: "Add folder link",
      "aria-label": `Add folder link: ${course.name}`, onclick: () => openDialog(course),
    });
  }

  function card(course, index) {
    const current = Hub.store.data.scene === course.id;
    const actions = el("div", { className: "course-actions" }, folderButton(course, "btn btn-small"));
    if (editing) {
      actions.append(
        smallButton("Edit", `Edit ${course.name}`, () => openDialog(course)),
        smallButton("Remove", `Remove ${course.name}`, () => remove(course)));
    }

    return el("li", { className: current ? "course is-on" : "course" },
      el("img", { className: "course-photo", alt: "", src: Hub.scene.thumb(Hub.scene.photoFor(course, index)) }),
      el("button", {
        type: "button", className: "course-pick", "aria-label": `Show ${course.name}`, "aria-pressed": String(current),
        onclick: () => {
          Hub.scene.select(current ? "home" : course.id);
          $("course-list").children[index].querySelector(".course-pick").focus({ preventScroll: true });
        },
      }),
      el("span", { className: "course-number", textContent: String(index + 1).padStart(2, "0") }),
      el("h3", { textContent: course.name }),
      actions);
  }

  function render() {
    const items = list.items();
    $("course-list").replaceChildren(...items.map(card));
    $("courses-empty").hidden = items.length > 0;
    $("courses-restore").hidden = !(editing && list.hasRemoved());
    $("courses-edit").setAttribute("aria-pressed", String(editing));
  }

  /** Redraw, then put focus on the panel title because the pressed button is gone. */
  function renderAndFocus() {
    render();
    Hub.scene.render();
    $("courses-title").focus();
  }

  function remove(course) {
    const undo = list.remove(course.id);
    renderAndFocus();
    Hub.toast(`Removed ${course.name}`, () => { undo(); renderAndFocus(); });
  }

  function openDialog(course) {
    dialogCourse = course;
    $("course-dialog-title").textContent = course ? "Edit course" : "Add course";
    $("course-name").value = course ? course.name : "";
    $("course-url").value = course ? course.folderUrl || "" : "";
    showError("");
    $("course-dialog").showModal();
    $(course ? "course-url" : "course-name").focus();
  }

  function showError(message, field) {
    $("course-error").textContent = message;
    for (const id of ["course-name", "course-url"]) $(id).setAttribute("aria-invalid", String(id === field));
    if (field) $(field).focus();
  }

  function submit(event) {
    event.preventDefault();
    const name = $("course-name").value.trim();
    const folderUrl = Hub.cleanUrl($("course-url").value);
    if (!name) return showError("Enter a course name.", "course-name");
    if (folderUrl === null) return showError("That doesn't look like a web link. Copy it from Google Drive.", "course-url");

    if (dialogCourse) list.edit(dialogCourse.id, { name, folderUrl });
    else list.add({ name, folderUrl });
    $("course-dialog").close();
    renderAndFocus();
    Hub.announce(`Saved ${name}`);
  }

  function init() {
    list = Hub.editableList("courses", Hub.config.courses, (c) => c.name);
    $("courses-add").onclick = () => openDialog(null);
    $("courses-edit").onclick = () => { editing = !editing; render(); };
    $("courses-restore").onclick = () => { list.restore(); renderAndFocus(); };
    $("course-cancel").onclick = () => $("course-dialog").close();
    $("course-form").onsubmit = submit;
    render();
  }

  return { init, render, folderButton, items: () => list.items() };
})();
