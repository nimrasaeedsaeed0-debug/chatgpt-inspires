import { NextRequest } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import * as pdfjs from 'pdfjs-dist/legacy/build/pdf.mjs';
import * as XLSX from 'xlsx';
import { Attachment } from '../../../lib/types';

export const runtime = 'nodejs';

const MAX_FILES = 8;
const MAX_FILE_SIZE = 15 * 1024 * 1024;
const MAX_IMAGE_SIZE = 6 * 1024 * 1024;
const CHUNK_SIZE = 3500;
const CHUNK_OVERLAP = 350;

const TEXT_EXTENSIONS = new Set([
  '.txt',
  '.md',
  '.markdown',
  '.json',
  '.js',
  '.jsx',
  '.ts',
  '.tsx',
  '.css',
  '.scss',
  '.html',
  '.xml',
  '.csv',
  '.yaml',
  '.yml',
  '.py',
  '.php',
  '.rb',
  '.go',
  '.rs',
  '.java',
  '.c',
  '.cpp',
  '.h',
  '.sql',
  '.log',
]);

const IMAGE_TYPES = new Set(['image/png', 'image/jpeg', 'image/jpg', 'image/webp']);

export async function POST(req: NextRequest) {
  try {
    const formData = await req.formData();
    const files = formData.getAll('files').filter((item): item is File => item instanceof File);

    if (files.length === 0) return jsonError('No files were uploaded.', 400);
    if (files.length > MAX_FILES) return jsonError(`Upload up to ${MAX_FILES} files at a time.`, 400);

    const processed: Attachment[] = [];

    for (const file of files) {
      try {
        processed.push(await processFile(file));
      } catch (error: any) {
        processed.push({
          id: crypto.randomUUID(),
          name: sanitizeFileName(file.name || 'upload'),
          size: file.size,
          type: file.type || inferMimeFromName(file.name || 'upload'),
          mimeType: file.type || inferMimeFromName(file.name || 'upload'),
          status: 'error',
          error: error?.message || 'This file could not be processed.',
        });
      }
    }

    return Response.json({ attachments: processed });
  } catch {
    return jsonError('Unable to process uploaded files.', 500);
  }
}

async function processFile(file: File): Promise<Attachment> {
  const name = sanitizeFileName(file.name || 'upload');
  const mimeType = file.type || inferMimeFromName(name);
  const sizeLimit = IMAGE_TYPES.has(mimeType) ? MAX_IMAGE_SIZE : MAX_FILE_SIZE;

  if (file.size > sizeLimit) {
    throw new Error(`${name} is too large. Maximum size is ${formatBytes(sizeLimit)}.`);
  }

  if (!isAllowedFile(name, mimeType)) {
    throw new Error(`${name} is not a supported file type.`);
  }

  const arrayBuffer = await file.arrayBuffer();
  const buffer = Buffer.from(arrayBuffer);
  const base: Attachment = {
    id: crypto.randomUUID(),
    name,
    size: file.size,
    type: mimeType,
    mimeType,
    status: 'ready',
  };

  const storagePath = await storeInSupabase(name, mimeType, buffer);
  if (storagePath) base.storagePath = storagePath;

  if (IMAGE_TYPES.has(mimeType)) {
    base.imageDataUrl = `data:${mimeType};base64,${buffer.toString('base64')}`;
    base.previewUrl = base.imageDataUrl;
    return base;
  }

  const extracted = await extractText(name, mimeType, buffer);
  const normalized = normalizeExtractedText(extracted.text);

  return {
    ...base,
    extractedText: normalized.slice(0, 24000),
    chunks: chunkText(normalized),
    pageCount: extracted.pageCount,
    sheetNames: extracted.sheetNames,
  };
}

