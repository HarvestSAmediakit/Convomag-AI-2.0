import { Viewer, Worker } from '@react-pdf-viewer/core';
import '@react-pdf-viewer/core/lib/styles/index.css';

export default function Flipbook({ pdfUrl }: { pdfUrl: string }) {
  return (
    <div className="w-full flex justify-center py-10 bg-slate-50 rounded-2xl border border-slate-200 shadow-inner">
      <div style={{ width: '800px', height: '600px' }} className="shadow-2xl">
        <Worker workerUrl={`https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js`}>
          <Viewer fileUrl={pdfUrl} />
        </Worker>
      </div>
    </div>
  );
}
