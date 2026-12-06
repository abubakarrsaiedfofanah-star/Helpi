"""Build an editable Word copy of HELPI_PROJECT_REPORT.md using stdlib only."""

from __future__ import annotations

import re
import struct
import sys
import zipfile
from pathlib import Path
from xml.sax.saxutils import escape


ROOT = Path(__file__).resolve().parents[1]
SOURCE = ROOT / "HELPI_PROJECT_REPORT.md"
OUTPUT = ROOT / "HELPI_PROJECT_REPORT.docx"
EMU_PER_INCH = 914400
PAGE_WIDTH_TWIPS = 11906
PAGE_HEIGHT_TWIPS = 16838
MARGIN_TWIPS = 1100


def xml_text(value: str) -> str:
    return escape(value, {"\"": "&quot;"})


def run_xml(text: str, *, bold: bool = False, italic: bool = False,
            code: bool = False, color: str | None = None) -> str:
    props = []
    if bold:
        props.append("<w:b/>")
    if italic:
        props.append("<w:i/>")
    if code:
        props.append('<w:rFonts w:ascii="Consolas" w:hAnsi="Consolas"/>')
        props.append('<w:color w:val="44546A"/>')
    if color:
        props.append(f'<w:color w:val="{color}"/>')
    rpr = f"<w:rPr>{''.join(props)}</w:rPr>" if props else ""
    return (f"<w:r>{rpr}<w:t xml:space=\"preserve\">"
            f"{xml_text(text)}</w:t></w:r>")


TOKEN_RE = re.compile(r"(\*\*.*?\*\*|`[^`]+`|\*[^*]+\*|\[[^\]]+\]\([^)]+\))")


def inline_xml(text: str) -> str:
    out = []
    pos = 0
    for match in TOKEN_RE.finditer(text):
        out.append(run_xml(text[pos:match.start()]))
        token = match.group(0)
        if token.startswith("**"):
            out.append(run_xml(token[2:-2], bold=True))
        elif token.startswith("`"):
            out.append(run_xml(token[1:-1], code=True))
        elif token.startswith("*"):
            out.append(run_xml(token[1:-1], italic=True))
        else:
            label, url = re.match(r"\[([^\]]+)\]\(([^)]+)\)", token).groups()
            out.append(run_xml(label if url.startswith("#") else f"{label} ({url})"))
        pos = match.end()
    out.append(run_xml(text[pos:]))
    return "".join(out)


def paragraph(text: str = "", style: str | None = None,
              *, page_break: bool = False, code: bool = False) -> str:
    ppr = []
    if style:
        ppr.append(f'<w:pStyle w:val="{style}"/>')
    if page_break:
        ppr.append('<w:pageBreakBefore/>')
    if code:
        ppr.append('<w:pStyle w:val="CodeBlock"/>')
    pp = f"<w:pPr>{''.join(ppr)}</w:pPr>" if ppr else ""
    runs = run_xml(text, code=True) if code else inline_xml(text)
    return f"<w:p>{pp}{runs}</w:p>"


def table_xml(rows: list[list[str]]) -> str:
    if not rows:
        return ""
    columns = max(len(row) for row in rows)
    width = (PAGE_WIDTH_TWIPS - 2 * MARGIN_TWIPS) // columns
    grid = "".join(f'<w:gridCol w:w="{width}"/>' for _ in range(columns))
    borders = ("<w:tblBorders><w:top w:val=\"single\" w:sz=\"4\" w:color=\"D9E2F3\"/>"
               "<w:left w:val=\"single\" w:sz=\"4\" w:color=\"D9E2F3\"/>"
               "<w:bottom w:val=\"single\" w:sz=\"4\" w:color=\"D9E2F3\"/>"
               "<w:right w:val=\"single\" w:sz=\"4\" w:color=\"D9E2F3\"/>"
               "<w:insideH w:val=\"single\" w:sz=\"4\" w:color=\"D9E2F3\"/>"
               "<w:insideV w:val=\"single\" w:sz=\"4\" w:color=\"D9E2F3\"/></w:tblBorders>")
    body = []
    for ridx, row in enumerate(rows):
        cells = []
        for cidx in range(columns):
            value = row[cidx] if cidx < len(row) else ""
            shading = '<w:shd w:fill="FCEBDD"/>' if ridx == 0 else ""
            content = run_xml(value, bold=(ridx == 0))
            cells.append(
                f'<w:tc><w:tcPr><w:tcW w:w="{width}" w:type="dxa"/>{shading}</w:tcPr>'
                f'<w:p><w:pPr><w:spacing w:after="40"/></w:pPr>{content}</w:p></w:tc>')
        body.append("<w:tr>" + "".join(cells) + "</w:tr>")
    return ("<w:tbl><w:tblPr><w:tblW w:w=\"0\" w:type=\"auto\"/>"
            f"{borders}<w:tblLayout w:type=\"fixed\"/></w:tblPr>"
            f"<w:tblGrid>{grid}</w:tblGrid>{''.join(body)}</w:tbl>")


