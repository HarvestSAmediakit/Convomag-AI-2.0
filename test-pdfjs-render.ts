import * as pdfjsLib from 'pdfjs-dist/legacy/build/pdf.mjs';
import { createCanvas } from 'canvas';

const NodeCanvasFactory = {
  create: function NodeCanvasFactory_create(width: number, height: number) {
    const canvas = createCanvas(width, height);
    const context = canvas.getContext("2d");
    return { canvas, context };
  },
  reset: function NodeCanvasFactory_reset(canvasAndContext: any, width: number, height: number) {
    canvasAndContext.canvas.width = width;
    canvasAndContext.canvas.height = height;
  },
  destroy: function NodeCanvasFactory_destroy(canvasAndContext: any) {
    canvasAndContext.canvas.width = 0;
    canvasAndContext.canvas.height = 0;
    canvasAndContext.canvas = null;
    canvasAndContext.context = null;
  },
};

async function testPdfRender() {
  try {
    const doc = await pdfjsLib.getDocument({
        data: new Uint8Array(Buffer.from("%PDF-1.4\n1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n3 0 obj\n<< /Type /Page /Parent 2 0 R /Resources <<>> /MediaBox [0 0 100 100] >>\nendobj\nxref\n0 4\n0000000000 65535 f \n0000000009 00000 n \n0000000058 00000 n \n0000000115 00000 n \ntrailer\n<< /Size 4 /Root 1 0 R >>\nstartxref\n200\n%%EOF\n")),
        verbosity: 0
    }).promise;
    console.log("Pages:", doc.numPages);
    const page = await doc.getPage(1);
    const viewport = page.getViewport({ scale: 1.0 });
    const canvasFactory = NodeCanvasFactory;
    const canvasAndContext = canvasFactory.create(viewport.width, viewport.height);
    const renderContext = {
      canvasContext: canvasAndContext.context as any,
      viewport: viewport,
      canvasFactory: canvasFactory as any,
    };
    await page.render(renderContext).promise;
    const imgBuf = canvasAndContext.canvas.toBuffer('image/png');
    console.log("Success! PNG buffer length:", imgBuf.length);
  } catch(e) {
    console.error("PDF Render Error:", e);
  }
}
testPdfRender();
