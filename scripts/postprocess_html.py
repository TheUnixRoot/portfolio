#!/usr/bin/env python3
"""Post-process Typst-generated HTML files in html/*.html.

Tasks:
- Move <link rel="stylesheet" href="../assets/style.css"> from <body> to <head>.
- Inject SEO/OpenGraph metadata, color-scheme, inline SVG favicon, and theme init script into <head>.
- Shift Typst's down-shifted heading levels (h2..h6 -> h1..h5) so each page has one <h1>.
- Wrap body content into <div class="page-shell"> with <nav>, <main class="doc-sheet">, and <footer>.
- Add target="_blank" rel="noopener noreferrer" to all external http(s) links.
- Inject lightweight theme toggle script (light default, localStorage-persisted).
"""

from __future__ import annotations

import hashlib
import html
from html.parser import HTMLParser
from pathlib import Path
import re
import sys

ROOT = Path(__file__).resolve().parent.parent
HTML_DIR = ROOT / "html"
STYLE_PATH = ROOT / "assets" / "style.css"
ANIM_PATH = ROOT / "assets" / "anim.js"

FAVICON_HREF = (
    "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32'%3E"
    "%3Crect width='32' height='32' rx='6' fill='%231d3b8b'/%3E"
    "%3Ctext x='16' y='21' text-anchor='middle' font-family='system-ui,sans-serif' "
    "font-size='14' font-weight='700' fill='%23f7f5f0'%3EJP%3C/text%3E%3C/svg%3E"
)

GOOGLE_FONTS_HTML = (
    '<link rel="preconnect" href="https://fonts.googleapis.com">'
    '<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>'
    '<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family='
    'Bricolage+Grotesque:opsz,wght@12..96,600;12..96,700;12..96,800&'
    'family=IBM+Plex+Mono:wght@400;500;600&'
    'family=IBM+Plex+Sans:wght@400;500;600;700&display=swap">'
)

PAGE_META = {
    "cv": {
        "title": "Juan Pedro Domínguez Berdún — Curriculum Vitae",
        "description": (
            "CV of Juan Pedro Domínguez Berdún, AI Infrastructure & MLOps Engineer "
            "with 9+ years of Kubernetes, AWS, Terraform, GitOps, and Linux platform engineering."
        ),
        "pdf": "../docs/cv.pdf",
        "pdf_label": "Download CV (PDF)",
    },
    "projects": {
        "title": "Juan Pedro Domínguez Berdún — AI Infrastructure & MLOps Portfolio",
        "description": (
            "AI Infrastructure & MLOps systems: Multi-Domain MoE Inference Gateway, "
            "Deferred Batch FinOps Scheduler, MCP control planes, CUDA sm_61 kernels, and local RAG."
        ),
        "pdf": "../docs/projects.pdf",
        "pdf_label": "Download Portfolio (PDF)",
    },
    "studies": {
        "title": "Juan Pedro Domínguez Berdún — AI Infrastructure Studies & Benchmarks",
        "description": (
            "GPU systems curriculum, measured CUDA sm_61 & sub-2-bit quantization benchmarks, "
            "Ray Train fault-tolerance labs, and Computer Science degree."
        ),
        "pdf": "../docs/studies.pdf",
        "pdf_label": "Download Studies (PDF)",
    },
}

HEAD_THEME_SCRIPT = (
    '<script>(function(){var s=null;try{s=localStorage.getItem("portfolio-theme")}catch(e){}'
    'document.documentElement.setAttribute("data-theme",s==="dark"?"dark":"light");})();</script>'
)

BODY_THEME_SCRIPT = (
    '<script>(function(){var b=document.querySelector("[data-theme-toggle]");if(!b)return;'
    'function sync(){var d=document.documentElement.getAttribute("data-theme")==="dark";'
    'b.textContent=d?"Light":"Dark";b.setAttribute("aria-pressed",d?"true":"false");'
    'b.setAttribute("title",d?"Switch to light mode":"Switch to dark mode");}'
    'sync();b.addEventListener("click",function(){'
    'var n=document.documentElement.getAttribute("data-theme")==="dark"?"light":"dark";'
    'document.documentElement.setAttribute("data-theme",n);'
    'try{localStorage.setItem("portfolio-theme",n)}catch(e){}sync();});})();</script>'
)

VOID_ELEMENTS = {
    "area",
    "base",
    "br",
    "col",
    "embed",
    "hr",
    "img",
    "input",
    "link",
    "meta",
    "param",
    "source",
    "track",
    "wbr",
}

HEADING_SHIFT = {
    "h2": "h1",
    "h3": "h2",
    "h4": "h3",
    "h5": "h4",
    "h6": "h5",
}


