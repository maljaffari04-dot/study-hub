/* The full-screen photos: one for each space and one for each folder in it. Swipe the top area,
   use the arrows, or tap a folder card to change it. */
Hub.scene = (() => {
  const { $, el } = Hub;
  const PHOTOS = ["peaks", "bridge", "falls", "forest", "lake", "night"]; // files in photos/
  const HOME = "home";
  let shown = ""; // the photo on screen now
  let front = 0; // which of the two stacked images is on top

  const file = (photo, width) => `photos/${photo}-${width}.webp`;
  const fill = (img, photo) => {
    // How wide the photo has to be to cover the screen: most are 3:2, these two are wider.
    img.sizes = ["lake", "night"].includes(photo) ? "max(100vw, 230vh)" : "max(100vw, 150vh)";
    img.srcset = [1280, 2560, 3840].map((w) => `${file(photo, w)} ${w}w`).join(", ");
  };

  const homePhoto = () => {
    const { photo } = Hub.folders.currentSpace();
    return PHOTOS.includes(photo) ? photo : PHOTOS[0];
  };

  /** The photo for a folder: its own from config.js, or the next one its space isn't using. */
  function photoFor(folder, index) {
    if (PHOTOS.includes(folder.photo)) return folder.photo;
    const others = PHOTOS.filter((p) => p !== homePhoto());
    return others[index % others.length];
  }

  const scenes = () => [
    { id: HOME, photo: homePhoto() },
    ...Hub.folders.items().map((c, i) => ({ id: c.id, photo: photoFor(c, i), folder: c, number: i + 1 })),
  ];

  function currentIndex(list) {
    return Math.max(0, list.findIndex((s) => s.id === Hub.store.data.scene));
  }

  async function showPhoto(photo, next) {
    if (photo === shown) return;
    shown = photo;
    const layers = document.querySelectorAll(".photo");
    const back = layers[1 - front];
    fill(back, photo);
    try {
      await back.decode();
    } catch {
      // Replaced by a quicker swipe, or offline: the dark background still looks right.
    }
    if (photo !== shown) return;
    layers[front].classList.remove("is-on");
    back.classList.add("is-on");
    front = 1 - front;
    fill(new Image(), next); // have the next one ready
  }

  function render() {
    const list = scenes();
    const index = currentIndex(list);
    const { folder, photo, number } = list[index];

    showPhoto(photo, list[(index + 1) % list.length].photo);
    $("space-label").textContent = Hub.folders.currentSpace().label;
    $("scene-text").replaceChildren(...(folder
      ? [el("span", { className: "scene-number", textContent: String(number).padStart(2, "0") }), folder.name]
      : [Hub.liveAgenda.headline() || "Your whole Drive, uni and personal projects in one place."]));
    $("scene-action").replaceChildren(...(folder ? [Hub.folders.folderButton(folder, "btn btn-primary")] : []));
    $("open-drive").classList.toggle("btn-primary", !folder);
    $("scene-dots").replaceChildren(...list.map((s, i) => el("span", { className: i === index ? "dot is-on" : "dot" })));
  }

  function select(id) {
    Hub.store.data.scene = id;
    Hub.store.save();
    Hub.folders.mark();
    render();
  }

  function step(by) {
    const list = scenes();
    const next = list[(currentIndex(list) + by + list.length) % list.length];
    select(next.id);
    Hub.announce(next.folder ? next.folder.name : Hub.folders.currentSpace().name);
  }

  function initSwipe() {
    const stage = $("stage");
    const layer = $("scene");
    let startX = null;
    const end = (event) => {
      if (startX === null) return;
      const moved = event.clientX - startX;
      startX = null;
      layer.style.transform = "";
      layer.classList.remove("is-dragging");
      if (event.type === "pointerup" && Math.abs(moved) > 60) step(moved < 0 ? 1 : -1);
    };
    stage.addEventListener("pointerdown", (event) => {
      if (event.isPrimary && !event.target.closest("a, button")) startX = event.clientX;
    });
    window.addEventListener("pointermove", (event) => {
      if (startX === null || !event.isPrimary) return;
      layer.classList.add("is-dragging");
      const pull = Math.max(-40, Math.min(40, (event.clientX - startX) * 0.15));
      layer.style.transform = `translateX(${pull}px)`;
    });
    window.addEventListener("pointerup", end);
    window.addEventListener("pointercancel", end);
  }

  function init() {
    $("scene-prev").onclick = () => step(-1);
    $("scene-next").onclick = () => step(1);
    initSwipe();
    render();
  }

  return { init, render, select, photoFor, thumb: (photo) => file(photo, 640) };
})();
