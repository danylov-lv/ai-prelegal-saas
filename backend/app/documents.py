"""Document registry: parse catalog.json + templates into a generic model.

Each template is parsed once (at first access, cached) into:
- a field schema (the fillable `<span class="X_link">Token</span>` placeholders), and
- a normalized block list (ordered list items / paragraphs with inline runs).

Both the live HTML preview and the PDF export iterate over the same block
structure, so the frontend never parses markdown.
"""

from __future__ import annotations

import json
import re
from dataclasses import dataclass, field as dc_field
from functools import lru_cache

from . import config

# `<span class="X_link">` placeholder classes -> field group.
FIELD_CLASSES = {
    "coverpage_link": "coverpage",
    "keyterms_link": "keyterms",
    "orderform_link": "orderform",
    "sow_link": "sow",
}
# `<span class="header_N">` classes -> block style.
HEADER_CLASSES = {"header_2": "header2", "header_3": "header3"}

# Labels that identify a signing party, used to build the signature block.
ROLE_LABELS = {
    "provider", "customer", "company", "partner", "vendor", "client",
}

# Catalog entries that are sub-parts of another document, not standalone docs.
SKIP_FILENAMES = {"mutual-nda-coverpage.md"}

# All templates are Common Paper standard agreements, free to use under CC BY 4.0
# (see templates/LICENSE-CC-BY-4.0.txt). Shown as a footer on every document.
ATTRIBUTION = (
    "Based on a Common Paper standard agreement, free to use under CC BY 4.0 "
    "(https://creativecommons.org/licenses/by/4.0/)."
)

# Shown prominently in the preview and the exported PDF so every generated
# document is clearly marked as a draft pending legal review.
DISCLAIMER = (
    "DRAFT - This document was generated from a standard template and is "
    "provided for informational purposes only. It is a draft and must be "
    "reviewed by a qualified legal professional before use. It does not "
    "constitute legal advice."
)

# Extra fields not derivable from a template's spans. The Mutual NDA standard
# terms reference cover-page values via spans but do not name the parties, so
# add two party fields to keep its signature block meaningful.
EXTRA_FIELDS: dict[str, list[tuple[str, str, str]]] = {
    "mutual-nda": [
        ("party.party_1", "Party 1", "party"),
        ("party.party_2", "Party 2", "party"),
    ],
}

_SPAN_RE = re.compile(r"<span([^>]*)>(.*?)</span>", re.DOTALL)
_CLASS_RE = re.compile(r'class="([^"]*)"')
_LIST_RE = re.compile(r"^(\s*)([0-9]+\.|[a-zA-Z]+\.)\s+(.*)$")
_BOLD_RE = re.compile(r"\*\*(.+?)\*\*")
_LINK_RE = re.compile(r"\[([^\]]+)\]\([^)]*\)")


@dataclass
class Field:
    key: str
    label: str
    group: str
    required: bool = True


@dataclass
class Run:
    kind: str  # "text" | "field"
    text: str = ""
    field_key: str = ""
    label: str = ""
    bold: bool = False
    possessive: bool = False


@dataclass
class Block:
    depth: int
    marker: str
    style: str  # "para" | "header2" | "header3"
    runs: list[Run]


@dataclass
class DocumentDef:
    slug: str
    name: str
    description: str
    filename: str
    title: str
    fields: list[Field] = dc_field(default_factory=list)
    blocks: list[Block] = dc_field(default_factory=list)
    signatories: list[Field] = dc_field(default_factory=list)


def _clean_label(inner: str) -> str:
    inner = _LINK_RE.sub(r"\1", inner)
    return inner.replace("**", "").strip()


def _slugify(label: str) -> str:
    return re.sub(r"[^a-z0-9]+", "_", label.lower()).strip("_")


def _strip_possessive(label: str) -> tuple[str, bool]:
    for suffix in ("’s", "'s"):
        if label.endswith(suffix):
            return label[: -len(suffix)], True
    return label, False


def _text_runs(text: str) -> list[Run]:
    """Split a literal segment into runs, honoring **bold** and [links](url)."""
    text = _LINK_RE.sub(r"\1", text)
    if not text:
        return []
    runs: list[Run] = []
    pos = 0
    for match in _BOLD_RE.finditer(text):
        if match.start() > pos:
            runs.append(Run("text", text=text[pos : match.start()]))
        runs.append(Run("text", text=match.group(1), bold=True))
        pos = match.end()
    if pos < len(text):
        runs.append(Run("text", text=text[pos:]))
    return runs


