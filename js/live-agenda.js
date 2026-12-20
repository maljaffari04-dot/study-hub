/* Google Calendar and Notion panels (live version only). Moodle deadlines show up here too, once
   Moodle's calendar link has been added to Google Calendar. */
Hub.liveAgenda = (() => {
  const { $, el } = Hub;
  const CALENDAR = "Google Calendar";
  const NOTION = "Notion";
  const DAYS = 14;
  const EXAM = /\b(quiz|exam|mid-?term|final|test|assignment|homework|due|deadline|submission|presentation)\b/i;

  let mcp;
  let day = ""; // the day the calendar was loaded for
  let watches = [];
  const byCalendar = new Map();

  const timeOf = (date) => date.toLocaleTimeString("en", { hour: "numeric", minute: "2-digit" });

  /** Local midnight, in the form the calendar expects: 2026-03-09T00:00:00 */
  function midnight(daysAhead) {
    const d = new Date();
    d.setDate(d.getDate() + daysAhead);
    const two = (n) => String(n).padStart(2, "0");
    return `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}T00:00:00`;
  }

  function dayName(date) {
    const key = Hub.dayKey(date);
    if (key === Hub.dayKey()) return "Today";
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    if (key === Hub.dayKey(tomorrow)) return "Tomorrow";
    return date.toLocaleDateString("en", { weekday: "long", day: "numeric", month: "short" });
  }

  function readEvent(event) {
    const allDay = Boolean(event.start?.date);
    // A date without a time means that day here, not in UTC.
    const read = (t) => new Date(allDay ? `${t?.date}T00:00:00` : t?.dateTime);
    const title = event.summary || "(No title)";
    return { title, allDay, start: read(event.start), end: read(event.end), url: Hub.cleanUrl(event.htmlLink), important: EXAM.test(title) };
  }

  /** Events that haven't finished, in order, without copies that sit in two calendars. */
  function upcoming() {
    const seen = new Set();
    return [...byCalendar.values()].flat()
      .filter((e) => e.end > Date.now() && !isNaN(e.start))
      .sort((a, b) => a.start - b.start || b.important - a.important)
      .filter((e) => {
        const key = `${e.title}|${+e.start}`;
        return !seen.has(key) && seen.add(key);
      });
  }

  /** One line for the top of the hub: the next quiz or deadline, or else the next event. */
  function headline() {
    const events = upcoming();
    const next = events.find((e) => e.important) || events[0];
    if (!next) return "";
    const when = next.start <= Date.now() && !next.allDay ? `now, until ${timeOf(next.end)}`
      : next.allDay ? dayName(next.start) : `${dayName(next.start)} ${timeOf(next.start)}`;
    return `Next: ${next.title} (${when})`;
  }

  function renderCalendar() {
    const events = upcoming();
    const rows = [];
    let heading = "";
    for (const event of events) {
      const name = dayName(event.start < Date.now() ? new Date() : event.start);
      if (name !== heading) {
        heading = name;
        rows.push(el("h3", { className: "agenda-day", textContent: name }));
      }
      const text = [
        el("span", { className: "agenda-time", textContent: event.allDay ? "All day" : timeOf(event.start) }),
        el("span", { className: "agenda-title", textContent: event.title }),
      ];
      const className = event.important ? "agenda-event is-important" : "agenda-event";
      rows.push(event.url ? Hub.externalLink(event.url, `${text[0].textContent} ${event.title}`, className, ...text) : el("div", { className }, ...text));
    }
    // Redraw only when something changed, so the list never jumps under a finger.
    const text = rows.map((r) => r.textContent).join("|");
    if (text !== $("calendar-list").dataset.shown) $("calendar-list").replaceChildren(...rows);
    $("calendar-list").dataset.shown = text;
    $("calendar-status").textContent = events.length ? "" : `Nothing in the next ${DAYS} days.`;
    Hub.scene.render();
  }

  function failed(part, name, error, again) {
    $(`${part}-status`).textContent = Hub.live.explain(error, name);
    $(`${part}-retry`).hidden = false;
    $(`${part}-retry`).onclick = () => {
      $(`${part}-retry`).hidden = true;
      $(`${part}-status`).textContent = "Loading...";
      again();
    };
  }

  async function loadCalendar() {
    day = Hub.dayKey();
    watches.forEach((stop) => stop());
    watches = [];
    byCalendar.clear();
    try {
      const { payload } = await mcp.callTool(CALENDAR, "list_calendars", {}, { cache: { staleTime: 600000 } });
      const range = { startTime: midnight(0), endTime: midnight(DAYS), orderBy: "startTime", pageSize: 100 };
      watches = (payload?.calendars || []).slice(0, 12).map(({ id }) =>
        mcp.watchTool(CALENDAR, "list_events", { calendarId: id, ...range }, (event) => {
          if (event.type === "data") {
            byCalendar.set(id, (event.result.payload?.events || []).filter((e) => e.status !== "cancelled").map(readEvent));
            renderCalendar();
          } else if (!byCalendar.size) {
            failed("calendar", CALENDAR, event.error, loadCalendar);
          }
        }, { refetchInterval: 300000 }));
    } catch (error) {
      failed("calendar", CALENDAR, error, loadCalendar);
    }
  }

  async function loadNotion(query) {
    $("notion-status").textContent = "Loading...";
    $("notion-retry").hidden = true;
    try {
      const { payload } = query
        ? await mcp.callTool(NOTION, "notion-search", { query, page_size: 20, max_highlight_length: 0 })
        : await mcp.callTool(NOTION, "notion-list-pages", { source: "recent", limit: 20 }, { cache: { staleTime: 60000 } });
      const pages = (payload?.results || []).filter((p) => Hub.cleanUrl(p.url));
      $("notion-list").replaceChildren(...pages.map((page) => {
        const title = page.title || "Untitled";
        const icon = page.icon && !/^(https?:|\/)/.test(page.icon) && page.icon.length < 9 ? page.icon : title.charAt(0);
        const link = Hub.externalLink(Hub.cleanUrl(page.url), title, "file",
          el("span", { className: "link-letter", textContent: icon, "aria-hidden": "true" }),
          el("span", { className: "file-name", textContent: title }));
        link.dataset.title = title;
        return el("li", {}, link);
      }));
      $("notion-status").textContent = pages.length ? "" : query ? "Nothing found." : "No recent pages.";
    } catch (error) {
      $("notion-list").replaceChildren();
      failed("notion", NOTION, error, () => loadNotion(query));
    }
  }

  function showTab(name) {
    for (const button of $("tabs").children) button.setAttribute("aria-pressed", String(button.dataset.tab === name));
    for (const part of ["today", "calendar", "notion"]) $(`tab-${part}`).hidden = part !== name;
    $("today-count").hidden = name !== "today";
  }

  function init(connection) {
    mcp = connection;
    $("tabs").hidden = false;
    $("today-title").classList.add("visually-hidden");
    for (const button of $("tabs").children) button.onclick = () => showTab(button.dataset.tab);
    showTab("calendar");

    $("notion-form").onsubmit = (event) => {
      event.preventDefault();
      loadNotion($("notion-query").value.trim());
    };
    loadCalendar().then(() => loadNotion("")); // one at a time, so permission questions don't overlap
    // Events end and days change while the hub stays open.
    setInterval(() => {
      if (document.hidden) return;
      if (Hub.dayKey() !== day) loadCalendar();
      else if (byCalendar.size) renderCalendar();
    }, 60000);
  }

  return { init, headline };
})();
