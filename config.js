/*
  STUDY HUB SETTINGS: this is the only file you need to edit.

  - Keep the quotes "..." around text and the comma , at the end of each line.
  - To get a course folder link: open the folder in Google Drive and copy the
    address. It looks like https://drive.google.com/drive/folders/XXXXXXXX
  - Leave folderUrl as "" if you don't have the link yet. The page then shows
    an "Add folder link" button instead.
  - This file is public once the site is online. Never put passwords in it.
*/
window.STUDY_HUB_CONFIG = {
  user: { name: "Marwan", initials: "MA" },

  drive: {
    homeUrl: "https://drive.google.com/drive/my-drive",
    searchUrl: "https://drive.google.com/drive/search", // the search box adds ?q=...
  },

  claudeCodeUrl: "https://claude.ai/code",

  courses: [
    { name: "Mechanics of Materials", folderUrl: "https://drive.google.com/drive/folders/1zjvGDhVpL1pVaQvtjPFG1_BoCHonPUTf" },
    { name: "Hydraulics", folderUrl: "https://drive.google.com/drive/folders/1UenpLbaO1Wf7-yAPr7UpViQbKxQeU5lN" },
    { name: "Environmental Engineering I", folderUrl: "https://drive.google.com/drive/folders/1saZREPyMbppMYiX0OUT_MlAJAbkhUl9-" },
  ],

  quickLinks: [
    { name: "Google Drive", url: "https://drive.google.com/drive/my-drive" },
    { name: "GitHub", url: "https://github.com" },
    { name: "Claude Code", url: "https://claude.ai/code" },
    { name: "Notion", url: "https://www.notion.so" },
    { name: "Trello", url: "https://trello.com" },
  ],

  // Starting items for the "Today" list. Replace them with your own.
  checklist: [
    "Example: review today's lecture notes",
    "Example: solve one practice problem",
    "Example: plan tomorrow",
  ],

  // true: ticks clear each new day (the items stay). false: ticks stay until you untick them.
  clearTicksDaily: true,

  focusMinutes: 25,

  // Address of the relay that links your iPad and PC. Leave it as "" to hide "Link devices".
  relayUrl: "",
};