class FragmentNormalizer(HTMLParser):
    """Shifts headings down by one level (if enabled) and secures external links."""

    def __init__(self, shift_headings: bool) -> None:
        super().__init__(convert_charrefs=False)
        self.shift_headings = shift_headings
        self.out: list[str] = []

    def _format_tag(self, tag: str, attrs: list[tuple[str, str | None]], self_closing: bool = False) -> str:
        mapped_tag = HEADING_SHIFT.get(tag, tag) if self.shift_headings else tag
        attr_dict: dict[str, str | None] = dict(attrs)

        if mapped_tag == "a":
            href = attr_dict.get("href") or ""
            if href.startswith(("http://", "https://")):
                attr_dict["target"] = "_blank"
                existing_rel = (attr_dict.get("rel") or "").split()
                for token in ("noopener", "noreferrer"):
                    if token not in existing_rel:
                        existing_rel.append(token)
                attr_dict["rel"] = " ".join(existing_rel)

        rendered_attrs = []
        for k, v in attr_dict.items():
            if v is None or v == "":
                # Preserve boolean attributes cleanly
                if k in {"download", "data-theme-toggle"}:
                    rendered_attrs.append(k)
                else:
                    rendered_attrs.append(f'{k}=""')
            else:
                rendered_attrs.append(f'{k}="{html.escape(v, quote=True)}"')

        attr_str = (" " + " ".join(rendered_attrs)) if rendered_attrs else ""
        slash = " /" if self_closing and mapped_tag not in VOID_ELEMENTS else ""
        return f"<{mapped_tag}{attr_str}{slash}>"

    def handle_starttag(self, tag: str, attrs: list[tuple[str, str | None]]) -> None:
        self.out.append(self._format_tag(tag, attrs))

    def handle_startendtag(self, tag: str, attrs: list[tuple[str, str | None]]) -> None:
        self.out.append(self._format_tag(tag, attrs, self_closing=True))

    def handle_endtag(self, tag: str) -> None:
        if tag in VOID_ELEMENTS:
            return
        mapped_tag = HEADING_SHIFT.get(tag, tag) if self.shift_headings else tag
        self.out.append(f"</{mapped_tag}>")

    def handle_data(self, data: str) -> None:
        self.out.append(data)

    def handle_entityref(self, name: str) -> None:
        self.out.append(f"&{name};")

    def handle_charref(self, name: str) -> None:
        self.out.append(f"&#{name};")

    def handle_comment(self, data: str) -> None:
        self.out.append(f"<!--{data}-->")


def normalize_fragment(fragment: str, shift_headings: bool) -> str:
    parser = FragmentNormalizer(shift_headings=shift_headings)
    parser.feed(fragment)
    parser.close()
    return "".join(parser.out)


def build_footer(stem: str) -> str:
    meta = PAGE_META.get(stem, {})
    pdf_href = meta.get("pdf", f"../docs/{stem}.pdf")
    pdf_label = meta.get("pdf_label", "Download PDF")
    return (
        '<footer class="site-footer">'
        '<div class="footer-links">'
        '<a href="../index.html">Home</a>'
        '<a href="cv.html">CV</a>'
        '<a href="projects.html">Projects</a>'
        '<a href="studies.html">Studies</a>'
        '<a href="../articles/">Articles</a>'
        '<a href="../blog/">Blog</a>'
        f'<a href="{pdf_href}" download>{pdf_label}</a>'
        "</div>"
        "</footer>"
    )


def get_style_version() -> str:
    digest = hashlib.sha256(STYLE_PATH.read_bytes()).hexdigest()
    return digest[:8]