def image_paragraph(image_path: Path, rel_id: str, docpr: int) -> str:
    data = image_path.read_bytes()
    if data[:8] != b"\x89PNG\r\n\x1a\n":
        return paragraph(f"[Image unavailable: {image_path.name}]")
    px_w, px_h = struct.unpack(">II", data[16:24])
    ratio = px_h / px_w
    cx = min(6.0 * EMU_PER_INCH, (8.0 / ratio) * EMU_PER_INCH)
    cy = int(cx * ratio)
    return f"""<w:p><w:pPr><w:jc w:val="center"/></w:pPr><w:r><w:drawing>
      <wp:inline distT="0" distB="0" distL="0" distR="0">
        <wp:extent cx="{int(cx)}" cy="{cy}"/><wp:docPr id="{docpr}" name="{xml_text(image_path.name)}"/>
        <wp:cNvGraphicFramePr><a:graphicFrameLocks xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" noChangeAspect="1"/></wp:cNvGraphicFramePr>
        <a:graphic xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main">
          <a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/picture">
            <pic:pic xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture">
              <pic:nvPicPr><pic:cNvPr id="{docpr}" name="{xml_text(image_path.name)}"/><pic:cNvPicPr/></pic:nvPicPr>
              <pic:blipFill><a:blip r:embed="{rel_id}"/><a:stretch><a:fillRect/></a:stretch></pic:blipFill>
              <pic:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="{int(cx)}" cy="{cy}"/></a:xfrm>
                <a:prstGeom prst="rect"><a:avLst/></a:prstGeom></pic:spPr>
            </pic:pic>
          </a:graphicData>
        </a:graphic>
      </wp:inline></w:drawing></w:r></w:p>"""


