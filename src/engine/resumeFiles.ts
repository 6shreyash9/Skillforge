import type { SourceDetails } from "./resumeParser";

export async function readResumeFile(
  file: File,
): Promise<{ text: string; source: SourceDetails }> {
  if (file.size > 15 * 1024 * 1024)
    throw new Error("Choose a file smaller than 15 MB, or paste its text.");
  const ext = file.name.split(".").pop()?.toLowerCase();
  if (ext === "txt")
    return { text: await file.text(), source: { type: "TXT" } };
  if (ext === "docx") {
    const mammoth = await import("mammoth");
    const converted = await mammoth.convertToHtml({
      arrayBuffer: await file.arrayBuffer(),
    });
    const doc = new DOMParser().parseFromString(converted.value, "text/html");
    for (const item of doc.querySelectorAll("li")) item.prepend("- ");
    for (const element of doc.querySelectorAll(
      "p,h1,h2,h3,h4,h5,h6,br,li,tr,td",
    ))
      element.append("\n");
    return {
      text: (doc.body.textContent || "").replace(/\n{3,}/g, "\n\n").trim(),
      source: {
        type: "DOCX",
        hasTables: !!doc.querySelector("table"),
        hasImages: !!doc.querySelector("img"),
      },
    };
  }
  if (ext === "pdf") {
    const [pdf, worker] = await Promise.all([
      import("pdfjs-dist"),
      import("pdfjs-dist/build/pdf.worker.min.mjs?url"),
    ]);
    pdf.GlobalWorkerOptions.workerSrc = worker.default;
    const document = await pdf.getDocument({
      data: new Uint8Array(await file.arrayBuffer()),
    }).promise;
    try {
      const pages: string[] = [];
      let hasImages = false,
        possibleColumns = false;
      for (let n = 1; n <= document.numPages; n++) {
        const page = await document.getPage(n);
        const text = await page.getTextContent();
        const operators = await page.getOperatorList();
        if (
          operators.fnArray.includes(pdf.OPS.paintImageXObject) ||
          operators.fnArray.includes(pdf.OPS.paintInlineImageXObject)
        )
          hasImages = true;
        let prior: { y: number; x: number; right: number } | undefined;
        let result = "",
          wideGaps = 0;
        for (const item of text.items) {
          if (!("str" in item)) continue;
          const x = item.transform[4],
            y = item.transform[5];
          if (
            prior &&
            Math.abs(y - prior.y) > Math.max(2, Math.abs(item.height) * 0.55) &&
            !result.endsWith("\n")
          )
            result += "\n";
          if (prior && Math.abs(y - prior.y) < 2 && x - prior.right > 60)
            wideGaps++;
          result += item.str + (item.hasEOL ? "\n" : " ");
          prior = { x, y, right: x + item.width };
        }
        if (wideGaps >= 3) possibleColumns = true;
        pages.push(result.replace(/ +\n/g, "\n").trim());
        page.cleanup();
      }
      return {
        text: pages.join("\n\n").trim(),
        source: {
          type: "PDF",
          pages: document.numPages,
          hasImages,
          possibleColumns,
        },
      };
    } finally {
      await document.destroy();
    }
  }
  throw new Error("Choose a PDF, DOCX, or TXT file.");
}

