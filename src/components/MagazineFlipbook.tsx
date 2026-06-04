import React, { useState } from 'react';
import HTMLFlipBook from 'react-pageflip';
import { Document, Page, pdfjs } from 'react-pdf';
import { Loader2 } from 'lucide-react';
import 'react-pdf/dist/esm/Page/TextLayer.css';
import 'react-pdf/dist/esm/Page/AnnotationLayer.css';

// Ensure the worker is set for react-pdf
pdfjs.GlobalWorkerOptions.workerSrc = `https://cdnjs.cloudflare.com/ajax/libs/pdf.js/${pdfjs.version}/pdf.worker.min.mjs`;

// Create a custom Page component that forwards ref as HTMLFlipBook requires it
const FlipPage = React.forwardRef<HTMLDivElement, { pageNumber: number; width: number }>((props, ref) => {
  return (
    <div ref={ref} className="bg-white overflow-hidden shadow-sm" data-density="soft">
      <Page 
        pageNumber={props.pageNumber} 
        renderTextLayer={false} 
        renderAnnotationLayer={false} 
        width={props.width} 
      />
    </div>
  );
});

export default function MagazineFlipbook({ pdfUrl, onPageTurn }: { pdfUrl: string, onPageTurn?: (pageIndex: number) => void }) {
  const [numPages, setNumPages] = useState<number>(0);
  const [isLoading, setIsLoading] = useState(true);

  function onDocumentLoadSuccess({ numPages }: { numPages: number }) {
    setNumPages(numPages);
    setIsLoading(false);
  }

  return (
    <div className="w-full flex justify-center py-10 bg-slate-50 rounded-2xl border border-slate-200 shadow-inner">
      <Document
        file={pdfUrl}
        onLoadSuccess={onDocumentLoadSuccess}
        loading={
          <div className="w-full h-[600px] flex items-center justify-center">
            <Loader2 className="animate-spin text-indigo-500 mb-2" size={32} />
            <p className="text-slate-500 font-medium ml-3">Loading PDF Pages for 3D Blueprint...</p>
          </div>
        }
        className="w-full h-full flex justify-center"
      >
        {numPages > 0 && (
          // @ts-ignore
          <HTMLFlipBook 
            width={450} 
            height={630} 
            size="stretch"
            minWidth={315}
            maxWidth={1000}
            minHeight={400}
            maxHeight={1533}
            maxShadowOpacity={0.5}
            showCover={true}
            className="shadow-2xl shadow-indigo-900/20"
            onFlip={(e: any) => {
              if (onPageTurn) {
                onPageTurn(e.data);
              }
            }}
          >
            {Array.from(new Array(numPages), (el, index) => (
              <FlipPage key={`page_${index + 1}`} pageNumber={index + 1} width={450} />
            ))}
          </HTMLFlipBook>
        )}
      </Document>
    </div>
  );
}
