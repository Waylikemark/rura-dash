import { useEffect, useState } from "react";
import { X } from "@phosphor-icons/react";
import Glass from "../Glass/Glass.jsx";
import PdfPages from "../../pdf/PdfPages.jsx";
import { loadPdf } from "../../pdf/load.js";
import { useHass } from "../../hass/HassContext.jsx";
import GlassButton from "../GlassButton/GlassButton.jsx";
import { usePullDown } from "./usePullDown.js";

// A pdf in a sheet, always at full height. We draw the pages ourselves (pdf/), because an iPhone shows only the first page of an embedded pdf
// and does not let you zoom. If that does not work (Home Assistant cannot fetch it, see pdf.py of the integration), the browser shows the pdf in an iframe
// after all. Not in a sandbox: Chrome then refuses to show a pdf. That is why only links to the FIA get here (safeUrl in f1/documents.js).
// The sheet is pulled down by its title: in the pdf your finger scrolls and zooms.
export default function DocumentSheet({ doc, close }) {
  const { root, sheet, dismiss, handlers } = usePullDown(close);
  const { hass } = useHass();
  const [pdf, setPdf] = useState(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    let current = true, opened = null;
    loadPdf(hass, doc.url).then(
      (x) => {
        if (!current) return x.close();
        opened = x;
        setPdf(x.document);
      },
      (error) => {
        console.warn("pdf falls back to the browser:", error);
        if (current) setFailed(true);
      }
    );
    return () => {
      current = false;
      opened?.close();
    };
  }, [doc.url]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <div className="detail" ref={root}>
      <div className="detail-backdrop" onClick={() => dismiss()} />
      <Glass strong ref={sheet} className="detail-sheet document-sheet" style={{ "--sheet-t": 1 }} role="dialog" aria-modal="true" aria-label={doc.title}>
        <div className="detail-grab" {...handlers}>
          <span className="detail-grabber" aria-hidden />
          <header>
            <div>
              <h2 lang="en">{doc.title}</h2>
              <p>{[doc.number && `Doc ${doc.number}`, doc.kind].filter(Boolean).join(" · ")}</p>
            </div>
            <GlassButton icon={X} label="Sluiten" onClick={() => dismiss()} />
          </header>
        </div>
        <div className="document-page">
          {pdf ? <PdfPages document={pdf} title={doc.title} /> : <p>Laden…</p>}
          {failed && <iframe title={doc.title} src={doc.url} allow="fullscreen" />}
        </div>
        {failed && <p className="document-hint">Home Assistant kon dit document niet ophalen. Je ziet nu wat de browser zelf toont; op een iPhone is dat alleen de eerste pagina.</p>}
        <a className="detail-more document-away" href={doc.url} target="_blank" rel="noopener noreferrer">Open buiten het dashboard</a>
      </Glass>
    </div>
  );
}