export function downloadText(
  filename: string,
  data: string,
  type = "text/plain;charset=utf-8",
) {
  const href = URL.createObjectURL(new Blob([data], { type }));
  const a = document.createElement("a");
  a.href = href;
  a.download = filename;
  a.click();
  window.setTimeout(() => URL.revokeObjectURL(href), 1000);
}
export function printDocument(
  content: HTMLElement,
  paper: "A4" | "Letter" = "A4",
) {
  const frame = document.createElement("iframe");
  frame.title = "Print document";
  frame.setAttribute("aria-hidden", "true");
  Object.assign(frame.style, {
    position: "fixed",
    width: "0",
    height: "0",
    border: "none",
    right: "0",
    bottom: "0",
  });
  document.body.append(frame);
  const doc = frame.contentDocument;
  if (!doc) {
    frame.remove();
    return;
  }
  doc.title = content.getAttribute("data-print-title") || "SkillForge";
  const style = doc.createElement("style");
  style.textContent =
    "@page{size:" +
    paper +
    ";margin:16mm}*{box-sizing:border-box}body{margin:0;color:#151721;background:white;font:10.5pt/1.46 Arial,sans-serif}.sf-paper h2{font-size:25pt;line-height:1.1;margin:0 0 3pt}.sf-paper h3,h3{font-size:11.5pt;margin:13pt 0 3pt;border-bottom:.5pt solid #87919a;padding-bottom:2pt;break-after:avoid}.sf-paper p{margin:1pt 0;white-space:pre-line;overflow-wrap:anywhere}.sf-paper .sf-paper-title{font-size:13pt}.sf-paper .sf-paper-contact{font-size:9.5pt}.sf-paper.classic,.sf-paper.research{font-family:Georgia,serif}.sf-paper.studio h2,.sf-paper.studio h3{color:#164442}.sf-paper.graduate{font-size:9.5pt;line-height:1.3}.sf-paper.principal h3{text-transform:uppercase;letter-spacing:.06em}.sf-paper.research h3{font-style:italic}.sf-paper h2,.sf-paper h3{break-after:avoid}.sf-paper-line{break-inside:avoid}h1{font-size:22pt}section{margin:10pt 0}li{margin-bottom:4pt}blockquote{margin:5pt 0}p{white-space:pre-line}button,input,select,.sf-noprint{display:none!important}";
  doc.head.append(style);
  const copy = doc.importNode(content, true);
  const score = copy.querySelector<HTMLElement>("[data-final-score]");
  if (score) score.textContent = score.dataset.finalScore!;
  for (const item of copy.querySelectorAll("details")) item.open = true;
  style.textContent +=
    ".sf-score-ring svg{display:none}.sf-score-ring strong{font:700 28pt Georgia}.sf-score-ring small{font:10pt Arial}.sf-rubric summary{font-weight:bold}.sf-rubric b{margin-left:6pt}.sf-rubric p{margin:2pt 0 7pt}.sf-tags a{color:inherit;margin-right:5pt}.sf-issue{break-inside:avoid}.sf-fixes b{margin-left:5pt}.sf-projection b{margin-left:6pt}";
  doc.body.append(copy);
  const win = frame.contentWindow;
  if (!win) {
    frame.remove();
    return;
  }
  win.addEventListener("afterprint", () => frame.remove(), { once: true });
  win.focus();
  win.print();
}
const xmlText = (value: string) =>
  value
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
export async function buildDocx(
  draft: import("./resumeTools").ResumeFacts,
  template: import("./resumeTools").Template,
  paper: "A4" | "Letter",
) {
  const [{ default: JSZip }, { resumeSections }] = await Promise.all([
    import("jszip"),
    import("./resumeTools"),
  ]);
  const zip = new JSZip();
  const para = (value: string, style = "Normal") =>
    '<w:p><w:pPr><w:pStyle w:val="' +
    style +
    '"/></w:pPr><w:r><w:t xml:space="preserve">' +
    xmlText(value) +
    "</w:t></w:r></w:p>";
  const font =
    template === "Classic" || template === "Research" ? "Georgia" : "Arial";
  const size = template === "Graduate" ? 19 : 21;
  const color = template === "Studio" ? "164442" : "171B21";
  const ns = "http://schemas.openxmlformats.org/wordprocessingml/2006/main";
  const relationships =
    "http://schemas.openxmlformats.org/package/2006/relationships";
  const relType =
    "http://schemas.openxmlformats.org/officeDocument/2006/relationships/";
  const head = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>';
  zip.file(
    "[Content_Types].xml",
    head +
      '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/><Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/></Types>',
  );
  zip.file(
    "_rels/.rels",
    head +
      '<Relationships xmlns="' +
      relationships +
      '"><Relationship Id="rId1" Type="' +
      relType +
      'officeDocument" Target="word/document.xml"/></Relationships>',
  );
  zip.file(
    "word/_rels/document.xml.rels",
    head +
      '<Relationships xmlns="' +
      relationships +
      '"><Relationship Id="rId1" Type="' +
      relType +
      'styles" Target="styles.xml"/></Relationships>',
  );
  const style = (id: string, name: string, rPr: string, pPr = "") =>
    '<w:style w:type="paragraph" w:styleId="' +
    id +
    '"><w:name w:val="' +
    name +
    '"/><w:basedOn w:val="Normal"/><w:pPr>' +
    pPr +
    "</w:pPr><w:rPr>" +
    rPr +
    "</w:rPr></w:style>";
  const normal =
    '<w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/><w:pPr><w:spacing w:after="45" w:line="265" w:lineRule="auto"/></w:pPr><w:rPr><w:rFonts w:ascii="' +
    font +
    '" w:hAnsi="' +
    font +
    '"/><w:sz w:val="' +
    size +
    '"/></w:rPr></w:style>';
  zip.file(
    "word/styles.xml",
    head +
      '<w:styles xmlns:w="' +
      ns +
      '">' +
      normal +
      style(
        "Title",
        "Title",
        '<w:b/><w:color w:val="' + color + '"/><w:sz w:val="44"/>',
      ) +
      style(
        "Heading1",
        "heading 1",
        "<w:b/>" +
          (template === "Research" ? "<w:i/>" : "") +
          '<w:color w:val="' +
          color +
          '"/><w:sz w:val="24"/>',
        '<w:keepNext/><w:spacing w:before="190" w:after="50"/>',
      ) +
      "</w:styles>",
  );
  const info = [
    draft.title,
    [draft.email, draft.phone, draft.city].filter(Boolean).join(" | "),
    ...draft.links.split("\n"),
  ].filter(Boolean);
  const paragraphs = [
    ...(draft.name ? [para(draft.name, "Title")] : []),
    ...info.map((x) => para(x)),
  ];
  for (const section of resumeSections(draft, template)) {
    paragraphs.push(
      para(
        template === "Principal"
          ? section.heading.toUpperCase()
          : section.heading,
        "Heading1",
      ),
    );
    paragraphs.push(...section.text.split("\n").map((line) => para(line)));
  }
  const dims =
    paper === "Letter" ? 'w:w="12240" w:h="15840"' : 'w:w="11906" w:h="16838"';
  zip.file(
    "word/document.xml",
    head +
      '<w:document xmlns:w="' +
      ns +
      '"><w:body>' +
      paragraphs.join("") +
      "<w:sectPr><w:pgSz " +
      dims +
      '/><w:pgMar w:top="907" w:right="907" w:bottom="907" w:left="907"/></w:sectPr></w:body></w:document>',
  );
  return zip.generateAsync({ type: "uint8array", compression: "DEFLATE" });
}
export async function downloadDocx(
  facts: import("./resumeTools").ResumeFacts,
  template: import("./resumeTools").Template,
  paper: "A4" | "Letter",
) {
  const bytes = await buildDocx(facts, template, paper);
  const mime =
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document";
  const href = URL.createObjectURL(
    new Blob([new Uint8Array(bytes)], { type: mime }),
  );
  const link = document.createElement("a");
  link.href = href;
  link.download = "resume.docx";
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(href), 1000);
}
