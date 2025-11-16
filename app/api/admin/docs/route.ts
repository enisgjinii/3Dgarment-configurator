import fs from 'fs';
import path from 'path';
import { NextResponse } from 'next/server';

export async function GET(request: Request) {
  // Read docs directory
  const docsPath = path.join(process.cwd(), 'docs');
  try {
    const files = fs.readdirSync(docsPath).filter((f) => f.endsWith('.md'));
    const url = new URL(request.url);
    const fileQuery = url.searchParams.get('file');
    if (fileQuery) {
      const safeFile = files.find((f) => f === fileQuery);
      if (!safeFile) return NextResponse.json({ content: '', filename: fileQuery });
      const p = path.join(docsPath, safeFile);
      const raw = fs.readFileSync(p, 'utf-8');
      return NextResponse.json({ content: raw, filename: safeFile });
    }
    const docs = files.map((file) => {
      const p = path.join(docsPath, file);
      const raw = fs.readFileSync(p, 'utf-8');
      return {
        filename: file,
        title: file.replace(/[-_]/g, ' ').replace(/\.md$/i, ''),
        excerpt: raw.slice(0, 400),
      };
    });
    return NextResponse.json({ docs });
  } catch (err) {
    // eslint-disable-next-line no-console
    console.warn('Docs route error', err);
    return NextResponse.json({ docs: [] });
  }
}
