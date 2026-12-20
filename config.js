/*
  STUDY HUB SETTINGS: this is the only file you need to edit.

  - Keep the quotes "..." around text and the comma , at the end of each line.
  - To get a folder link: open the folder in Google Drive and copy the
    address. It looks like https://drive.google.com/drive/folders/XXXXXXXX
  - Leave folderUrl as "" if you don't have the link yet. The page then shows
    an "Add folder link" button instead.
  - This file is public once the site is online. Never put passwords in it, and
    add folders with private names on the page instead: those stay on your devices.
*/
window.STUDY_HUB_CONFIG = {
  title: "My Hub",

  user: { name: "Marwan", initials: "MA" },

  drive: {
    homeUrl: "https://drive.google.com/drive/my-drive",
    searchUrl: "https://drive.google.com/drive/search", // the search box adds ?q=...
  },

  claudeCodeUrl: "https://claude.ai/code",

  // The switch above the folders. Each space has its own folders, label and photo.
  spaces: [
    {
      name: "Whole Drive",
      label: "GOOGLE DRIVE",
      photo: "peaks",
      folders: [
        { name: "My Drive", folderUrl: "https://drive.google.com/drive/my-drive" },
        { name: "Recent", folderUrl: "https://drive.google.com/drive/recent" },
        { name: "Starred", folderUrl: "https://drive.google.com/drive/starred" },
        { name: "Shared with me", folderUrl: "https://drive.google.com/drive/shared-with-me" },
      ],
    },
    {
      name: "University",
      label: "CIVIL ENGINEERING - SQU",
      photo: "lake",
      folders: [
        { name: "Mechanics of Materials", photo: "bridge", folderUrl: "https://drive.google.com/drive/folders/1zjvGDhVpL1pVaQvtjPFG1_BoCHonPUTf" },
        { name: "Hydraulics", photo: "falls", folderUrl: "https://drive.google.com/drive/folders/1UenpLbaO1Wf7-yAPr7UpViQbKxQeU5lN" },
        { name: "Environmental Engineering I", photo: "forest", folderUrl: "https://drive.google.com/drive/folders/1saZREPyMbppMYiX0OUT_MlAJAbkhUl9-" },
      ],
    },
    {
      name: "Personal",
      label: "PERSONAL PROJECTS",
      photo: "night",
      folders: [],
    },
  ],

  quickLinks: [
    { name: "Moodle", url: "https://elearn.squ.edu.om" },
    { name: "Calendar", url: "https://calendar.google.com" },
    { name: "Claude Code", url: "https://claude.ai/code" },
    { name: "Notion", url: "https://www.notion.so" },
    { name: "Trello", url: "https://trello.com" },
    { name: "GitHub", url: "https://github.com" },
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
