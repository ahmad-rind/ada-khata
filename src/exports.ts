// On-device export generation (offline) + Android share sheet.
import * as FileSystem from 'expo-file-system/legacy';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import * as XLSX from 'xlsx';
import { karachiToday } from './domain';
import { toCsv, type Report } from './report';
import { t, type Lang } from './i18n';

export type ExportFormat = 'pdf' | 'xlsx' | 'csv';
const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!));

function reportHtml(lang: Lang, r: Report): string {
  const rtl = lang === 'ur';
  const rows = r.rows.length
    ? r.rows.map((row) => `<tr>${row.map((c) => `<td>${esc(String(c))}</td>`).join('')}</tr>`).join('')
    : `<tr><td colspan="${r.headers.length}">${esc(t(lang, 'noRecords'))}</td></tr>`;
  return `<html dir="${rtl ? 'rtl' : 'ltr'}"><head><meta charset="utf-8"><style>
    body{font-family:sans-serif;color:#172820;padding:24px} h1{color:#086143;font-size:22px;margin:0}
    .sub{color:#69766E;margin:4px 0 16px} table{width:100%;border-collapse:collapse;font-size:12px}
    th{background:#E1EFE7;text-align:start;padding:8px} td{padding:7px 8px;border-bottom:1px solid #E7E1D6}
    .totals{margin-top:16px;font-size:14px} .totals div{display:flex;justify-content:space-between;padding:4px 0}
    .foot{margin-top:24px;color:#89938B;font-size:11px}</style></head><body>
    <h1>Ada Khata — ${esc(r.title)}</h1><div class="sub">${esc(r.subtitle)}</div>
    <table><tr>${r.headers.map((h) => `<th>${esc(h)}</th>`).join('')}</tr>${rows}</table>
    <div class="totals">${r.totals.map(([k, v]) => `<div><span>${esc(k)}</span><b>${esc(v)}</b></div>`).join('')}</div>
    <div class="foot">${esc(t(lang, 'generatedOn'))}: ${karachiToday()}</div></body></html>`;
}

async function shareFile(uri: string, mime: string) {
  if (await Sharing.isAvailableAsync()) await Sharing.shareAsync(uri, { mimeType: mime });
}

export async function exportReport(lang: Lang, report: Report, format: ExportFormat, baseName: string) {
  const name = `AdaKhata_${baseName}_${karachiToday()}`;
  if (format === 'pdf') {
    const { uri } = await Print.printToFileAsync({ html: reportHtml(lang, report) });
    const dest = `${FileSystem.cacheDirectory}${name}.pdf`;
    await FileSystem.copyAsync({ from: uri, to: dest });
    await shareFile(dest, 'application/pdf');
    return dest;
  }
  if (format === 'csv') {
    const dest = `${FileSystem.cacheDirectory}${name}.csv`;
    await FileSystem.writeAsStringAsync(dest, toCsv(report), { encoding: FileSystem.EncodingType.UTF8 });
    await shareFile(dest, 'text/csv');
    return dest;
  }
  const wb = XLSX.utils.book_new();
  const ws = XLSX.utils.aoa_to_sheet([[report.title], [report.subtitle], report.headers,
    ...(report.rows.length ? report.rows : [[t(lang, 'noRecords')]]), [],
    ...report.totals.map(([k, v]) => [k, v])]);
  ws['!cols'] = report.headers.map(() => ({ wch: 18 }));
  ws['!freeze'] = { xSplit: 0, ySplit: 3 };
  XLSX.utils.book_append_sheet(wb, ws, 'Report');
  const dest = `${FileSystem.cacheDirectory}${name}.xlsx`;
  await FileSystem.writeAsStringAsync(dest, XLSX.write(wb, { type: 'base64', bookType: 'xlsx' }),
    { encoding: FileSystem.EncodingType.Base64 });
  await shareFile(dest, 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
  return dest;
}

export async function exportBackupFiles(backupJson: string, sheets: Record<string, (string | number)[][]>) {
  const stamp = karachiToday();
  const wb = XLSX.utils.book_new();
  for (const [name, rows] of Object.entries(sheets)) {
    const ws = XLSX.utils.aoa_to_sheet(rows);
    ws['!cols'] = (rows[0] ?? []).map(() => ({ wch: 18 }));
    XLSX.utils.book_append_sheet(wb, ws, name.slice(0, 31));
  }
  const xlsxDest = `${FileSystem.cacheDirectory}AdaKhata_Backup_${stamp}.xlsx`;
  await FileSystem.writeAsStringAsync(xlsxDest, XLSX.write(wb, { type: 'base64', bookType: 'xlsx' }),
    { encoding: FileSystem.EncodingType.Base64 });
  const jsonDest = `${FileSystem.cacheDirectory}AdaKhata_Backup_${stamp}.json`;
  await FileSystem.writeAsStringAsync(jsonDest, backupJson, { encoding: FileSystem.EncodingType.UTF8 });
  await shareFile(jsonDest, 'application/json');
  await shareFile(xlsxDest, 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
  return { xlsxDest, jsonDest };
}
