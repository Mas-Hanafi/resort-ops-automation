import type { IncomingMessage, ServerResponse } from 'node:http';
import { DummyDataSource } from '../src/data/dummy.js';
import { formatReport } from '../src/format.js';
import { computeReport } from '../src/metrics.js';

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

export default async function handler(req: IncomingMessage, res: ServerResponse): Promise<void> {
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('X-Content-Type-Options', 'nosniff');

  if (req.method !== 'GET') {
    res.statusCode = 405;
    res.end(JSON.stringify({ ok: false, error: 'Method not allowed' }));
    return;
  }

  const parsedUrl = new URL(req.url ?? '/api/report', 'http://localhost');
  const rawDate = (parsedUrl.searchParams.get('date') ?? '').trim();
  const rawProp = (parsedUrl.searchParams.get('property') ?? 'Villa Senja').trim().slice(0, 60) || 'Villa Senja';

  let now = new Date();
  if (rawDate) {
    if (!DATE_RE.test(rawDate)) {
      res.statusCode = 400;
      res.end(JSON.stringify({ ok: false, error: 'Format tanggal harus YYYY-MM-DD' }));
      return;
    }
    const candidate = new Date(`${rawDate}T00:00:00Z`);
    if (Number.isNaN(candidate.getTime())) {
      res.statusCode = 400;
      res.end(JSON.stringify({ ok: false, error: 'Tanggal tidak valid' }));
      return;
    }
    // 07:00 WIB = 00:00 UTC on that date
    now = candidate;
  }

  const source = new DummyDataSource(now);
  const [bookings, roomCount] = await Promise.all([source.getBookings(), source.getRoomCount()]);
  const report = computeReport(bookings, roomCount, now);
  const formattedText = formatReport(report, rawProp);

  res.statusCode = 200;
  res.end(
    JSON.stringify({
      ok: true,
      mode: 'demo-dry-run',
      propertyName: rawProp,
      report,
      formattedText,
      bookingCount: bookings.length,
      sampleBookings: bookings.slice(0, 8),
    }),
  );
}
