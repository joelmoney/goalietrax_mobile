import { readFileSync } from 'fs';
import { join } from 'path';

export async function GET(request: Request) {
  try {
    const filePath = join(process.cwd(), 'goalietrax-app.zip');
    const fileBuffer = readFileSync(filePath);

    return new Response(fileBuffer, {
      headers: {
        'Content-Type': 'application/zip',
        'Content-Disposition': 'attachment; filename="goalietrax-app.zip"',
        'Content-Length': fileBuffer.length.toString(),
      },
    });
  } catch (error) {
    return new Response('File not found', { status: 404 });
  }
}
