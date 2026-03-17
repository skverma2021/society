"use client";

import { useState } from "react";
import { Document, Page, pdfjs } from "react-pdf";
import "react-pdf/dist/Page/AnnotationLayer.css";
import "react-pdf/dist/Page/TextLayer.css";

pdfjs.GlobalWorkerOptions.workerSrc = `//unpkg.com/pdfjs-dist@${pdfjs.version}/build/pdf.worker.min.mjs`;

export function PdfPreview({ fileUrl }: { fileUrl: string }) {
  const [numPages, setNumPages] = useState<number>(0);

  return (
    <section className="space-y-2 rounded-lg border p-4">
      <h2 className="text-sm font-semibold">Receipt Preview</h2>
      <Document file={fileUrl} onLoadSuccess={({ numPages: pages }) => setNumPages(pages)}>
        <Page pageNumber={1} width={520} />
      </Document>
      <p className="text-xs text-muted-foreground">Pages: {numPages}</p>
    </section>
  );
}
