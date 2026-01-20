// scripts/convert_md_to_pdf.js
// Converts all .md files in the repository to PDFs, preserving directory structure

const { mdToPdf } = require('md-to-pdf');
const path = require('path');
const fs = require('fs/promises');
const glob = require('tiny-glob');

async function ensureDir(dir) {
  try {
    await fs.mkdir(dir, { recursive: true });
  } catch (e) {
    // ignore
  }
}

async function convertAll() {
  const cwd = process.cwd();
  // Only convert files we intentionally store under docs/markdown
  const patterns = 'docs/markdown/**/*.md';
  const exclude = [
    '**/node_modules/**',
    '**/.git/**',
    '**/pdfs/**',
    '**/.next/**',
    '**/.pnpm/**',
    '**/.github/**',
    '**/dist/**',
    '**/out/**',
  ];

  console.log('Searching for .md files...');
  // tiny-glob supports ignoring with options
  const files = await glob(patterns, { cwd, filesOnly: true, ignore: exclude });

  if (!files || files.length === 0) {
    console.log('No markdown files found.');
    return;
  }

  const outRoot = path.join(cwd, 'pdfs');
  await ensureDir(outRoot);

  console.log(`Found ${files.length} markdown files. Converting to ${outRoot}...`);

  for (const relativePath of files.sort()) {
    const inputPath = path.join(cwd, relativePath);

    // Build the output path: pdfs/<relativePath-without-extension>.pdf
    const outRelative = relativePath.replace(/\.md$/i, '.pdf');
    const outFull = path.join(outRoot, outRelative);

    // Ensure directory exists
    const outDir = path.dirname(outFull);
    await ensureDir(outDir);

    try {
      console.log(`Converting: ${relativePath} -> ${path.relative(cwd, outFull)}`);
      await mdToPdf({ path: inputPath }, { dest: outFull });
    } catch (err) {
      // Improve error reporting to assist debugging.
      const message =
        err && (err.message || err.toString()) ? err.message || err.toString() : String(err);
      console.error(`Failed to convert ${relativePath}: ${message}`);
      // Also write a tiny error file so that users can know which files failed when
      // scanning the pdf output directory.
      try {
        const errPath = outFull + '.error.txt';
        await fs.writeFile(errPath, `Error converting ${relativePath}: ${message}\n`);
      } catch (writeErr) {
        // ignore write failures
      }
    }
  }

  console.log('Conversion finished. PDFs are in: pdfs/');
}

convertAll().catch((e) => {
  console.error('Fatal error while converting:', e);
  process.exit(1);
});