def build() -> None:
    lines = SOURCE.read_text(encoding="utf-8").splitlines()
    document_parts: list[str] = []
    relationships = []
    image_types = set()
    image_index = 0
    docpr = 0
    in_code = False
    code_lines: list[str] = []
    i = 0
    while i < len(lines):
        line = lines[i]
        if line.startswith("```"):
            if in_code:
                document_parts.append(paragraph("\n".join(code_lines), code=True))
                code_lines = []
                in_code = False
            else:
                in_code = True
            i += 1
            continue
        if in_code:
            code_lines.append(line)
            i += 1
            continue
        if line.startswith("|"):
            table_lines = []
            while i < len(lines) and lines[i].startswith("|"):
                table_lines.append(lines[i])
                i += 1
            rows = []
            for row in table_lines:
                cells = [cell.strip() for cell in row.strip().strip("|").split("|")]
                if cells and not all(re.fullmatch(r":?-{2,}:?", cell) for cell in cells):
                    rows.append(cells)
            document_parts.append(table_xml(rows))
            continue
        image_match = re.match(r"!\[([^\]]*)\]\(([^)]+)\)", line)
        if image_match:
            rel_path = image_match.group(2)
            image_path = (ROOT / rel_path).resolve()
            if image_path.exists():
                image_index += 1
                docpr += 1
                rel_id = f"rId{image_index + 1}"
                media_name = f"image{image_index}.png"
                relationships.append(
                    f'<Relationship Id="{rel_id}" '
                    'Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" '
                    f'Target="media/{media_name}"/>')
                image_types.add("png")
                document_parts.append(image_paragraph(image_path, rel_id, docpr))
            else:
                document_parts.append(paragraph(f"[Image not found: {rel_path}]"))
            i += 1
            continue
        if not line.strip() or line.strip() == "---":
            i += 1
            continue
        if line.startswith("# "):
            title = line[2:].strip()
            document_parts.append(paragraph(title, "Title" if "UNIVERSITY" not in title else "Subtitle"))
        elif line.startswith("## "):
            title = line[3:].strip()
            page = (title.startswith("CHAPTER ") or title in {"DECLARATION", "REFERENCES"}
                    or title.startswith("APPENDIX "))
            document_parts.append(paragraph(title, "Heading1", page_break=page))
        elif line.startswith("### "):
            document_parts.append(paragraph(line[4:].strip(), "Heading2"))
        elif line.startswith("> "):
            document_parts.append(paragraph(line[2:].strip(), "Quote"))
        elif line.startswith("- "):
            document_parts.append(paragraph("•  " + line[2:].strip(), "ListParagraph"))
        elif re.match(r"\d+\. ", line):
            document_parts.append(paragraph(line.strip(), "ListParagraph"))
        elif line.startswith("**") and line.endswith("**"):
            document_parts.append(paragraph(line[2:-2], "Subtitle"))
        else:
            document_parts.append(paragraph(line))
        i += 1

    document_parts.append(f"""<w:sectPr>
      <w:pgSz w:w="{PAGE_WIDTH_TWIPS}" w:h="{PAGE_HEIGHT_TWIPS}"/>
      <w:pgMar w:top="{MARGIN_TWIPS}" w:right="MARGIN_TWIPS" w:bottom="{MARGIN_TWIPS}" w:left="{MARGIN_TWIPS}" w:header="500" w:footer="500" w:gutter="0"/>
    </w:sectPr>""".replace('"MARGIN_TWIPS"', f'"{MARGIN_TWIPS}"'))

    namespaces = ('xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" '
                  'xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" '
                  'xmlns:wp="http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing"')
    document_xml = (f'<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
                    f'<w:document {namespaces}><w:body>{"".join(document_parts)}</w:body></w:document>')
    doc_rels = ('<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
                '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">'
                '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>'
                + "".join(relationships) + '</Relationships>')
    styles_xml = '''<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
    <w:styles xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">
      <w:docDefaults><w:rPrDefault><w:rPr><w:rFonts w:ascii="Aptos" w:hAnsi="Aptos"/><w:sz w:val="22"/></w:rPr></w:rPrDefault>
      <w:pPrDefault><w:pPr><w:spacing w:after="140" w:line="276" w:lineRule="auto"/></w:pPr></w:pPrDefault></w:docDefaults>
      <w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/></w:style>
      <w:style w:type="paragraph" w:styleId="Title"><w:name w:val="Title"/><w:basedOn w:val="Normal"/><w:pPr><w:jc w:val="center"/><w:spacing w:before="360" w:after="220"/></w:pPr><w:rPr><w:b/><w:color w:val="10203D"/><w:sz w:val="36"/></w:rPr></w:style>
      <w:style w:type="paragraph" w:styleId="Subtitle"><w:name w:val="Subtitle"/><w:basedOn w:val="Normal"/><w:pPr><w:jc w:val="center"/></w:pPr><w:rPr><w:color w:val="C75B00"/><w:sz w:val="26"/></w:rPr></w:style>
      <w:style w:type="paragraph" w:styleId="Heading1"><w:name w:val="heading 1"/><w:basedOn w:val="Normal"/><w:next w:val="Normal"/><w:pPr><w:keepNext/><w:spacing w:before="280" w:after="140"/></w:pPr><w:rPr><w:b/><w:color w:val="10203D"/><w:sz w:val="30"/></w:rPr></w:style>
      <w:style w:type="paragraph" w:styleId="Heading2"><w:name w:val="heading 2"/><w:basedOn w:val="Normal"/><w:next w:val="Normal"/><w:pPr><w:keepNext/><w:spacing w:before="220" w:after="100"/></w:pPr><w:rPr><w:b/><w:color w:val="C75B00"/><w:sz w:val="25"/></w:rPr></w:style>
      <w:style w:type="paragraph" w:styleId="ListParagraph"><w:name w:val="List Paragraph"/><w:basedOn w:val="Normal"/><w:pPr><w:ind w:left="360"/></w:pPr></w:style>
      <w:style w:type="paragraph" w:styleId="Quote"><w:name w:val="Quote"/><w:basedOn w:val="Normal"/><w:pPr><w:ind w:left="360" w:right="360"/></w:pPr><w:rPr><w:i/><w:color w:val="666666"/></w:rPr></w:style>
      <w:style w:type="paragraph" w:styleId="CodeBlock"><w:name w:val="Code Block"/><w:basedOn w:val="Normal"/><w:pPr><w:ind w:left="220"/><w:spacing w:after="80" w:line="220"/></w:pPr><w:rPr><w:rFonts w:ascii="Consolas" w:hAnsi="Consolas"/><w:sz w:val="16"/><w:color w:val="44546A"/></w:rPr></w:style>
    </w:styles>'''
    content_types = ('<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
                     '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">'
                     '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>'
                     '<Default Extension="xml" ContentType="application/xml"/>'
                     '<Default Extension="png" ContentType="image/png"/>'
                     '<Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/>'
                     '<Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/>'
                     '</Types>')
    root_rels = ('<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
                 '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">'
                 '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/>'
                 '</Relationships>')
    with zipfile.ZipFile(OUTPUT, "w", zipfile.ZIP_DEFLATED) as archive:
        archive.writestr("[Content_Types].xml", content_types)
        archive.writestr("_rels/.rels", root_rels)
        archive.writestr("word/document.xml", document_xml)
        archive.writestr("word/styles.xml", styles_xml)
        archive.writestr("word/_rels/document.xml.rels", doc_rels)
        for number in range(1, image_index + 1):
            image_name = {
                1: "home.png", 2: "signin.png", 3: "registration.png",
                4: "explore.png", 5: "request-detail.png",
            }[number]
            archive.write(ROOT / "docs" / "screenshots" / image_name,
                          f"word/media/image{number}.png")
    print(OUTPUT)


if __name__ == "__main__":
    build()
