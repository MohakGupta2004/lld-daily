import { mkdir, readFile, writeFile } from 'fs/promises';
import path from 'path';

// Voice teach-backs are saved as files on this computer. No cloud.
const SAFE_ID = /^[a-zA-Z0-9_-]+$/;

function recordingsDir(): string {
  const base = process.env.LLD_DATA_DIR || path.join(process.cwd(), '.data');
  return path.join(base, 'recordings');
}

export async function POST(request: Request) {
  const id = new URL(request.url).searchParams.get('id') || '';
  if (!SAFE_ID.test(id)) return Response.json({ error: 'bad id' }, { status: 400 });
  const bytes = Buffer.from(await request.arrayBuffer());
  await mkdir(recordingsDir(), { recursive: true });
  await writeFile(path.join(recordingsDir(), id + '.webm'), bytes);
  return Response.json({ ok: true });
}

export async function GET(request: Request) {
  const id = new URL(request.url).searchParams.get('id') || '';
  if (!SAFE_ID.test(id)) return new Response('bad id', { status: 400 });
  try {
    const bytes = await readFile(path.join(recordingsDir(), id + '.webm'));
    return new Response(bytes, { headers: { 'Content-Type': 'audio/webm' } });
  } catch (e) {
    return new Response('not found', { status: 404 });
  }
}
