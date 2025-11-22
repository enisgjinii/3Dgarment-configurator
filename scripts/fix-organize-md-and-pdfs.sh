#!/usr/bin/env bash
# Fixes unintended nesting after previous organize script runs
# - Flattens `docs/markdown/docs/markdown/...` to `docs/markdown/...`
# - Moves PDFs outside `pdfs/` into `pdfs/` (preserving relative path)
# - Removes `pdfs/**/*.pdf.error.txt` files created during failed conversions
# - Removes `pdfs/node_modules` if present (we don't track node_modules docs as repo content)

set -euo pipefail

ROOT=$(pwd)
TARGET_MD_DIR="$ROOT/docs/markdown"
TARGET_PDF_DIR="$ROOT/pdfs"

echo "Starting cleanup run..."

if [ ! -d "$TARGET_MD_DIR" ]; then
  echo "Target docs directory not found: $TARGET_MD_DIR" >&2
  exit 1
fi

echo "Fixing nested docs paths under $TARGET_MD_DIR..."
# Find paths which contain the accidental nested prefix 'docs/markdown/docs/markdown/'
nested_prefix="docs/markdown/docs/markdown/"
find "$TARGET_MD_DIR" -type f -path "${TARGET_MD_DIR}/docs/markdown/*" -print0 | while IFS= read -r -d $'\0' f; do
  # Compute relative path after the nested prefix
  rel=${f#${TARGET_MD_DIR}/docs/markdown/}
  dest="$TARGET_MD_DIR/$rel"
  echo "Moving (flatten): $f -> $dest"
  mkdir -p "$(dirname "$dest")"
  git mv -f "$f" "$dest" || true
done

echo "Moving any md files still in other places into $TARGET_MD_DIR (preserving structure, skip README.md)..."
git ls-files -- "*.md" | while IFS= read -r file; do
  case "$file" in
    README.md|node_modules/*|.next/*|pdfs/*|.git/*) continue ;;
  esac
  # Already under docs/markdown? skip
  case "$file" in
    docs/markdown/*) continue ;;
  esac
  dest="$TARGET_MD_DIR/$file"
  echo "Moving: $file -> $dest"
  mkdir -p "$(dirname "$dest")"
  git mv -f "$file" "$dest" || true
done

echo "Moving PDF files into pdfs/ (preserve relative paths)..."
mkdir -p "$TARGET_PDF_DIR"
git ls-files -- "*.pdf" | while IFS= read -r file; do
  case "$file" in
    pdfs/*|node_modules/*|.next/*|.git/*) continue ;;
  esac
  dest="$TARGET_PDF_DIR/$file"
  echo "Moving: $file -> $dest"
  mkdir -p "$(dirname "$dest")"
  git mv -f "$file" "$dest" || true
done

echo "Removing pdf error files and pdfs/node_modules/..."
find "$TARGET_PDF_DIR" -name "*.pdf.error.txt" -print0 | xargs -0 -r git rm -f || true
if [ -d "$TARGET_PDF_DIR/node_modules" ]; then
  git rm -rf "$TARGET_PDF_DIR/node_modules" || true
fi

echo "Ensure file system tidy: remove empty directories created accidentally under docs..."
# Remove possible accidental nested directories with no content
find "${TARGET_MD_DIR}/docs" -type d -empty -print0 | xargs -0 -r rmdir || true
find "${TARGET_MD_DIR}/markdown" -type d -empty -print0 | xargs -0 -r rmdir || true

echo "Done. Run 'git status' to review, then commit changes." 

exit 0
