# Converting Markdown (.md) files to PDF

This repository provides two ways to convert all `.md` files into PDFs while preserving directory structure:

1. Recommended (Node-based): Uses `md-to-pdf` and `tiny-glob`.
   - Install dependencies (uses pnpm, but npm/yarn are supported):

```bash
pnpm install
```

   - Run the conversion script:

```bash
pnpm run convert-md-to-pdf
```

   - The generated PDFs will be in the `pdfs/` directory, preserving relative paths.

2. Fallback (pandoc): If you don't have Node or `md-to-pdf`, the `convert_md_to_pdf.sh` script will fall back to `pandoc`.
   - Install pandoc (and a TeX engine for advanced features):

```bash
# macOS (e.g., via Homebrew)
brew install pandoc
# Recommended LaTeX (TinyTeX or MacTeX):
# brew install --cask mactex
```

   - Run the script:

```bash
./convert_md_to_pdf.sh
```

Notes:
- Files in `node_modules`, `.git`, `.next`, and generated `pdfs/` folders are excluded from conversion.
- If you need style control, you can customize the Node script to provide CSS or other md-to-pdf options.
