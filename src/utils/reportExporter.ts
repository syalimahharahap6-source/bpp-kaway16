import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import {
  AlignmentType,
  BorderStyle,
  convertMillimetersToTwip,
  Document,
  ImageRun,
  Packer,
  PageBreak,
  Paragraph,
  Table,
  TableCell,
  TableRow,
  TextRun,
  WidthType,
} from 'docx';
import {
  DokumentasiFoto,
  KegiatanPenyuluhan,
  KelompokTani,
  LaporanProfilPenyuluh,
} from '../types';
import { formatNipDisplay, formatTanggalIndonesia } from '../data/mockWireframeData';
import { dataUrlToUint8Array, getImageDimensions } from './imageCompressor';
import { renderKementanLogoPngDataUrl } from '../components/KementanLogo';
import {
  buildActivityReportSections,
  getUnmatchedPeriodPhotos,
} from './reportContentHelper';

export interface LaporanExportPayload {
  bulanUpperLabel: string;
  tahunLabel: string;
  periodeLabel: string;
  profil: LaporanProfilPenyuluh;
  kegiatanList: KegiatanPenyuluhan[];
  kelompokList: KelompokTani[];
  dokumentasiList: DokumentasiFoto[];
}

function buildFileName(periodeLabel: string, ext: 'pdf' | 'docx') {
  const safePeriod = periodeLabel.replace(/\s+/g, '_');
  return `Laporan_Tugas_Fungsi_Penyuluh_BPP_Kaway_XVI_${safePeriod}.${ext}`;
}

