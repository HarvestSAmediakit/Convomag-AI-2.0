import * as pdfjsLib from 'pdfjs-dist/legacy/build/pdf.mjs';
import { createCanvas } from 'canvas';
import fs from 'fs';

async function test() {
   try {
      const data = new Uint8Array(fs.readFileSync('package.json')); // not a pdf, but let's test import
      console.log('Imports fine');
   } catch (e) {
      console.log(e);
   }
}
test();
