# AI Chat Fallback

The Mutual NDA chat uses OpenRouter when `OPENROUTER_API_KEY` is set. If the key is not set, `POST /api/chat` uses a deterministic local fallback instead of making a network request.

## How to use

Leave `OPENROUTER_API_KEY` empty or unset:

```bash
export OPENROUTER_API_KEY=
```

Then run the app normally. The chat remains available and updates the same `form_data` shape used by the live preview and PDF export.

## What it supports

The fallback uses simple rules to extract common Mutual NDA fields from the latest user message:

- party company names, including `party 1: COMPANY A`
- effective date, including `YYYY-MM-DD`
- purpose
- governing law and jurisdiction
- basic MNDA and confidentiality term choices
- explicit modifications

It also computes `missing_fields` and asks the next fixed follow-up question.

## Limits

The fallback is for local development, tests, demos, and environments without secrets. It is not a full AI replacement. It parses only simple phrases and does not infer complex legal intent. Set `OPENROUTER_API_KEY` for model-backed extraction and follow-up questions.