export async function exportLaporanPDF(payload: LaporanExportPayload): Promise<void> {
  const {
    bulanUpperLabel,
    tahunLabel,
    periodeLabel,
    profil,
    kegiatanList,
    kelompokList,
    dokumentasiList,
  } = payload;

  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  });

  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const marginX = 22;
  const contentWidth = pageWidth - marginX * 2;
  const logoDataUrl =
    profil.logoDataUrl && profil.logoDataUrl.startsWith('data:image/')
      ? profil.logoDataUrl
      : await renderKementanLogoPngDataUrl(340);

  // =====================================================
  // HALAMAN 1: SAMPUL RESMI (COVER PAGE BPPSDMP)
  // =====================================================
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(14);
  doc.setTextColor(15, 23, 42);
  doc.text(`LAPORAN PELAKSANAAN ${bulanUpperLabel}`, pageWidth / 2, 34, { align: 'center' });
  doc.text('TUGAS FUNGSI PENYULUH PERTANIAN', pageWidth / 2, 42, { align: 'center' });

  if (logoDataUrl) {
    const logoDims = await getImageDimensions(logoDataUrl);
    const maxLogoMm = 54;
    let logoW = maxLogoMm;
    let logoH = maxLogoMm;
    if (logoDims.width >= logoDims.height) {
      logoH = Math.max(20, Math.round((logoDims.height / logoDims.width) * maxLogoMm));
    } else {
      logoW = Math.max(20, Math.round((logoDims.width / logoDims.height) * maxLogoMm));
    }
    const imgFormat = logoDataUrl.startsWith('data:image/png') ? 'PNG' : 'JPEG';
    doc.addImage(
      logoDataUrl,
      imgFormat,
      (pageWidth - logoW) / 2,
      78 + (maxLogoMm - logoH) / 2,
      logoW,
      logoH,
      undefined,
      'FAST'
    );
  }

  const nipPenyuluhFormatted = formatNipDisplay(profil.nipPenyuluh);
  const nipKoordinatorFormatted = formatNipDisplay(profil.koordinatorNip);

  doc.setFontSize(12);
  doc.text('OLEH', pageWidth / 2, 160, { align: 'center' });
  const namaLines = doc.splitTextToSize(profil.namaPenyuluh.toUpperCase(), contentWidth);
  doc.text(namaLines, pageWidth / 2, 168, { align: 'center' });
  const afterNamaY = 168 + namaLines.length * 6.5;
  doc.text(`NIP ${nipPenyuluhFormatted}`, pageWidth / 2, afterNamaY, { align: 'center' });
  const jabatanLines = doc.splitTextToSize(profil.jabatan.toUpperCase(), contentWidth);
  doc.text(jabatanLines, pageWidth / 2, afterNamaY + 7, { align: 'center' });

  doc.setFontSize(12);
  doc.text(doc.splitTextToSize(profil.instansiPusat.toUpperCase(), contentWidth), pageWidth / 2, 246, {
    align: 'center',
  });
  doc.text(
    doc.splitTextToSize(profil.instansiKementerian.toUpperCase(), contentWidth),
    pageWidth / 2,
    253,
    { align: 'center' }
  );
  doc.text(`TAHUN ${tahunLabel}`, pageWidth / 2, 260, { align: 'center' });

  const activitySections = kegiatanList.map((item) =>
    buildActivityReportSections(item, kelompokList, profil, dokumentasiList)
  );
  const unmatchedDocs = getUnmatchedPeriodPhotos(dokumentasiList, activitySections);

  const ensureSpace = (cursorY: number, needed: number): number => {
    if (cursorY + needed > pageHeight - 20) {
      doc.addPage();
      return 24;
    }
    return cursorY;
  };

  const drawCenteredHeading = (title: string, cursorY: number, fontSize = 11.5): number => {
    const y = ensureSpace(cursorY, 16);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(fontSize);
    doc.setTextColor(15, 23, 42);
    const lines = doc.splitTextToSize(title, contentWidth);
    doc.text(lines, pageWidth / 2, y, { align: 'center' });
    return y + lines.length * 5.5 + 4;
  };

  const drawSubHeading = (title: string, cursorY: number): number => {
    const y = ensureSpace(cursorY, 12);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10.5);
    doc.setTextColor(15, 23, 42);
    doc.text(title, marginX, y);
    return y + 6.5;
  };

  const drawBodyParagraph = (
    text: string,
    cursorY: number,
    options?: { indentMm?: number; spacingAfter?: number }
  ): number => {
    const indent = options?.indentMm ?? 0;
    const spacingAfter = options?.spacingAfter ?? 3.5;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10.5);
    doc.setTextColor(15, 23, 42);
    const lines = doc.splitTextToSize(text, contentWidth - indent);
    let y = cursorY;
    for (const line of lines) {
      y = ensureSpace(y, 6);
      doc.text(line, marginX + indent, y);
      y += 5.3;
    }
    return y + spacingAfter;
  };

  // =====================================================
  // SETIAP KEGIATAN DISEMINASI PADA PERIODE TERPILIH
  // =====================================================
  for (const sec of activitySections) {
    // 1. Halaman Identitas Kegiatan & Pengesahan
    doc.addPage();
    let y = 26;
    y = drawCenteredHeading('KEGIATAN DISEMINASI MATERI, INOVASI DAN INFORMASI PERTANIAN', y, 11.5);
    y += 2;

    autoTable(doc, {
      startY: y,
      margin: { left: marginX, right: marginX },
      theme: 'grid',
      body: [
        ['1', '', 'Penyuluh Pertanian', '', ''],
        ['', 'a', 'Nama/NIP', ':', `${profil.namaPenyuluh} / ${nipPenyuluhFormatted}`],
        ['', 'b', 'Pangkat/Gol', ':', profil.pangkatGol],
        ['', 'c', 'Jabatan', ':', profil.jabatan],
        ['2', '', 'Dasar Pelaksanaan', ':', profil.dasarPelaksanaan],
        ['3', '', 'Materi Diseminasi', ':', sec.materiJudul],
        ['4', '', 'Pelaksanaan Kegiatan', '', ''],
        ['', 'a', 'Waktu Pelaksanaan', ':', sec.waktuPelaksanaanLengkap],
        ['', 'b', 'Tempat/Lokasi', ':', sec.tempatLokasiLengkap],
        ['', 'c', 'Metode', ':', sec.kegiatan.jenisKegiatan],
        ['', 'd', 'Peserta', ':', `${sec.kegiatan.jumlahPeserta} Orang`],
        ['5', '', 'Hasil Kegiatan', ':', 'Terlampir'],
      ],
      styles: {
        font: 'helvetica',
        fontSize: 9.5,
        cellPadding: 2.2,
        textColor: [15, 23, 42],
        lineColor: [71, 85, 105],
        lineWidth: 0.25,
        valign: 'middle',
      },
      columnStyles: {
        0: { cellWidth: 9, halign: 'center' },
        1: { cellWidth: 9, halign: 'center' },
        2: { cellWidth: 44 },
        3: { cellWidth: 6, halign: 'center' },
        4: { cellWidth: 'auto' },
      },
      didDrawPage: (data) => {
        if (data.cursor) y = data.cursor.y;
      },
    });

    y = ensureSpace(y + 14, 42);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10);
    doc.text('Mengetahui', marginX + 8, y);
    doc.text(`Koordinator ${profil.unitKerja}`, marginX + 8, y + 5.5);
    doc.text(profil.koordinatorNama, marginX + 8, y + 28);
    doc.text(`NIP ${nipKoordinatorFormatted}`, marginX + 8, y + 33.5);

    const rightSigX = pageWidth - marginX - 62;
    doc.text(sec.bulanTahunLabel, rightSigX, y);
    doc.text('Penyuluh Pertanian', rightSigX, y + 5.5);
    doc.text(profil.namaPenyuluh, rightSigX, y + 28);
    doc.text(`NIP ${nipPenyuluhFormatted}`, rightSigX, y + 33.5);

    // 2. KATA PENGANTAR
    doc.addPage();
    y = 28;
    y = drawCenteredHeading('KATA PENGANTAR', y, 11.5);
    y = drawBodyParagraph(sec.kataPengantar, y + 2, { indentMm: 8 });

    // 3. PENDAHULUAN
    doc.addPage();
    y = 28;
    y = drawCenteredHeading('PENDAHULUAN', y, 11.5);
    y = drawSubHeading('Latar Belakang', y + 2);
    for (const para of sec.latarBelakangParagraf) {
      y = drawBodyParagraph(para, y, { indentMm: 8 });
    }
    y = drawSubHeading('Tujuan', y + 4);
    sec.tujuanList.forEach((t, idx) => {
      y = drawBodyParagraph(`${idx + 1}. ${t}`, y, { indentMm: 4, spacingAfter: 1.5 });
    });

    // 4. MATERI DISEMINASI INFORMASI PERTANIAN
    doc.addPage();
    y = 28;
    y = drawCenteredHeading('MATERI DISEMINASI INFORMASI PERTANIAN', y, 11.5);
    y = drawSubHeading(sec.materiJudul, y + 2);
    for (const para of sec.materiParagraf) {
      y = drawBodyParagraph(para, y, { indentMm: 8 });
    }

    // 5. PELAKSANAAN KEGIATAN & HASIL KEGIATAN
    doc.addPage();
    y = 28;
    y = drawCenteredHeading('PELAKSANAAN KEGIATAN', y, 11.5);
    y = drawSubHeading('Waktu dan Tempat', y + 2);
    for (const para of sec.pelaksanaanWaktuTempat) {
      y = drawBodyParagraph(para, y, { indentMm: 8 });
    }
    y = drawSubHeading('Sasaran dan Jumlah Peserta', y + 3);
    for (const para of sec.pelaksanaanSasaranPeserta) {
      y = drawBodyParagraph(para, y, { indentMm: 8 });
    }
    y = drawSubHeading('Metoda dan Media', y + 3);
    for (const para of sec.pelaksanaanMetodaMedia) {
      y = drawBodyParagraph(para, y, { indentMm: 8 });
    }

    y = drawCenteredHeading('HASIL KEGIATAN', y + 8, 11.5);
    y = drawBodyParagraph(sec.hasilParagraf, y + 2, { indentMm: 8 });

    // 6. LAMPIRAN 1: SINOPSIS
    doc.addPage();
    y = 28;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10.5);
    doc.text('LAMPIRAN', marginX, y);
    y += 6;
    doc.text('1. Media Penyuluhan', marginX, y);
    y += 7;
    y = drawCenteredHeading('SINOPSIS', y, 11.5);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10.5);
    const titleLines = doc.splitTextToSize(`Judul : ${sec.materiJudul}`, contentWidth);
    doc.text(titleLines, marginX, y);
    y += titleLines.length * 5.2 + 4;

    y = drawSubHeading('Bagian Awal', y);
    y = drawBodyParagraph(sec.sinopsisBagianAwal, y, { indentMm: 8 });

    y = drawSubHeading('Bagian Utama', y + 2);
    for (const para of sec.sinopsisBagianUtama) {
      y = drawBodyParagraph(para, y, { indentMm: 8 });
    }

    y = drawSubHeading('Bagian Akhir', y + 2);
    y = drawBodyParagraph(sec.sinopsisBagianAkhir, y, { indentMm: 8 });

    y = ensureSpace(y + 6, 36);
    const sinSigX = pageWidth - marginX - 55;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10);
    doc.text(`${profil.tempatSinopsis}, ${sec.tahunLabel}`, sinSigX, y);
    doc.text('Penyusun Sinopsis', sinSigX, y + 5.2);
    doc.setFont('helvetica', 'bold');
    doc.text(profil.namaPenyuluh.toUpperCase(), sinSigX, y + 26);

    // 7. LAMPIRAN 2: FOTO KEGIATAN
    if (sec.attachedPhotos.length > 0) {
      doc.addPage();
      y = 28;
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(10.5);
      doc.text('2. Dokumentasi / FOTO KEGIATAN', marginX, y);
      y += 8;

      for (const dok of sec.attachedPhotos) {
        const dims = await getImageDimensions(dok.fotoDataUrl);
        const maxPhotoW = Math.min(contentWidth, 152);
        const maxPhotoH = 96;
        let drawW = maxPhotoW;
        let drawH = (dims.height / Math.max(1, dims.width)) * drawW;
        if (drawH > maxPhotoH) {
          drawH = maxPhotoH;
          drawW = (dims.width / Math.max(1, dims.height)) * drawH;
        }
        const photoFormat = dok.fotoDataUrl.startsWith('data:image/png') ? 'PNG' : 'JPEG';

        y = ensureSpace(y, drawH + 26);
        try {
          doc.addImage(
            dok.fotoDataUrl,
            photoFormat,
            marginX + (contentWidth - drawW) / 2,
            y,
            drawW,
            drawH,
            undefined,
            'FAST'
          );
          y += drawH + 5;
        } catch {
          y = drawBodyParagraph('[Lampiran foto tidak dapat dirender]', y);
        }

        doc.setFont('helvetica', 'bold');
        doc.setFontSize(9.5);
        doc.text(
          `${formatTanggalIndonesia(dok.tanggal)} — ${dok.judulKegiatan}`,
          marginX,
          y
        );
        y += 5;
        y = drawBodyParagraph(dok.keterangan, y, { spacingAfter: 8 });
      }
    }
  }

  // Dokumentasi foto tambahan dalam periode yang belum terkait tanggal kegiatan tertentu
  if (unmatchedDocs.length > 0) {
    doc.addPage();
    let y = 28;
    y = drawCenteredHeading(
      `LAMPIRAN DOKUMENTASI FOTO KEGIATAN (${periodeLabel.toUpperCase()})`,
      y,
      11.5
    );
    y += 4;

    for (const dok of unmatchedDocs) {
      const dims = await getImageDimensions(dok.fotoDataUrl);
      const maxPhotoW = Math.min(contentWidth, 152);
      const maxPhotoH = 96;
      let drawW = maxPhotoW;
      let drawH = (dims.height / Math.max(1, dims.width)) * drawW;
      if (drawH > maxPhotoH) {
        drawH = maxPhotoH;
        drawW = (dims.width / Math.max(1, dims.height)) * drawH;
      }
      const photoFormat = dok.fotoDataUrl.startsWith('data:image/png') ? 'PNG' : 'JPEG';

      y = ensureSpace(y, drawH + 26);
      try {
        doc.addImage(
          dok.fotoDataUrl,
          photoFormat,
          marginX + (contentWidth - drawW) / 2,
          y,
          drawW,
          drawH,
          undefined,
          'FAST'
        );
        y += drawH + 5;
      } catch {
        y = drawBodyParagraph('[Lampiran foto tidak dapat dirender]', y);
      }

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(9.5);
      doc.text(`${formatTanggalIndonesia(dok.tanggal)} — ${dok.judulKegiatan}`, marginX, y);
      y += 5;
      y = drawBodyParagraph(dok.keterangan, y, { spacingAfter: 8 });
    }
  }

  doc.save(buildFileName(periodeLabel, 'pdf'));
}

