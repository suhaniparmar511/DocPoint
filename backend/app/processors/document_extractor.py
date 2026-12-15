import csv
import io
import logging
import shutil
import subprocess
import tempfile
from dataclasses import dataclass, field
from pathlib import Path
from typing import Any, Optional

import pandas as pd
import pymupdf as fitz
from docx import Document as DocxDocument

logger = logging.getLogger("docpoint.extractor")


@dataclass
class ExtractedSection:
    reference: str
    text: str
    page_number: Optional[int] = None
    sheet_name: Optional[str] = None


@dataclass
class ExtractedDocument:
    file_type: str
    full_text: str
    sections: list[ExtractedSection] = field(default_factory=list)
    total_pages: Optional[int] = None
    total_sheets: Optional[int] = None
    spreadsheet_insights: Optional[dict[str, Any]] = None
    warnings: list[str] = field(default_factory=list)


def _try_ocr_page(page: fitz.Page) -> str:
    """Attempt OCR on a scanned PDF page using pytesseract if available."""
    try:
        import pytesseract
        from PIL import Image

        pix = page.get_pixmap(dpi=200)
        img = Image.open(io.BytesIO(pix.tobytes("png")))
        text = pytesseract.image_to_string(img)
        return (text or "").strip()
    except Exception as exc:
        logger.debug("OCR unavailable or failed for page %s: %s", page.number + 1, exc)
        return ""


def extract_pdf(file_path: Path) -> ExtractedDocument:
    sections: list[ExtractedSection] = []
    warnings: list[str] = []
    ocr_pages = 0
    unreadable_pages: list[int] = []

    with fitz.open(str(file_path)) as doc:
        total_pages = len(doc)
        for idx, page in enumerate(doc):
            page_num = idx + 1
            text = (page.get_text("text") or "").strip()

            table_texts: list[str] = []
            if hasattr(page, "find_tables"):
                try:
                    tables = page.find_tables()
                    for t in tables.tables:
                        rows = t.extract()
                        formatted = "\n".join(
                            " | ".join(str(cell or "").strip() for cell in row)
                            for row in rows
                        )
                        if formatted.strip():
                            table_texts.append(formatted)
                except Exception:
                    pass

            if not text and not table_texts:
                ocr_text = _try_ocr_page(page)
                if ocr_text:
                    text = ocr_text
                    ocr_pages += 1
                else:
                    unreadable_pages.append(page_num)

            combined = "\n\n".join(part for part in [text, *table_texts] if part).strip()
            if combined:
                sections.append(
                    ExtractedSection(
                        reference=f"Page {page_num}",
                        text=combined,
                        page_number=page_num,
                    )
                )

    if ocr_pages > 0:
        warnings.append(f"OCR was applied to {ocr_pages} scanned page(s).")
    if unreadable_pages:
        preview = ", ".join(str(p) for p in unreadable_pages[:10])
        suffix = "..." if len(unreadable_pages) > 10 else ""
        warnings.append(
            f"Page(s) {preview}{suffix} contained no extractable text (possibly scanned images without OCR support)."
        )

    full_text = "\n\n".join(f"[{s.reference}]\n{s.text}" for s in sections)
    if not full_text.strip():
        raise ValueError(
            "No readable text could be extracted from this PDF. "
            "If this is a scanned PDF, ensure Tesseract OCR is installed on the server."
        )

    return ExtractedDocument(
        file_type="PDF",
        full_text=full_text,
        sections=sections,
        total_pages=total_pages,
        warnings=warnings,
    )


