import * as pdfjsLib from 'pdfjs-dist/legacy/build/pdf.mjs';
import { createCanvas } from 'canvas';
import fs from 'fs';

async function testCanvas() {
   try {
      const canvas = createCanvas(100, 100);
      const ctx = canvas.getContext('2d');
      ctx.fillStyle = 'red';
      ctx.fillRect(0,0,100,100);
      console.log('Canvas fine');
   } catch (e) {
      console.log(e);
   }
}
testCanvas();