async function extractText(name: string, mimeType: string, buffer: Buffer) {
  const extension = extensionOf(name);

  if (mimeType === 'application/pdf' || extension === '.pdf') {
    const document = await pdfjs.getDocument({
      data: new Uint8Array(buffer),
      worker: null as never,
      isEvalSupported: false,
      useWorkerFetch: false,
    }).promise;

    try {
      const pages: string[] = [];
      for (let pageNumber = 1; pageNumber <= document.numPages; pageNumber += 1) {
        const page = await document.getPage(pageNumber);
        const content = await page.getTextContent();
        const text = content.items
          .map((item) => ('str' in item ? item.str : ''))
          .join(' ')
          .trim();
        pages.push(`Page ${pageNumber}\n${text}`.trim());
        page.cleanup();
      }

      return {
        text: pages.join('\n\n'),
        pageCount: document.numPages,
      };
    } finally {
      await document.destroy();
    }
  }

  if (
    mimeType === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' ||
    extension === '.docx'
  ) {
    const mammoth = await import('mammoth');
    const result = await mammoth.extractRawText({ buffer });
    return { text: result.value || '' };
  }

  if (
    mimeType === 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' ||
    mimeType === 'application/vnd.ms-excel' ||
    extension === '.xlsx' ||
    extension === '.xls' ||
    extension === '.csv'
  ) {
    const workbook = XLSX.read(buffer, { type: 'buffer' });
    const sections = workbook.SheetNames.map((sheetName) => {
      const csv = XLSX.utils.sheet_to_csv(workbook.Sheets[sheetName], { blankrows: false });
      return `Sheet: ${sheetName}\n${csv}`;
    });

    return {
      text: sections.join('\n\n---\n\n'),
      sheetNames: workbook.SheetNames,
    };
  }

  return { text: buffer.toString('utf8') };
}

async function storeInSupabase(name: string, mimeType: string, buffer: Buffer) {
  const url = process.env.SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const bucket = process.env.SUPABASE_STORAGE_BUCKET || 'cothink-uploads';

  if (!url || !serviceKey) return undefined;

  try {
    const supabase = createClient(url, serviceKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
    const path = `${new Date().toISOString().slice(0, 10)}/${crypto.randomUUID()}-${name}`;
    const { error } = await supabase.storage.from(bucket).upload(path, buffer, {
      contentType: mimeType,
      upsert: false,
    });

    if (error) return undefined;
    return `${bucket}/${path}`;
  } catch {
    return undefined;
  }
}

function chunkText(text: string) {
  const chunks: string[] = [];
  let index = 0;

  while (index < text.length && chunks.length < 24) {
    chunks.push(text.slice(index, index + CHUNK_SIZE));
    index += CHUNK_SIZE - CHUNK_OVERLAP;
  }

  return chunks;
}

function normalizeExtractedText(text: string) {
  return text
    .replace(/\r\n/g, '\n')
    .replace(/\u0000/g, '')
    .replace(/[ \t]+\n/g, '\n')
    .replace(/\n{4,}/g, '\n\n\n')
    .trim();
}

function isAllowedFile(name: string, mimeType: string) {
  const extension = extensionOf(name);

  return (
    IMAGE_TYPES.has(mimeType) ||
    TEXT_EXTENSIONS.has(extension) ||
    extension === '.xlsx' ||
    extension === '.xls' ||
    extension === '.docx' ||
    extension === '.pdf' ||
    mimeType === 'application/pdf' ||
    mimeType === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' ||
    mimeType === 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' ||
    mimeType === 'application/vnd.ms-excel'
  );
}

function inferMimeFromName(name: string) {
  const extension = extensionOf(name);
  if (extension === '.pdf') return 'application/pdf';
  if (extension === '.docx') return 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
  if (extension === '.xlsx') return 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
  if (extension === '.xls') return 'application/vnd.ms-excel';
  if (extension === '.csv') return 'text/csv';
  if (extension === '.png') return 'image/png';
  if (extension === '.jpg' || extension === '.jpeg') return 'image/jpeg';
  if (extension === '.webp') return 'image/webp';
  return 'text/plain';
}

function extensionOf(name: string) {
  const dot = name.lastIndexOf('.');
  return dot >= 0 ? name.slice(dot).toLowerCase() : '';
}

function sanitizeFileName(name: string) {
  const clean = name.replace(/[/\\?%*:|"<>]/g, '-').replace(/\s+/g, ' ').trim();
  return clean.slice(0, 120) || 'upload';
}

function formatBytes(bytes: number) {
  const units = ['B', 'KB', 'MB'];
  const index = Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), units.length - 1);
  return `${(bytes / 1024 ** index).toFixed(index === 0 ? 0 : 1)} ${units[index]}`;
}

function jsonError(error: string, status: number) {
  return new Response(JSON.stringify({ error }), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}