def extract_docx(file_path: Path) -> ExtractedDocument:
    doc = DocxDocument(str(file_path))
    sections: list[ExtractedSection] = []
    current_heading = "Document Start"
    buffer: list[str] = []

    def flush_section():
        if buffer:
            sections.append(
                ExtractedSection(
                    reference=current_heading,
                    text="\n".join(buffer),
                )
            )
            buffer.clear()

    for para in doc.paragraphs:
        text = (para.text or "").strip()
        if not text:
            continue
        style_name = (para.style.name if para.style else "") or ""
        if style_name.lower().startswith("heading"):
            flush_section()
            current_heading = text[:100]
        else:
            buffer.append(text)

    flush_section()

    for t_idx, table in enumerate(doc.tables, start=1):
        rows_text: list[str] = []
        for row in table.rows:
            cells = [c.text.strip().replace("\n", " ") for c in row.cells]
            if any(cells):
                rows_text.append(" | ".join(cells))
        if rows_text:
            sections.append(
                ExtractedSection(
                    reference=f"Table {t_idx}",
                    text="\n".join(rows_text),
                )
            )

    full_text = "\n\n".join(f"[{s.reference}]\n{s.text}" for s in sections)
    if not full_text.strip():
        raise ValueError("No readable text could be extracted from this DOCX file.")

    return ExtractedDocument(
        file_type="DOCX",
        full_text=full_text,
        sections=sections,
        total_pages=max(1, len(sections)),
    )


def extract_doc(file_path: Path) -> ExtractedDocument:
    """Convert legacy .DOC via LibreOffice soffice if installed; otherwise fail explicitly."""
    soffice = shutil.which("soffice") or shutil.which("libreoffice")
    if not soffice:
        raise ValueError(
            "Legacy .DOC binary format requires LibreOffice ('soffice') on the server for "
            "validated conversion. Please convert the file to .DOCX or .PDF and upload again."
        )

    with tempfile.TemporaryDirectory() as tmpdir:
        proc = subprocess.run(
            [soffice, "--headless", "--convert-to", "docx", "--outdir", tmpdir, str(file_path)],
            capture_output=True,
            text=True,
            timeout=45,
        )
        converted = Path(tmpdir) / f"{file_path.stem}.docx"
        if proc.returncode != 0 or not converted.exists():
            raise ValueError("Failed to convert legacy .DOC file for extraction.")
        extracted = extract_docx(converted)
        extracted.file_type = "DOC"
        extracted.warnings.append("Converted from legacy .DOC via LibreOffice.")
        return extracted


