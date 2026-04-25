import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { parseT212Csv } from '@/lib/trading212/csv-parser';
import type { ImportRow, ImportPreview } from '@/lib/trading212/types';

export async function POST(request: NextRequest) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const formData = await request.formData();
    const file = formData.get('file') as File | null;

    if (!file) {
      return NextResponse.json({ error: 'No file provided' }, { status: 400 });
    }

    if (!file.name.endsWith('.csv')) {
      return NextResponse.json({ error: 'Only CSV files are supported' }, { status: 400 });
    }

    const csvText = await file.text();
    const parsed = parseT212Csv(csvText, file.name);

    if (parsed.type === 'unknown') {
      return NextResponse.json(
        { error: 'Could not detect Trading 212 CSV format', details: parsed.errors },
        { status: 400 },
      );
    }

    // Build preview rows
    const rows: ImportRow[] = parsed.records.map((record, idx) => ({
      id: `row-${idx}`,
      original: record,
      status: 'new' as const,
      included: true,
    }));

    const preview: ImportPreview = {
      type: parsed.type,
      rows,
      fileName: file.name,
    };

    return NextResponse.json(preview);
  } catch {
    return NextResponse.json({ error: 'Failed to process CSV file' }, { status: 500 });
  }
}
