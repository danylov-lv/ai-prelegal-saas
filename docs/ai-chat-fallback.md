# AI Chat Fallback

The document chat uses OpenRouter when `OPENROUTER_API_KEY` is set. If the key is not set, `POST /api/chat` uses a deterministic local fallback instead of making a network request.

## How to use

Leave `OPENROUTER_API_KEY` empty or unset:

```bash
export OPENROUTER_API_KEY=
```

Then run the app normally. The chat remains available and updates the same generic `form_data` shape (a flat map of field key to string value) used by the live preview and PDF export.

## What it supports

The fallback is document-agnostic and works for every document type in `catalog.json`:

- Before a document type is selected, it asks the user to pick one (the catalog picker is the primary selection path without a key).
- Once a document type is set, it fills fields one at a time: the user's latest message is stored as the answer to the next still-missing field, then it asks for the following missing field.
- It computes `missing_fields` and `is_complete` from the document's field registry (`app/documents.py`).

Unlike the model-backed path, the fallback performs no smart extraction; it records each raw answer against the next required field.

## Limits

The fallback is for local development, tests, demos, and environments without secrets. It is not a full AI replacement: it does not detect the document type from free text, handle unsupported-document requests, or infer legal intent. Set `OPENROUTER_API_KEY` for model-backed field extraction, document-type detection, and closest-alternative suggestions.