def _analyze_dataframe(df: pd.DataFrame, sheet_name: str) -> dict[str, Any]:
    """Compute exact deterministic Pandas statistics, correlations, anomalies, and chart data."""
    total_rows = int(len(df))
    total_cols = int(len(df.columns))
    columns = [str(c) for c in df.columns]
    column_types = {str(col): str(df[col].dtype) for col in df.columns}
    missing_by_col = {str(col): int(df[col].isna().sum()) for col in df.columns}
    total_missing = int(sum(missing_by_col.values()))
    duplicate_rows = int(df.duplicated().sum()) if total_rows > 0 else 0

    numeric_cols = df.select_dtypes(include="number").columns.tolist()
    categorical_cols = [c for c in df.columns if c not in numeric_cols]

    numeric_stats: list[dict[str, Any]] = []
    anomalies: list[str] = []
    trends: list[str] = []

    for col in numeric_cols[:10]:
        series = df[col].dropna()
        if series.empty:
            continue
        q25 = float(series.quantile(0.25))
        q75 = float(series.quantile(0.75))
        iqr = q75 - q25
        std_val = float(series.std()) if len(series) > 1 else 0.0
        col_stat = {
            "column": str(col),
            "count": int(len(series)),
            "total": round(float(series.sum()), 2),
            "average": round(float(series.mean()), 2),
            "median": round(float(series.median()), 2),
            "std": round(std_val, 2),
            "min": round(float(series.min()), 2),
            "max": round(float(series.max()), 2),
            "q25": round(q25, 2),
            "q75": round(q75, 2),
            "missing": int(df[col].isna().sum()),
        }
        numeric_stats.append(col_stat)

        if iqr > 0:
            outliers = series[(series < q25 - 1.5 * iqr) | (series > q75 + 1.5 * iqr)]
            if len(outliers) > 0:
                anomalies.append(
                    f"Column '{col}' has {len(outliers)} IQR outlier(s) (range {col_stat['min']} to {col_stat['max']})."
                )

        if len(series) >= 3:
            first_val = float(series.iloc[0])
            last_val = float(series.iloc[-1])
            if first_val != 0:
                pct_change = round(((last_val - first_val) / abs(first_val)) * 100.0, 1)
                direction = "increased" if pct_change > 0 else ("decreased" if pct_change < 0 else "remained flat")
                trends.append(
                    f"'{col}' {direction} by {abs(pct_change)}% from first row ({round(first_val, 2)}) to last row ({round(last_val, 2)})."
                )

    # Category distributions
    category_distributions: list[dict[str, Any]] = []
    for col in categorical_cols[:5]:
        vc = df[col].dropna().astype(str).value_counts().head(5)
        if not vc.empty:
            category_distributions.append(
                {
                    "column": str(col),
                    "unique_count": int(df[col].nunique(dropna=True)),
                    "top_values": [
                        {"value": str(k), "count": int(v)} for k, v in vc.items()
                    ],
                }
            )

    # Correlation analysis for numeric columns
    correlations: list[dict[str, Any]] = []
    if len(numeric_cols) >= 2 and total_rows >= 3:
        corr_df = df[numeric_cols[:8]].corr(numeric_only=True)
        seen_pairs: set[tuple[str, str]] = set()
        for c1 in corr_df.columns:
            for c2 in corr_df.columns:
                if c1 == c2:
                    continue
                pair = tuple(sorted((str(c1), str(c2))))
                if pair in seen_pairs:
                    continue
                seen_pairs.add(pair)
                val = corr_df.loc[c1, c2]
                if pd.notna(val) and abs(float(val)) >= 0.35:
                    correlations.append(
                        {
                            "column_a": str(c1),
                            "column_b": str(c2),
                            "correlation": round(float(val), 3),
                        }
                    )
        correlations.sort(key=lambda x: -abs(x["correlation"]))
        correlations = correlations[:5]

    observations: list[str] = [
        f"Sheet '{sheet_name}' contains {total_rows} rows and {total_cols} columns.",
    ]
    if total_missing > 0:
        observations.append(f"Detected {total_missing} missing value(s) across columns.")
    if duplicate_rows > 0:
        observations.append(f"Detected {duplicate_rows} duplicate row(s).")
    observations.extend(trends[:3])
    observations.extend(anomalies[:3])

    # Chart-ready data for Recharts
    chart_data: list[dict[str, Any]] = []
    chart_metric_label = ""
    if numeric_cols:
        primary_num = numeric_cols[0]
        chart_metric_label = str(primary_num)
        if categorical_cols:
            cat_col = categorical_cols[0]
            grouped = (
                df[[cat_col, primary_num]]
                .dropna()
                .groupby(cat_col, as_index=False)[primary_num]
                .sum()
                .head(10)
            )
            chart_data = [
                {"label": str(row[cat_col])[:24], "value": round(float(row[primary_num]), 2)}
                for _, row in grouped.iterrows()
            ]
        else:
            sample = df[primary_num].dropna().head(12)
            chart_data = [
                {"label": f"Row {i + 1}", "value": round(float(val), 2)}
                for i, val in enumerate(sample)
            ]

    preview_rows = df.head(20).fillna("").astype(str).to_dict(orient="records")

    return {
        "sheet_name": sheet_name,
        "total_rows": total_rows,
        "total_columns": total_cols,
        "columns": columns,
        "column_types": column_types,
        "numeric_columns": [str(c) for c in numeric_cols],
        "categorical_columns": [str(c) for c in categorical_cols],
        "total_missing_values": total_missing,
        "missing_by_column": missing_by_col,
        "duplicate_rows": duplicate_rows,
        "numeric_stats": numeric_stats,
        "category_distributions": category_distributions,
        "correlations": correlations,
        "anomalies": anomalies,
        "trends": trends,
        "observations": observations,
        "chart_metric": chart_metric_label,
        "chart_data": chart_data,
        "preview_rows": preview_rows,
    }


