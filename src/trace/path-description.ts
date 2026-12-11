import { Location, Terminal, TracePath } from './network-graph';

const placeName = (l: Location | null): string => {
  if (!l) return 'lokasi tidak diketahui';
  return l.type === 'CLOSURE' ? (l.code ?? l.name) : l.name;
};

const terminalFallback: Record<string, string> = {
  OPEN_END: 'core belum disambung',
  LOOP: 'jalur kembali ke core yang sudah dilewati',
  INCONSISTENT: 'data jaringan tidak konsisten',
  MAX_HOPS: 'penelusuran dihentikan karena terlalu panjang',
};

function startLine(t: Terminal): string {
  if (t.type === 'SITE') return `Mulai di ${placeName(t.location)}`;
  return `Sisi awal terputus: ${t.message ?? terminalFallback[t.type]}`;
}

function endLine(t: Terminal): string {
  if (t.type === 'SITE') return `Berakhir di ${placeName(t.location)}`;
  return `Jalur terputus: ${t.message ?? terminalFallback[t.type]}`;
}

const endName = (t: Terminal): string =>
  t.type === 'SITE' ? placeName(t.location) : `(terputus di ${placeName(t.location)})`;

/**
 * Mengubah hasil penelusuran jadi teks yang mudah dibaca user:
 * - headline: ringkasan satu baris untuk daftar hasil
 * - steps: langkah demi langkah dari titik awal sampai akhir
 */
export function describePath(path: TracePath): { headline: string; steps: string[] } {
  const steps: string[] = [startLine(path.start)];

  for (const hop of path.hops) {
    if (hop.viaSplice) {
      const s = hop.viaSplice;
      steps.push(
        `Sambungan di ${placeName(s.closure)} · ${s.spliceType} · tray ${s.trayNo ?? '-'} · loss ${s.lossDb == null ? 'belum diisi' : `${s.lossDb} dB`}`,
      );
    }
    const status = hop.core.status === 'USED' ? '' : ` [${hop.core.status}]`;
    steps.push(
      `Kabel ${hop.cable.code} · tube ${hop.tube.number} (${hop.tube.color}) · core ${hop.core.number} (${hop.core.color})${status} · ${placeName(hop.from)} → ${placeName(hop.to)}`,
    );
  }
  steps.push(endLine(path.end));

  const s = path.summary;
  const parts = [`${endName(path.start)} → ${endName(path.end)}`, s.cables.join(', ')];
  if (s.spliceCount > 0) {
    parts.push(`${s.spliceCount} sambungan`);
  }
  parts.push(`${s.totalLengthM} m${s.lengthComplete ? '' : ' (panjang belum lengkap)'}`);
  if (s.spliceCount > 0) {
    parts.push(`loss ${s.totalLossDb} dB${s.lossComplete ? '' : ' (belum lengkap)'}`);
  }

  return { headline: parts.join(' | '), steps };
}