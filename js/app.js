/* Starts the page. */
(() => {
  const { $, el } = Hub;
  const show = () => document.documentElement.classList.remove("is-loading");
  Hub.config = window.STUDY_HUB_CONFIG;
  if (!Hub.config) {
    $("config-error").hidden = false;
    show();
    return;
  }

  document.title = Hub.config.title;
  $("hero-title").textContent = Hub.config.title;
  $("user-name").textContent = Hub.config.user.name;
  $("user-initials").textContent = Hub.config.user.initials;
  $("drive-search").action = Hub.drive.searchUrl();
  $("open-drive").href = Hub.drive.homeUrl();
  $("open-claude").href = Hub.config.claudeCodeUrl;

  $("quick-links").append(...Hub.config.quickLinks.map(({ name, url }) =>
    el("li", {}, Hub.externalLink(url, name, "",
      el("span", { className: "link-letter", textContent: name.charAt(0), "aria-hidden": "true" }),
      name))));

  Hub.folders.init();
  Hub.scene.init();
  Hub.snow.init();
  Hub.checklist.init();
  Hub.timer.init();

  /** Redraw everything from the saved data. */
  Hub.refresh = () => {
    Hub.store.load();
    Hub.folders.render();
    Hub.scene.render();
    Hub.checklist.render();
    Hub.timer.render();
    Hub.timer.tick();
  };
  show();
  Hub.remote.init();
  Hub.live.init();

  // Coming back to the app: it may be a new day, or the timer may have ended.
  document.addEventListener("visibilitychange", () => { if (!document.hidden) Hub.refresh(); });
  // Another tab changed something.
  window.addEventListener("storage", (event) => { if (event.key === Hub.store.KEY) Hub.refresh(); });
})();