def _parse_runs(text: str, fields: dict[str, Field]) -> tuple[str, list[Run]]:
    """Parse one line's content into a block style + inline runs.

    Registers any field placeholders into `fields` (deduped by key).
    """
    style = "para"
    runs: list[Run] = []
    pos = 0
    for match in _SPAN_RE.finditer(text):
        runs.extend(_text_runs(text[pos : match.start()]))
        attrs, inner = match.group(1), match.group(2)
        class_match = _CLASS_RE.search(attrs)
        classes = class_match.group(1).split() if class_match else []
        field_class = next((c for c in classes if c in FIELD_CLASSES), None)
        header_class = next((c for c in classes if c in HEADER_CLASSES), None)
        if field_class:
            base_label, possessive = _strip_possessive(_clean_label(inner))
            group = FIELD_CLASSES[field_class]
            key = f"{group}.{_slugify(base_label)}"
            fields.setdefault(key, Field(key=key, label=base_label, group=group))
            runs.append(
                Run(
                    kind="field",
                    field_key=key,
                    label=base_label,
                    possessive=possessive,
                )
            )
        elif header_class:
            style = header_class and HEADER_CLASSES[header_class]
            runs.append(Run("text", text=_clean_label(inner), bold=True))
        else:
            runs.extend(_text_runs(inner))
        pos = match.end()
    runs.extend(_text_runs(text[pos:]))
    return style, runs


def _parse_template(text: str) -> tuple[str, list[Field], list[Block]]:
    title = ""
    blocks: list[Block] = []
    fields: dict[str, Field] = {}
    for line in text.split("\n"):
        if not line.strip():
            continue
        if line.startswith("# "):
            title = line[2:].strip()
            continue
        match = _LIST_RE.match(line)
        if match:
            indent, marker, remainder = match.groups()
            depth = len(indent) // 4
        else:
            marker, depth, remainder = "", 0, line.strip()
        style, runs = _parse_runs(remainder, fields)
        blocks.append(Block(depth=depth, marker=marker, style=style, runs=runs))
    return title, list(fields.values()), blocks


@dataclass
class Registry:
    docs: dict[str, DocumentDef]
    catalog: list[dict]

    def get(self, slug: str | None) -> DocumentDef | None:
        return self.docs.get(slug) if slug else None

    def evaluate(
        self, document_type: str | None, form_data: dict
    ) -> tuple[list[str], bool]:
        """Return (missing_field_keys, is_complete) for the active document."""
        doc = self.get(document_type)
        if doc is None:
            return [], False
        missing = [
            f.key
            for f in doc.fields
            if f.required and not str(form_data.get(f.key, "")).strip()
        ]
        return missing, not missing

    def clean_form_data(self, document_type: str | None, form_data: dict) -> dict:
        """Drop keys that are not fields of the active document."""
        doc = self.get(document_type)
        if doc is None:
            return {}
        valid = {f.key for f in doc.fields}
        return {
            k: str(v)
            for k, v in form_data.items()
            if k in valid and v is not None
        }

    def render(self, document_type: str, form_data: dict) -> dict:
        doc = self.get(document_type)
        if doc is None:
            raise KeyError(f"Unknown document type: {document_type}")
        sections = [_render_block(b, form_data) for b in doc.blocks]
        return {
            "title": doc.title,
            "cover": _build_cover(doc, form_data),
            "sections": sections,
            "attribution": ATTRIBUTION,
            "disclaimer": DISCLAIMER,
        }


def _render_block(block: Block, form_data: dict) -> dict:
    runs = []
    for run in block.runs:
        if run.kind == "field":
            value = str(form_data.get(run.field_key, "")).strip()
            if value:
                if run.possessive:
                    value = f"{value}'s"
                runs.append({"text": value, "empty": False, "bold": run.bold})
            else:
                runs.append({"text": run.label, "empty": True, "bold": run.bold})
        else:
            runs.append({"text": run.text, "empty": False, "bold": run.bold})
    return {
        "depth": block.depth,
        "marker": block.marker,
        "style": block.style,
        "runs": runs,
    }


def _build_cover(doc: DocumentDef, form_data: dict) -> dict:
    groups: dict[str, list[dict]] = {}
    for field in doc.fields:
        groups.setdefault(field.group, []).append(
            {
                "label": field.label,
                "value": str(form_data.get(field.key, "")).strip(),
            }
        )
    signatories = [
        {"label": f.label, "value": str(form_data.get(f.key, "")).strip()}
        for f in doc.signatories
    ]
    return {"groups": groups, "signatories": signatories}


@lru_cache(maxsize=1)
def get_registry() -> Registry:
    catalog = json.loads(config.CATALOG_PATH.read_text(encoding="utf-8"))
    docs: dict[str, DocumentDef] = {}
    catalog_out: list[dict] = []
    for entry in catalog:
        filename = entry["filename"]
        if filename in SKIP_FILENAMES:
            continue
        slug = filename[:-3] if filename.endswith(".md") else filename
        text = (config.TEMPLATES_DIR / filename).read_text(encoding="utf-8")
        title, fields, blocks = _parse_template(text)

        known = {f.key for f in fields}
        for key, label, group in EXTRA_FIELDS.get(slug, []):
            if key not in known:
                fields.append(Field(key=key, label=label, group=group))

        signatories = [
            f
            for f in fields
            if f.group == "party" or f.label.lower() in ROLE_LABELS
        ]
        docs[slug] = DocumentDef(
            slug=slug,
            name=entry["name"],
            description=entry["description"],
            filename=filename,
            title=title or entry["name"],
            fields=fields,
            blocks=blocks,
            signatories=signatories,
        )
        catalog_out.append(
            {
                "slug": slug,
                "name": entry["name"],
                "description": entry["description"],
            }
        )
    return Registry(docs=docs, catalog=catalog_out)