export async function exportLaporanDOCX(payload: LaporanExportPayload): Promise<void> {
  const {
    bulanUpperLabel,
    tahunLabel,
    periodeLabel,
    profil,
    kegiatanList,
    kelompokList,
    dokumentasiList,
  } = payload;

  const cellBorder = {
    style: BorderStyle.SINGLE,
    size: 4,
    color: '334155',
  };
  const tableBorders = {
    top: cellBorder,
    bottom: cellBorder,
    left: cellBorder,
    right: cellBorder,
    insideHorizontal: cellBorder,
    insideVertical: cellBorder,
  };
  const noBorder = { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' };
  const invisibleBorders = {
    top: noBorder,
    bottom: noBorder,
    left: noBorder,
    right: noBorder,
    insideHorizontal: noBorder,
    insideVertical: noBorder,
  };

  const logoDataUrl =
    profil.logoDataUrl && profil.logoDataUrl.startsWith('data:image/')
      ? profil.logoDataUrl
      : await renderKementanLogoPngDataUrl(340);
  const logoBytes = logoDataUrl ? dataUrlToUint8Array(logoDataUrl) : null;
  const logoDims = logoDataUrl ? await getImageDimensions(logoDataUrl) : { width: 170, height: 170 };
  const docxLogoMax = 170;
  const docxLogoW =
    logoDims.width >= logoDims.height
      ? docxLogoMax
      : Math.max(60, Math.round((logoDims.width / logoDims.height) * docxLogoMax));
  const docxLogoH =
    logoDims.height >= logoDims.width
      ? docxLogoMax
      : Math.max(60, Math.round((logoDims.height / logoDims.width) * docxLogoMax));
  const docxLogoType = logoDataUrl.startsWith('data:image/png') ? 'png' : 'jpg';
  const nipPenyuluhFormatted = formatNipDisplay(profil.nipPenyuluh);
  const nipKoordinatorFormatted = formatNipDisplay(profil.koordinatorNip);

  const children: (Paragraph | Table)[] = [];

  // =====================================================
  // HALAMAN 1: SAMPUL RESMI (COVER PAGE BPPSDMP)
  // =====================================================
  children.push(
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { before: 400, after: 80 },
      children: [
        new TextRun({
          text: `LAPORAN PELAKSANAAN ${bulanUpperLabel}`,
          bold: true,
          size: 28,
          font: 'Times New Roman',
        }),
      ],
    }),
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { after: 1400 },
      children: [
        new TextRun({
          text: 'TUGAS FUNGSI PENYULUH PERTANIAN',
          bold: true,
          size: 28,
          font: 'Times New Roman',
        }),
      ],
    })
  );

  if (logoBytes) {
    children.push(
      new Paragraph({
        alignment: AlignmentType.CENTER,
        spacing: { after: 1400 },
        children: [
          new ImageRun({
            data: logoBytes,
            transformation: { width: docxLogoW, height: docxLogoH },
            type: docxLogoType,
          }),
        ],
      })
    );
  }

  children.push(
    new Paragraph({
      alignment: AlignmentType.CENTER,
      children: [new TextRun({ text: 'OLEH', bold: true, size: 24, font: 'Times New Roman' })],
    }),
    new Paragraph({
      alignment: AlignmentType.CENTER,
      children: [
        new TextRun({
          text: profil.namaPenyuluh.toUpperCase(),
          bold: true,
          size: 24,
          font: 'Times New Roman',
        }),
      ],
    }),
    new Paragraph({
      alignment: AlignmentType.CENTER,
      children: [
        new TextRun({
          text: `NIP ${nipPenyuluhFormatted}`,
          bold: true,
          size: 24,
          font: 'Times New Roman',
        }),
      ],
    }),
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { after: 2200 },
      children: [
        new TextRun({
          text: profil.jabatan.toUpperCase(),
          bold: true,
          size: 24,
          font: 'Times New Roman',
        }),
      ],
    }),
    new Paragraph({
      alignment: AlignmentType.CENTER,
      children: [
        new TextRun({
          text: profil.instansiPusat.toUpperCase(),
          bold: true,
          size: 24,
          font: 'Times New Roman',
        }),
      ],
    }),
    new Paragraph({
      alignment: AlignmentType.CENTER,
      children: [
        new TextRun({
          text: profil.instansiKementerian.toUpperCase(),
          bold: true,
          size: 24,
          font: 'Times New Roman',
        }),
      ],
    }),
    new Paragraph({
      alignment: AlignmentType.CENTER,
      children: [
        new TextRun({
          text: `TAHUN ${tahunLabel}`,
          bold: true,
          size: 24,
          font: 'Times New Roman',
        }),
      ],
    })
  );

  const activitySections = kegiatanList.map((item) =>
    buildActivityReportSections(item, kelompokList, profil, dokumentasiList)
  );
  const unmatchedDocs = getUnmatchedPeriodPhotos(dokumentasiList, activitySections);

  const makeIdentityRow = (
    c1: string,
    c2: string,
    c3: string,
    c4: string,
    c5: string
  ) =>
    new TableRow({
      children: [
        new TableCell({
          width: { size: 6, type: WidthType.PERCENTAGE },
          children: [
            new Paragraph({
              alignment: AlignmentType.CENTER,
              children: [new TextRun({ text: c1, size: 20, font: 'Times New Roman' })],
            }),
          ],
        }),
        new TableCell({
          width: { size: 6, type: WidthType.PERCENTAGE },
          children: [
            new Paragraph({
              alignment: AlignmentType.CENTER,
              children: [new TextRun({ text: c2, size: 20, font: 'Times New Roman' })],
            }),
          ],
        }),
        new TableCell({
          width: { size: 30, type: WidthType.PERCENTAGE },
          children: [
            new Paragraph({
              children: [new TextRun({ text: c3, size: 20, font: 'Times New Roman' })],
            }),
          ],
        }),
        new TableCell({
          width: { size: 4, type: WidthType.PERCENTAGE },
          children: [
            new Paragraph({
              alignment: AlignmentType.CENTER,
              children: [new TextRun({ text: c4, size: 20, font: 'Times New Roman' })],
            }),
          ],
        }),
        new TableCell({
          width: { size: 54, type: WidthType.PERCENTAGE },
          children: [
            new Paragraph({
              children: [new TextRun({ text: c5, size: 20, font: 'Times New Roman' })],
            }),
          ],
        }),
      ],
    });

  for (const sec of activitySections) {
    children.push(new Paragraph({ children: [new PageBreak()] }));

    // 1. Lembar Identitas & Pengesahan
    children.push(
      new Paragraph({
        alignment: AlignmentType.CENTER,
        spacing: { after: 280 },
        children: [
          new TextRun({
            text: 'KEGIATAN DISEMINASI MATERI, INOVASI DAN INFORMASI PERTANIAN',
            bold: true,
            size: 24,
            font: 'Times New Roman',
          }),
        ],
      }),
      new Table({
        width: { size: 100, type: WidthType.PERCENTAGE },
        borders: tableBorders,
        rows: [
          makeIdentityRow('1', '', 'Penyuluh Pertanian', '', ''),
          makeIdentityRow('', 'a', 'Nama/NIP', ':', `${profil.namaPenyuluh} / ${nipPenyuluhFormatted}`),
          makeIdentityRow('', 'b', 'Pangkat/Gol', ':', profil.pangkatGol),
          makeIdentityRow('', 'c', 'Jabatan', ':', profil.jabatan),
          makeIdentityRow('2', '', 'Dasar Pelaksanaan', ':', profil.dasarPelaksanaan),
          makeIdentityRow('3', '', 'Materi Diseminasi', ':', sec.materiJudul),
          makeIdentityRow('4', '', 'Pelaksanaan Kegiatan', '', ''),
          makeIdentityRow('', 'a', 'Waktu Pelaksanaan', ':', sec.waktuPelaksanaanLengkap),
          makeIdentityRow('', 'b', 'Tempat/Lokasi', ':', sec.tempatLokasiLengkap),
          makeIdentityRow('', 'c', 'Metode', ':', sec.kegiatan.jenisKegiatan),
          makeIdentityRow('', 'd', 'Peserta', ':', `${sec.kegiatan.jumlahPeserta} Orang`),
          makeIdentityRow('5', '', 'Hasil Kegiatan', ':', 'Terlampir'),
        ],
      }),
      new Paragraph({ text: '', spacing: { after: 320 } }),
      new Table({
        width: { size: 100, type: WidthType.PERCENTAGE },
        borders: invisibleBorders,
        rows: [
          new TableRow({
            children: [
              new TableCell({
                width: { size: 50, type: WidthType.PERCENTAGE },
                children: [
                  new Paragraph({
                    children: [new TextRun({ text: 'Mengetahui', size: 21, font: 'Times New Roman' })],
                  }),
                  new Paragraph({
                    spacing: { after: 800 },
                    children: [
                      new TextRun({
                        text: `Koordinator ${profil.unitKerja}`,
                        size: 21,
                        font: 'Times New Roman',
                      }),
                    ],
                  }),
                  new Paragraph({
                    children: [
                      new TextRun({
                        text: profil.koordinatorNama,
                        size: 21,
                        font: 'Times New Roman',
                      }),
                    ],
                  }),
                  new Paragraph({
                    children: [
                      new TextRun({
                        text: `NIP ${nipKoordinatorFormatted}`,
                        size: 21,
                        font: 'Times New Roman',
                      }),
                    ],
                  }),
                ],
              }),
              new TableCell({
                width: { size: 50, type: WidthType.PERCENTAGE },
                children: [
                  new Paragraph({
                    children: [
                      new TextRun({
                        text: sec.bulanTahunLabel,
                        size: 21,
                        font: 'Times New Roman',
                      }),
                    ],
                  }),
                  new Paragraph({
                    spacing: { after: 800 },
                    children: [
                      new TextRun({
                        text: 'Penyuluh Pertanian',
                        size: 21,
                        font: 'Times New Roman',
                      }),
                    ],
                  }),
                  new Paragraph({
                    children: [
                      new TextRun({
                        text: profil.namaPenyuluh,
                        size: 21,
                        font: 'Times New Roman',
                      }),
                    ],
                  }),
                  new Paragraph({
                    children: [
                      new TextRun({
                        text: `NIP ${nipPenyuluhFormatted}`,
                        size: 21,
                        font: 'Times New Roman',
                      }),
                    ],
                  }),
                ],
              }),
            ],
          }),
        ],
      })
    );

    // 2. KATA PENGANTAR
    children.push(
      new Paragraph({ children: [new PageBreak()] }),
      new Paragraph({
        alignment: AlignmentType.CENTER,
        spacing: { after: 240 },
        children: [
          new TextRun({ text: 'KATA PENGANTAR', bold: true, size: 24, font: 'Times New Roman' }),
        ],
      }),
      new Paragraph({
        alignment: AlignmentType.JUSTIFIED,
        indent: { firstLine: 420 },
        spacing: { line: 340 },
        children: [
          new TextRun({ text: sec.kataPengantar, size: 22, font: 'Times New Roman' }),
        ],
      })
    );

    // 3. PENDAHULUAN
    children.push(
      new Paragraph({ children: [new PageBreak()] }),
      new Paragraph({
        alignment: AlignmentType.CENTER,
        spacing: { after: 200 },
        children: [
          new TextRun({ text: 'PENDAHULUAN', bold: true, size: 24, font: 'Times New Roman' }),
        ],
      }),
      new Paragraph({
        spacing: { after: 120 },
        children: [
          new TextRun({ text: 'Latar Belakang', bold: true, size: 22, font: 'Times New Roman' }),
        ],
      }),
      ...sec.latarBelakangParagraf.map(
        (para) =>
          new Paragraph({
            alignment: AlignmentType.JUSTIFIED,
            indent: { firstLine: 420 },
            spacing: { line: 320, after: 140 },
            children: [new TextRun({ text: para, size: 22, font: 'Times New Roman' })],
          })
      ),
      new Paragraph({
        spacing: { before: 160, after: 120 },
        children: [new TextRun({ text: 'Tujuan', bold: true, size: 22, font: 'Times New Roman' })],
      }),
      ...sec.tujuanList.map(
        (t, idx) =>
          new Paragraph({
            indent: { left: 260 },
            spacing: { line: 300, after: 60 },
            children: [new TextRun({ text: `${idx + 1}. ${t}`, size: 22, font: 'Times New Roman' })],
          })
      )
    );

    // 4. MATERI DISEMINASI INFORMASI PERTANIAN
    children.push(
      new Paragraph({ children: [new PageBreak()] }),
      new Paragraph({
        alignment: AlignmentType.CENTER,
        spacing: { after: 200 },
        children: [
          new TextRun({
            text: 'MATERI DISEMINASI INFORMASI PERTANIAN',
            bold: true,
            size: 24,
            font: 'Times New Roman',
          }),
        ],
      }),
      new Paragraph({
        spacing: { after: 120 },
        children: [
          new TextRun({ text: sec.materiJudul, bold: true, size: 22, font: 'Times New Roman' }),
        ],
      }),
      ...sec.materiParagraf.map(
        (para) =>
          new Paragraph({
            alignment: AlignmentType.JUSTIFIED,
            indent: { firstLine: 420 },
            spacing: { line: 320, after: 140 },
            children: [new TextRun({ text: para, size: 22, font: 'Times New Roman' })],
          })
      )
    );

    // 5. PELAKSANAAN KEGIATAN & HASIL KEGIATAN
    children.push(
      new Paragraph({ children: [new PageBreak()] }),
      new Paragraph({
        alignment: AlignmentType.CENTER,
        spacing: { after: 200 },
        children: [
          new TextRun({
            text: 'PELAKSANAAN KEGIATAN',
            bold: true,
            size: 24,
            font: 'Times New Roman',
          }),
        ],
      }),
      new Paragraph({
        spacing: { after: 80 },
        children: [
          new TextRun({ text: 'Waktu dan Tempat', bold: true, size: 22, font: 'Times New Roman' }),
        ],
      }),
      ...sec.pelaksanaanWaktuTempat.map(
        (para) =>
          new Paragraph({
            indent: { firstLine: 420 },
            spacing: { line: 320, after: 100 },
            children: [new TextRun({ text: para, size: 22, font: 'Times New Roman' })],
          })
      ),
      new Paragraph({
        spacing: { before: 140, after: 80 },
        children: [
          new TextRun({
            text: 'Sasaran dan Jumlah Peserta',
            bold: true,
            size: 22,
            font: 'Times New Roman',
          }),
        ],
      }),
      ...sec.pelaksanaanSasaranPeserta.map(
        (para) =>
          new Paragraph({
            indent: { firstLine: 420 },
            spacing: { line: 320, after: 100 },
            children: [new TextRun({ text: para, size: 22, font: 'Times New Roman' })],
          })
      ),
      new Paragraph({
        spacing: { before: 140, after: 80 },
        children: [
          new TextRun({
            text: 'Metoda dan Media',
            bold: true,
            size: 22,
            font: 'Times New Roman',
          }),
        ],
      }),
      ...sec.pelaksanaanMetodaMedia.map(
        (para) =>
          new Paragraph({
            indent: { firstLine: 420 },
            spacing: { line: 320, after: 100 },
            children: [new TextRun({ text: para, size: 22, font: 'Times New Roman' })],
          })
      ),
      new Paragraph({
        alignment: AlignmentType.CENTER,
        spacing: { before: 280, after: 140 },
        children: [
          new TextRun({ text: 'HASIL KEGIATAN', bold: true, size: 24, font: 'Times New Roman' }),
        ],
      }),
      new Paragraph({
        alignment: AlignmentType.JUSTIFIED,
        indent: { firstLine: 420 },
        spacing: { line: 320, after: 160 },
        children: [new TextRun({ text: sec.hasilParagraf, size: 22, font: 'Times New Roman' })],
      })
    );

    // 6. LAMPIRAN 1: SINOPSIS
    children.push(
      new Paragraph({ children: [new PageBreak()] }),
      new Paragraph({
        children: [new TextRun({ text: 'LAMPIRAN', bold: true, size: 22, font: 'Times New Roman' })],
      }),
      new Paragraph({
        spacing: { after: 120 },
        children: [
          new TextRun({
            text: '1. Media Penyuluhan',
            bold: true,
            size: 22,
            font: 'Times New Roman',
          }),
        ],
      }),
      new Paragraph({
        alignment: AlignmentType.CENTER,
        spacing: { after: 180 },
        children: [new TextRun({ text: 'SINOPSIS', bold: true, size: 24, font: 'Times New Roman' })],
      }),
      new Paragraph({
        spacing: { after: 140 },
        children: [
          new TextRun({
            text: `Judul : ${sec.materiJudul}`,
            bold: true,
            size: 22,
            font: 'Times New Roman',
          }),
        ],
      }),
      new Paragraph({
        spacing: { after: 80 },
        children: [
          new TextRun({
            text: 'Bagian Awal',
            bold: true,
            underline: {},
            size: 22,
            font: 'Times New Roman',
          }),
        ],
      }),
      new Paragraph({
        alignment: AlignmentType.JUSTIFIED,
        indent: { firstLine: 420 },
        spacing: { line: 320, after: 140 },
        children: [new TextRun({ text: sec.sinopsisBagianAwal, size: 22, font: 'Times New Roman' })],
      }),
      new Paragraph({
        spacing: { after: 80 },
        children: [
          new TextRun({
            text: 'Bagian Utama',
            bold: true,
            underline: {},
            size: 22,
            font: 'Times New Roman',
          }),
        ],
      }),
      ...sec.sinopsisBagianUtama.map(
        (para) =>
          new Paragraph({
            alignment: AlignmentType.JUSTIFIED,
            indent: { firstLine: 420 },
            spacing: { line: 320, after: 120 },
            children: [new TextRun({ text: para, size: 22, font: 'Times New Roman' })],
          })
      ),
      new Paragraph({
        spacing: { after: 80 },
        children: [
          new TextRun({
            text: 'Bagian Akhir',
            bold: true,
            underline: {},
            size: 22,
            font: 'Times New Roman',
          }),
        ],
      }),
      new Paragraph({
        alignment: AlignmentType.JUSTIFIED,
        indent: { firstLine: 420 },
        spacing: { line: 320, after: 280 },
        children: [new TextRun({ text: sec.sinopsisBagianAkhir, size: 22, font: 'Times New Roman' })],
      }),
      new Table({
        width: { size: 100, type: WidthType.PERCENTAGE },
        borders: invisibleBorders,
        rows: [
          new TableRow({
            children: [
              new TableCell({
                width: { size: 58, type: WidthType.PERCENTAGE },
                children: [new Paragraph({ text: '' })],
              }),
              new TableCell({
                width: { size: 42, type: WidthType.PERCENTAGE },
                children: [
                  new Paragraph({
                    children: [
                      new TextRun({
                        text: `${profil.tempatSinopsis}, ${sec.tahunLabel}`,
                        size: 21,
                        font: 'Times New Roman',
                      }),
                    ],
                  }),
                  new Paragraph({
                    spacing: { after: 720 },
                    children: [
                      new TextRun({
                        text: 'Penyusun Sinopsis',
                        size: 21,
                        font: 'Times New Roman',
                      }),
                    ],
                  }),
                  new Paragraph({
                    children: [
                      new TextRun({
                        text: profil.namaPenyuluh.toUpperCase(),
                        bold: true,
                        underline: {},
                        size: 21,
                        font: 'Times New Roman',
                      }),
                    ],
                  }),
                ],
              }),
            ],
          }),
        ],
      })
    );

    // 7. LAMPIRAN 2: FOTO KEGIATAN
    if (sec.attachedPhotos.length > 0) {
      children.push(
        new Paragraph({ children: [new PageBreak()] }),
        new Paragraph({
          spacing: { after: 180 },
          children: [
            new TextRun({
              text: '2. Dokumentasi / FOTO KEGIATAN',
              bold: true,
              size: 22,
              font: 'Times New Roman',
            }),
          ],
        })
      );

      for (const dok of sec.attachedPhotos) {
        const dims = await getImageDimensions(dok.fotoDataUrl);
        const maxWidthPx = 450;
        const maxHeightPx = 330;
        let drawW = maxWidthPx;
        let drawH = Math.round((dims.height / Math.max(1, dims.width)) * drawW);
        if (drawH > maxHeightPx) {
          drawH = maxHeightPx;
          drawW = Math.round((dims.width / Math.max(1, dims.height)) * drawH);
        }
        const imageBytes = dataUrlToUint8Array(dok.fotoDataUrl);
        const photoType = dok.fotoDataUrl.startsWith('data:image/png') ? 'png' : 'jpg';

        children.push(
          new Paragraph({
            alignment: AlignmentType.CENTER,
            spacing: { before: 120, after: 100 },
            children: [
              new ImageRun({
                data: imageBytes,
                transformation: {
                  width: drawW,
                  height: drawH,
                },
                type: photoType,
              }),
            ],
          }),
          new Paragraph({
            children: [
              new TextRun({
                text: `${formatTanggalIndonesia(dok.tanggal)} — ${dok.judulKegiatan}`,
                bold: true,
                size: 20,
                font: 'Times New Roman',
              }),
            ],
          }),
          new Paragraph({
            spacing: { after: 200 },
            children: [
              new TextRun({ text: dok.keterangan, size: 20, font: 'Times New Roman' }),
            ],
          })
        );
      }
    }
  }

  // Dokumentasi foto periode lain yang belum terkait aktivitas spesifik
  if (unmatchedDocs.length > 0) {
    children.push(
      new Paragraph({ children: [new PageBreak()] }),
      new Paragraph({
        alignment: AlignmentType.CENTER,
        spacing: { after: 180 },
        children: [
          new TextRun({
            text: `LAMPIRAN DOKUMENTASI FOTO KEGIATAN (${periodeLabel.toUpperCase()})`,
            bold: true,
            size: 22,
            font: 'Times New Roman',
          }),
        ],
      })
    );

    for (const dok of unmatchedDocs) {
      const dims = await getImageDimensions(dok.fotoDataUrl);
      const maxWidthPx = 450;
      const maxHeightPx = 330;
      let drawW = maxWidthPx;
      let drawH = Math.round((dims.height / Math.max(1, dims.width)) * drawW);
      if (drawH > maxHeightPx) {
        drawH = maxHeightPx;
        drawW = Math.round((dims.width / Math.max(1, dims.height)) * drawH);
      }
      const imageBytes = dataUrlToUint8Array(dok.fotoDataUrl);
      const photoType = dok.fotoDataUrl.startsWith('data:image/png') ? 'png' : 'jpg';

      children.push(
        new Paragraph({
          alignment: AlignmentType.CENTER,
          spacing: { before: 120, after: 100 },
          children: [
            new ImageRun({
              data: imageBytes,
              transformation: {
                width: drawW,
                height: drawH,
              },
              type: photoType,
            }),
          ],
        }),
        new Paragraph({
          children: [
            new TextRun({
              text: `${formatTanggalIndonesia(dok.tanggal)} — ${dok.judulKegiatan}`,
              bold: true,
              size: 20,
              font: 'Times New Roman',
            }),
          ],
        }),
        new Paragraph({
          spacing: { after: 200 },
          children: [new TextRun({ text: dok.keterangan, size: 20, font: 'Times New Roman' })],
        })
      );
    }
  }

  const document = new Document({
    sections: [
      {
        properties: {
          page: {
            size: {
              width: convertMillimetersToTwip(210),
              height: convertMillimetersToTwip(297),
            },
            margin: {
              top: convertMillimetersToTwip(22),
              right: convertMillimetersToTwip(20),
              bottom: convertMillimetersToTwip(22),
              left: convertMillimetersToTwip(25),
            },
          },
        },
        children,
      },
    ],
  });

  const blob = await Packer.toBlob(document);
  const url = URL.createObjectURL(blob);
  const anchor = window.document.createElement('a');
  anchor.href = url;
  anchor.download = buildFileName(periodeLabel, 'docx');
  window.document.body.appendChild(anchor);
  anchor.click();
  window.document.body.removeChild(anchor);
  URL.revokeObjectURL(url);
}
