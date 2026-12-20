/* Everything the page knows about Google Drive. Today it only gives links.

   LATER: to add a real file browser, put Google sign-in and the Drive API calls here
   (for example signIn() and listFiles(folderId)), and have folders.js show the result
   inside a folder card. folderId() already gives the ID that the API needs. */
Hub.drive = {
  homeUrl: () => Hub.config.drive.homeUrl,
  searchUrl: () => Hub.config.drive.searchUrl,

  /** The folder's ID from its link, or "" if it is not a Drive folder link. */
  folderId: (url) => (/\/folders\/([\w-]+)/.exec(url || "") || [])[1] || "",
};
