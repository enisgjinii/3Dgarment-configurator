#!/usr/bin/env bash
# Organize markdown and pdf files into specific folders under the repo
# - Moves tracked .md files (except README.md) into docs/markdown/ preserving relative structure
# - Keeps root README.md where it is and copies it to docs/markdown/README.md
# - Moves tracked .pdf files into pdfs/ preserving relative paths

set -euo pipefail

ROOT=$(pwd)
TARGET_MD_DIR="$ROOT/docs/markdown"
TARGET_PDF_DIR="$ROOT/pdfs"

mkdir -p "$TARGET_MD_DIR"
mkdir -p "$TARGET_PDF_DIR"

echo "Collecting tracked markdown files..."
mdfiles=$(git ls-files -- "*.md" )

if [ -z "$mdfiles" ]; then
  echo "No tracked markdown files found."
  exit 0
fi

echo "Will move markdown files into $TARGET_MD_DIR"

while IFS= read -r file; do
  # Skip files under node_modules, .next, pdfs, .git, and target dir
  case "$file" in
    node_modules/*|.next/*|pdfs/*|.git/*|docs/markdown/*) continue ;;
  esac

  # Don't move the root README.md; instead copy it into docs/markdown
  if [ "$file" = "README.md" ]; then
    echo "Copying $file -> $TARGET_MD_DIR/$file"
    mkdir -p "$(dirname "$TARGET_MD_DIR/$file")"
    # Use cp so that README remains at root
    cp -p "$file" "$TARGET_MD_DIR/$file"
    git add "$TARGET_MD_DIR/$file"
    continue
  fi

  dest="$TARGET_MD_DIR/$file"
  echo "Moving $file -> $dest"
  mkdir -p "$(dirname "$dest")"
  git mv "$file" "$dest"
done <<< "$mdfiles"

echo "Collecting tracked PDF files..."
pdffiles=$(git ls-files -- "*.pdf" )
if [ -z "$pdffiles" ]; then
  echo "No tracked PDF files found."
else
  echo "Will move PDF files into $TARGET_PDF_DIR"
  while IFS= read -r file; do
    case "$file" in
      node_modules/*|.next/*|pdfs/*|.git/*) continue ;;
    esac
    dest="$TARGET_PDF_DIR/$file"
    echo "Moving $file -> $dest"
    mkdir -p "$(dirname "$dest")"
    git mv "$file" "$dest"
  done <<< "$pdffiles"
fi

echo "Done. Run 'git status' to review, then 'git commit -m \"chore(docs): organize markdown and pdf files into docs/markdown and pdfs/\"' to save changes." 

exit 0