def extract_spreadsheet(file_path: Path, ext: str) -> ExtractedDocument:
    sections: list[ExtractedSection] = []
    sheet_summaries: list[dict[str, Any]] = []

    if ext == "CSV":
        raw_bytes = file_path.read_bytes()
        decoded_text = None
        for enc in ("utf-8-sig", "utf-8", "latin-1"):
            try:
                decoded_text = raw_bytes.decode(enc)
                break
            except UnicodeDecodeError:
                continue
        if decoded_text is None:
            raise ValueError("Unable to decode CSV file encoding.")

        delimiter = ","
        try:
            dialect = csv.Sniffer().sniff(decoded_text[:4096])
            delimiter = dialect.delimiter
        except Exception:
            pass

        df = pd.read_csv(io.StringIO(decoded_text), sep=delimiter)
        sheets = {"CSV_Data": df}
    else:
        engine = "openpyxl" if ext == "XLSX" else "xlrd"
        excel = pd.ExcelFile(str(file_path), engine=engine)
        sheets = {
            name: pd.read_excel(excel, sheet_name=name)
            for name in excel.sheet_names
        }

    for sheet_name, df in sheets.items():
        stats = _analyze_dataframe(df, sheet_name)
        sheet_summaries.append(stats)

        stats_lines = [
            f"Sheet: {sheet_name}",
            f"Rows: {stats['total_rows']}, Columns: {stats['total_columns']}, Duplicates: {stats['duplicate_rows']}",
            f"Headers & Types: {', '.join(f'{c} ({stats['column_types'].get(c, 'unknown')})' for c in stats['columns'])}",
            f"Total Missing Values: {stats['total_missing_values']}",
        ]
        for ns in stats["numeric_stats"]:
            stats_lines.append(
                f"Numeric '{ns['column']}': count={ns['count']}, total={ns['total']}, avg={ns['average']}, "
                f"median={ns['median']}, std={ns['std']}, min={ns['min']}, max={ns['max']}, missing={ns['missing']}"
            )
        for cd in stats["category_distributions"]:
            top_str = ", ".join(f"{t['value']} ({t['count']})" for t in cd["top_values"])
            stats_lines.append(f"Category '{cd['column']}' ({cd['unique_count']} unique): {top_str}")
        for corr in stats["correlations"]:
            stats_lines.append(
                f"Correlation: '{corr['column_a']}' vs '{corr['column_b']}' r={corr['correlation']}"
            )
        for obs in stats["observations"]:
            stats_lines.append(f"Observation: {obs}")

        sample_csv = df.head(35).to_csv(index=False)
        sections.append(
            ExtractedSection(
                reference=f"Sheet: {sheet_name}",
                text="\n".join(stats_lines) + "\n\nSample Rows:\n" + sample_csv,
                sheet_name=sheet_name,
            )
        )

    full_text = "\n\n".join(f"[{s.reference}]\n{s.text}" for s in sections)
    if not full_text.strip():
        raise ValueError("Spreadsheet contains no readable rows or columns.")

    primary_sheet = sheet_summaries[0] if sheet_summaries else {}
    return ExtractedDocument(
        file_type=ext,
        full_text=full_text,
        sections=sections,
        total_sheets=len(sheet_summaries),
        spreadsheet_insights={
            "total_sheets": len(sheet_summaries),
            "sheet_names": [s["sheet_name"] for s in sheet_summaries],
            "sheets": sheet_summaries,
            "primary_chart_metric": primary_sheet.get("chart_metric", ""),
            "primary_chart_data": primary_sheet.get("chart_data", []),
        },
    )


def extract_document(file_path: Path, file_type: str) -> ExtractedDocument:
    ext = file_type.upper()
    if ext == "PDF":
        return extract_pdf(file_path)
    if ext == "DOCX":
        return extract_docx(file_path)
    if ext == "DOC":
        return extract_doc(file_path)
    if ext in {"XLSX", "XLS", "CSV"}:
        return extract_spreadsheet(file_path, ext)
    raise ValueError(f"Unsupported file type: {ext}")
