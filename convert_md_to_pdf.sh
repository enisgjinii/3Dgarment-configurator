#!/bin/bash
# Converts all .md to PDFs
# Preferred method: use the Node script (md-to-pdf). If Node not available, fall back to pandoc.

set -uo pipefail

if command -v node >/dev/null 2>&1; then
    # Only use Node-based converter if md-to-pdf is installed in node_modules
    if node -e "require.resolve('md-to-pdf')" >/dev/null 2>&1; then
        echo "Running Node-based md-to-pdf converter (preferred)."
        if command -v pnpm >/dev/null 2>&1; then
            pnpm run convert-md-to-pdf
        else
            npm run convert-md-to-pdf
        fi
        exit 0
    else
        echo "Node is available but 'md-to-pdf' is not installed. Attempting to install dev dependencies..."
        # Try to run package manager to install dev dependencies so the script can run.
        if command -v pnpm >/dev/null 2>&1; then
            echo "Running 'pnpm install' (this may take a while)..."
            pnpm install || true
        elif command -v npm >/dev/null 2>&1; then
            echo "Running 'npm install' (this may take a while)..."
            npm install || true
        fi
        # Try again to resolve md-to-pdf
        if node -e "require.resolve('md-to-pdf')" >/dev/null 2>&1; then
            echo "md-to-pdf was installed; running Node-based converter."
            if command -v pnpm >/dev/null 2>&1; then
                pnpm run convert-md-to-pdf
            else
                npm run convert-md-to-pdf
            fi
            exit 0
        else
            echo "md-to-pdf still not available; falling back to pandoc."
        fi
    fi
fi

if ! command -v pandoc >/dev/null 2>&1; then
    echo "pandoc not found; please install pandoc or node/npm/pnpm and run 'pnpm run convert-md-to-pdf'"
    exit 1
fi

    echo "No Node converter available; falling back to pandoc (requires LaTeX)."

echo "Using doc folder: docs/markdown"
if command -v git >/dev/null 2>&1; then
    md_files=$(git ls-files -- "docs/markdown/**/*.md")
else
    md_files=$(find docs/markdown -name "*.md")
fi

while IFS= read -r file; do
    # Output all PDFs into pdfs/ preserving relative directory structure
    rel="${file#docs/markdown/}"
    out="${TARGET_PDF_DIR}/${rel%.md}.pdf"
    echo "Converting: $file -> $out"
    mkdir -p "$(dirname "$out")"
    # Use xelatex which handles unicode and emoji better than pdflatex
    if ! pandoc "$file" --pdf-engine=xelatex -o "$out"; then
        echo "Error producing PDF for $file (pandoc). Continuing with next file."
    fi
done < <(printf "%s\0" "$md_files")

echo "Conversion finished."