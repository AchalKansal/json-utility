# JSON Formatter

A React-based JSON formatter and explorer with formatting, minification, key filtering, tree view, and more.

## Features

- **Format / Pretty Print** – Beautify JSON with configurable indent (1, 2, or 4 spaces)
- **Minify** – Compress JSON to a single line
- **Filter by Key** – Filter or highlight JSON keys (e.g., filter `a` highlights `"a": {"b":"123"}`)
- **Tree View** – Toggle to view JSON in an expandable/collapsible tree
- **Object Count** – Shows number of objects, arrays, keys, primitives, and byte size
- **Copy** – Copy formatted output to clipboard
- **Download** – Download JSON as a file
- **Sample** – Load sample JSON
- **Clear** – Reset input and output

## Run

```bash
npm install
npm run dev
```

## Build

```bash
npm run build
```

## Tech Stack

- React 19 + Vite 7
- No external UI or JSON libraries
