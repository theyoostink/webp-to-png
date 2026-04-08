chrome.runtime.onInstalled.addListener(() => {
  chrome.contextMenus.create({
    id: "download-as-png",
    title: "Download as PNG",
    contexts: ["image"]
  });
});

chrome.contextMenus.onClicked.addListener(async (info, tab) => {
  if (info.menuItemId === "download-as-png" && info.srcUrl) {
    const imageUrl = info.srcUrl;

    try {
      const results = await chrome.scripting.executeScript({
        target: { tabId: tab.id },
        func: convertImageToPng,
        args: [imageUrl]
      });

      if (results && results[0] && results[0].result) {
        const { dataUrl, filename } = results[0].result;

        await chrome.downloads.download({
          url: dataUrl,
          filename: filename,
          saveAs: false
        });
      }
    }
    catch (error) {
      console.error("WebP to PNG conversion failed:", error);
    }
  }
});

function convertImageToPng(imageUrl) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = "anonymous";

    img.onload = () => {
      const canvas = document.createElement("canvas");
      canvas.width = img.naturalWidth;
      canvas.height = img.naturalHeight;

      const ctx = canvas.getContext("2d");
      ctx.drawImage(img, 0, 0);

      try {
        const dataUrl = canvas.toDataURL("image/png");

        let urlParts = imageUrl.split("/");

        // Take the last part of the URL for the filename
        let filename = urlParts.pop().split("?")[0];

        // But if the URL has .webp in the path and is not the last part of the path, then use that instead
        for (let i = 0; i < urlParts.length; i += 1) {
          if (urlParts[i].endsWith(".webp")) {
            filename = urlParts[i];
            break;
          }
        }

        filename = filename.replace(/\.webp$/i, "").replace(/\.[^.]+$/, "") || "image";
        filename = filename + ".png";

        resolve({ dataUrl, filename });
      }
      catch (e) {
        reject(new Error("Canvas conversion failed: " + e.message));
      }
    };
    img.src = imageUrl;
  });
}