def postprocess_file(path: Path, style_ver: str) -> None:
    raw = path.read_text(encoding="utf-8")
    stem = path.stem

    head_match = re.search(r"<head>(.*?)</head>", raw, flags=re.DOTALL | re.IGNORECASE)
    body_match = re.search(r"<body>(.*?)</body>", raw, flags=re.DOTALL | re.IGNORECASE)
    if not head_match or not body_match:
        raise ValueError(f"Expected <head> and <body> in {path}")

    head_inner = head_match.group(1)
    body_inner = body_match.group(1)

    # Remove stylesheet <link> tags from body and emit a cache-busted <link> in <head>
    body_inner = re.sub(
        r'<link\b[^>]*rel="stylesheet"[^>]*>', "", body_inner, flags=re.IGNORECASE
    )
    stylesheet_tag = f'<link rel="stylesheet" href="../assets/style.css?v={style_ver}">'

    # Extract <nav class="top-nav">...</nav> if present in body
    nav_html = ""
    nav_match = re.search(r'<nav\b[^>]*class="top-nav"[^>]*>.*?</nav>', body_inner, flags=re.DOTALL | re.IGNORECASE)
    if nav_match:
        nav_html = nav_match.group(0)
        body_inner = body_inner[: nav_match.start()] + body_inner[nav_match.end() :]

    # If already wrapped (re-run without recompiling), unwrap main.doc-sheet cleanly
    shell_match = re.search(
        r'<main\b[^>]*class="doc-sheet"[^>]*>(.*?)</main>',
        body_inner,
        flags=re.DOTALL | re.IGNORECASE,
    )
    if shell_match:
        body_inner = shell_match.group(1)

    # Only shift Typst headings if there is no <h1> yet
    has_h1 = bool(re.search(r"<h1\b", body_inner, flags=re.IGNORECASE))
    normalized_body = normalize_fragment(body_inner.strip(), shift_headings=not has_h1)
    normalized_nav = normalize_fragment(nav_html, shift_headings=False) if nav_html else ""

    meta = PAGE_META.get(
        stem,
        {
            "title": f"Juan Pedro Domínguez Berdún — {stem.title()}",
            "description": "AI Infrastructure & MLOps Engineer portfolio document.",
        },
    )

    # Strip previously injected meta/favicon/theme tags to stay idempotent
    head_clean = re.sub(r'<meta\b[^>]*name="description"[^>]*>', "", head_inner, flags=re.IGNORECASE)
    head_clean = re.sub(r'<meta\b[^>]*property="og:[^"]+"[^>]*>', "", head_clean, flags=re.IGNORECASE)
    head_clean = re.sub(r'<meta\b[^>]*name="color-scheme"[^>]*>', "", head_clean, flags=re.IGNORECASE)
    head_clean = re.sub(r'<link\b[^>]*rel="icon"[^>]*>', "", head_clean, flags=re.IGNORECASE)
    head_clean = re.sub(r'<link\b[^>]*rel="preconnect"[^>]*>', "", head_clean, flags=re.IGNORECASE)
    head_clean = re.sub(r'<link\b[^>]*rel="stylesheet"[^>]*>', "", head_clean, flags=re.IGNORECASE)
    head_clean = re.sub(r"<script>.*?</script>", "", head_clean, flags=re.DOTALL | re.IGNORECASE)

    desc_esc = html.escape(meta["description"], quote=True)
    title_esc = html.escape(meta["title"], quote=True)

    injected_head = (
        f'<meta name="description" content="{desc_esc}">'
        f'<meta property="og:title" content="{title_esc}">'
        f'<meta property="og:description" content="{desc_esc}">'
        '<meta property="og:type" content="website">'
        '<meta name="color-scheme" content="light dark">'
        f"{GOOGLE_FONTS_HTML}"
        f'<link rel="icon" type="image/svg+xml" href="{FAVICON_HREF}">'
        f"{HEAD_THEME_SCRIPT}"
        f"{stylesheet_tag}"
    )

    footer_html = build_footer(stem)
    final_html = (
        "<!DOCTYPE html>\n"
        '<html lang="en">\n'
        f"<head>{head_clean.strip()}{injected_head}</head>\n"
        "<body>\n"
        '<div class="page-shell">\n'
        f"{normalized_nav}\n"
        f'<main class="doc-sheet">{normalized_body}</main>\n'
        f"{footer_html}\n"
        "</div>\n"
        f"{BODY_THEME_SCRIPT}\n"
        "</body>\n"
        "</html>\n"
    )
    path.write_text(final_html, encoding="utf-8")


def update_index_cache_buster(style_ver: str) -> None:
    index_path = ROOT / "index.html"
    if not index_path.exists():
        return
    content = index_path.read_text(encoding="utf-8")
    updated = re.sub(
        r'href="assets/style\.css(?:\?v=[a-f0-9]+)?"',
        f'href="assets/style.css?v={style_ver}"',
        content,
    )
    if ANIM_PATH.exists():
        anim_ver = hashlib.sha256(ANIM_PATH.read_bytes()).hexdigest()[:8]
        updated = re.sub(
            r'src="assets/anim\.js(?:\?v=[a-f0-9]+)?"',
            f'src="assets/anim.js?v={anim_ver}"',
            updated,
        )
    if updated != content:
        index_path.write_text(updated, encoding="utf-8")
        print(f"Updated cache-buster in index.html (?v={style_ver})")


def main() -> int:
    html_files = sorted(HTML_DIR.glob("*.html"))
    if not html_files:
        print(f"No HTML files found in {HTML_DIR}", file=sys.stderr)
        return 1
    style_ver = get_style_version()
    for html_file in html_files:
        postprocess_file(html_file, style_ver)
        print(f"Post-processed {html_file.relative_to(ROOT)} (?v={style_ver})")
    update_index_cache_buster(style_ver)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
