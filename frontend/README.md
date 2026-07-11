# Prelegal Frontend

Mutual NDA Creator — веб-приложение для создания и скачивания Mutual Non-Disclosure Agreement.

## Tech Stack

- Next.js 15 (App Router)
- React 19
- TypeScript
- Tailwind CSS v4
- @react-pdf/renderer v4 (PDF generation)

## Getting Started

```bash
cd frontend
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Scripts

| Command      | Description            |
|--------------|------------------------|
| `npm run dev`   | Start dev server       |
| `npm run build` | Build for production   |
| `npm run start` | Start production server |
| `npm run lint`  | Run ESLint             |

## Notes

- All NDA generation happens client-side — no backend required.
- The legal text is taken verbatim from [Common Paper Mutual NDA v1.0](https://commonpaper.com/standards/mutual-nda/1.0/), used under CC BY 4.0.
