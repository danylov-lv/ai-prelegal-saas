---
name: verify
description: Runtime verification recipe for the Prelegal single-container FastAPI + static Next.js app
---

# Prelegal Runtime Verification

Use this for product-source changes. Do not use it for docs-only or tests-only changes.

## Build frontend

```bash
cd /d/Work/GroupBWT/Education/AICoder/prelegal/frontend
npm run build
```

## Launch the app locally

The backend serves the built static export when `FRONTEND_DIST` points at `frontend/out`.

```bash
cd /d/Work/GroupBWT/Education/AICoder/prelegal
export OPENROUTER_API_KEY=
export FRONTEND_DIST="$PWD/frontend/out"
cd backend
uv run uvicorn app.main:app --host 127.0.0.1 --port 8765
```

Use another shell to drive the runtime surface.

## Useful probes

Health:

```bash
curl http://127.0.0.1:8765/api/health
```

Fallback chat:

```bash
curl -s http://127.0.0.1:8765/api/chat \
  -H 'Content-Type: application/json' \
  -d '{"messages":[{"role":"user","content":"Party 1 company is Acme Inc, Party 2 company is Beta LLC."}],"form_data":{"purpose":"Evaluating whether to enter into a business relationship with the other party.","effectiveDate":"","mndaTermType":"expires","mndaTermYears":1,"confidentialityTermType":"years","confidentialityTermYears":1,"governingLaw":"Delaware","jurisdiction":"courts located in Wilmington, Delaware","modifications":"","parties":[{"companyName":"","signatoryName":"","title":"","noticeAddress":""},{"companyName":"","signatoryName":"","title":"","noticeAddress":""}]}}'
```

Frontend asset sanity check:

```bash
curl -s http://127.0.0.1:8765/ > /tmp/prelegal-index.html
# Fetch the page bundle listed in the HTML and check for the changed UI strings.
```

## Notes

- The fake login guard means the root HTML may not contain page text directly; page text is usually in served Next.js chunks.
- Keep API routes under `/api` because FastAPI mounts static files at `/` last.
