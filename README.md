# Study Hub

A personal study dashboard: courses, focus timer, "Today" checklist and quick links.
Real winter photos fill the screen, and an iPad can control the hub on your PC.
It is plain HTML, CSS and JavaScript, so there is nothing to install or build.

## Edit your links and names

Everything you need is in **`config.js`**:

| Setting | What it is |
|---|---|
| `user` | The name and initials at the top right |
| `drive` | Links for "Open Google Drive" and the search box |
| `claudeCodeUrl` | Link for "Open Claude Code" |
| `courses` | One line per course: its name and its Drive folder link |
| `quickLinks` | The Quick links panel |
| `checklist` | The starting items in "Today" |
| `clearTicksDaily` | `true` clears the ticks each new day; `false` keeps them |
| `focusMinutes` | Length of the focus timer |
| `relayUrl` | Address of the relay that links your devices. Empty hides "Link devices" |

To get a folder link, open the folder in Google Drive and copy the address. Paste it between the quotes:

```js
{ name: "Hydraulics", folderUrl: "https://drive.google.com/drive/folders/XXXXXXXX" },
```

To choose a course's photo, add `photo: "lake"` to its line. The photos are `peaks`, `bridge`, `falls`,
`forest`, `lake` and `night`. Without it, each course gets the next one.

Keep the quotes and the comma at the end of each line. If the page says config.js could not be read,
one of them is probably missing.

### Changes made on the page

You can also add, edit and remove courses, and add and remove checklist items, on the page itself.
These changes:

- are saved only in that browser, unless you link your devices (below). On iPad, the Home Screen app
  and Safari are also separate;
- win over `config.js` for a course you edited on the page;
- are lost if you clear Safari's website data. Put anything important in `config.js`.

Renaming a course or item in `config.js` makes it count as a new one.

## Use the iPad as a controller for your PC

1. On the PC, open Study Hub, choose **Link devices**, then **This is my PC**. It shows a code.
2. On the iPad, open Study Hub, choose **Link devices** and type the code. You only do this once.

Links and Drive searches you tap on the iPad now open on the PC, as long as Study Hub is open there.
The photo, timer, courses and checklist stay the same on every linked device. The first time, the PC's
browser may block the new tab: allow pop-ups for the site. Keep the code private, because anyone who has
it can change your hub and open web pages on your PC.

This needs the small relay in `server/` running on a Cloudflare account (the free plan is enough), with
its address in `relayUrl`, for example `wss://study-hub-relay.YOUR-NAME.workers.dev`. To put it online,
run `npx wrangler deploy` in `server/`.

## Run it on your computer

Open `index.html` in a browser. To test it as a website, run this in this folder and go to
http://localhost:5180:

```
python -m http.server 5180
```

## Put it online free with GitHub Pages

This is already done: the site is at https://maljaffari04-dot.github.io/study-hub/ and its files are at
https://github.com/maljaffari04-dot/study-hub. To change your links for all your devices, open `config.js`
there, tap the pencil, edit and commit. The steps below are only for setting it up again somewhere else.

With a free GitHub account, Pages needs a **public** repository. Use a new one that holds only the
files in this folder. Don't make a repository that also holds other projects public.

1. On GitHub, create a new public repository, for example `study-hub`.
2. Choose **Add file > Upload files** and drag in everything **inside** this folder (`index.html` must
   be at the top level, not inside another folder). Commit.
3. Go to **Settings > Pages**. Under **Build and deployment**, choose **Deploy from a branch**, then
   `main` and `/ (root)`, and save.
4. After a minute or two the site is at `https://YOUR-USERNAME.github.io/study-hub/`.

To change something later, edit `config.js` on GitHub and commit. The site updates by itself.

Anyone can read `config.js` on a public site, including your name, course names and folder links.
A folder link does not give access to the folder unless you shared it with "Anyone with the link".

## Add it to the iPad Home Screen

Open the site in Safari, tap **Share**, then **Add to Home Screen**. It opens full screen like an app.
It needs an internet connection to open.

## How the code is organised

| File | Job |
|---|---|
| `config.js` | Your settings |
| `index.html`, `styles.css` | Page structure and look |
| `js/store.js` | Saves your changes in the browser |
| `js/drive.js` | Everything about Google Drive |
| `js/courses.js`, `js/checklist.js`, `js/timer.js` | One panel each |
| `js/scene.js`, `js/snow.js` | The photos and the falling snow |
| `js/remote.js`, `server/relay.js` | Linking devices, and the relay between them |
| `js/ui.js`, `js/app.js` | Shared helpers, and starting the page |

**Later: a real Drive file browser.** Add Google sign-in and the Drive API calls to `js/drive.js`, and
show the files from `js/courses.js`. `Hub.drive.folderId(url)` already turns a course's folder link
into the ID the API needs. Google sign-in only works from a web address (GitHub Pages or localhost),
not from a file opened directly.

## Photos

All six are free to use (CC0), originally from Unsplash and downloaded from Wikimedia Commons. They were
cropped and tinted darker and bluer.

| File | Photo | By |
|---|---|---|
| `peaks` | Snowy mountains in Ouray | Nathan Anderson |
| `bridge` | Snowy Brooklyn Bridge | Emanuel Hahn |
| `falls` | Waterfalls at snowy mountain | Jared Erondu |
| `forest` | Mist above forest | Ciprian Boiciuc |
| `lake` | The Frozen North | Priscilla Du Preez |
| `night` | Forest and snowy mountain | Bolun Yan |
