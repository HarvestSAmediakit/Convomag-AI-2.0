import { fromBuffer } from "pdf2pic";
import fs from "fs";

const buf = Buffer.from("%PDF-1.4...", "utf8"); // invalid, just want to check if ghostscript is there

try {
  const options = {
    density: 100,
    saveFilename: "untitled",
    savePath: "./",
    format: "png",
    width: 600,
    height: 600
  };
  const storeAsImage = fromBuffer(buf, options);
  storeAsImage(1).then((resolve) => {
    console.log("Page 1 is now converted as image");
  }).catch(e => console.log("gs error:", e));
} catch(e) {
  console.log("Error:", e);
}
