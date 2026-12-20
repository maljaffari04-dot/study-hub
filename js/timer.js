/* Focus timer. It saves the finishing time instead of counting down in memory, so it stays
   right when iPad Safari pauses the page in the background or the page is reloaded. */
Hub.timer = (() => {
  const { $, el } = Hub;
  let totalMs;
  let weekShown = "";
  let audio;

  const saved = () => Hub.store.data.timer;
  const running = () => saved().endAt !== null;
  const remaining = () => (running() ? Math.max(0, saved().endAt - Date.now()) : saved().remainingMs ?? totalMs);

  function set(endAt, remainingMs) {
    Hub.store.data.timer = { endAt, remainingMs };
    Hub.store.save();
    render();
  }

  function toggle() {
    if (running()) return set(null, remaining());
    prepareSound();
    set(Date.now() + remaining(), null);
  }

  function finish() {
    Hub.store.load(); // another tab may have counted this session already
    if (!running() || remaining() > 0) return render();
    const day = Hub.dayKey(saved().endAt);
    const { sessions } = Hub.store.data;
    sessions[day] = (sessions[day] || 0) + 1;
    set(null, null);
    chime();
    Hub.toast("Focus session finished. Take a break.");
  }

  function render() {
    const left = remaining();
    const seconds = Math.ceil(left / 1000);
    const time = `${String(Math.floor(seconds / 60)).padStart(2, "0")}:${String(seconds % 60).padStart(2, "0")}`;
    const paused = !running() && saved().remainingMs !== null;

    $("timer-time").textContent = time;
    $("timer-ring").style.strokeDashoffset = 100 * (1 - Math.min(1, left / totalMs));
    $("timer-state").textContent = running() ? "Focusing" : paused ? "Paused" : "Ready";
    $("timer-toggle").textContent = running() ? "Pause" : paused ? "Resume" : "Start";
    renderWeek();
    document.title = running() ? `${time} - ${Hub.config.title}` : Hub.config.title;
  }

  /** Finished sessions for the last seven days, from your own saved history. */
  function renderWeek() {
    const { sessions } = Hub.store.data;
    const days = Array.from({ length: 7 }, (_, i) => {
      const date = new Date();
      date.setDate(date.getDate() - 6 + i);
      return { name: date.toLocaleDateString("en", { weekday: "long" }), count: sessions[Hub.dayKey(date)] || 0 };
    });
    const key = days.map((d) => d.name + d.count).join();
    if (key === weekShown) return; // this runs four times a second
    weekShown = key;

    const most = Math.max(4, ...days.map((d) => d.count));
    $("timer-sessions").textContent = `${days[6].count} finished today`;
    $("timer-week").setAttribute("aria-label",
      `Finished sessions, last seven days: ${days.map((d) => `${d.name} ${d.count}`).join(", ")}`);
    $("timer-week").replaceChildren(...days.map(({ name, count }, i) => {
      const bar = el("span", { className: "week-bar" });
      bar.style.height = `${(100 * count) / most}%`;
      return el("span", { className: i === 6 ? "week-day is-today" : "week-day" },
        el("span", { className: "week-track" }, bar),
        el("span", { textContent: count || name.charAt(0) }));
    }));
  }

  function tick() {
    if (!running()) return;
    if (remaining() === 0) finish();
    else render();
  }

  // Safari only allows sound that was set up by a tap, so this runs on Start.
  function prepareSound() {
    const Audio = window.AudioContext || window.webkitAudioContext;
    if (!Audio) return;
    audio = audio || new Audio();
    audio.resume();
  }

  function chime() {
    if (!audio || audio.state !== "running") return;
    [660, 880].forEach((frequency, i) => {
      const start = audio.currentTime + i * 0.25;
      const tone = audio.createOscillator();
      const volume = audio.createGain();
      tone.frequency.value = frequency;
      volume.gain.setValueAtTime(0.2, start);
      volume.gain.exponentialRampToValueAtTime(0.001, start + 0.6);
      tone.connect(volume).connect(audio.destination);
      tone.start(start);
      tone.stop(start + 0.6);
    });
  }

  function init() {
    totalMs = Hub.config.focusMinutes * 60000;
    $("timer-toggle").onclick = toggle;
    $("timer-reset").onclick = () => set(null, null);
    render();
    tick();
    setInterval(tick, 250);
  }

  return { init, render, tick };
})();
