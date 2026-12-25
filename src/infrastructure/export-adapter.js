// Layer: Infrastructure — Offline PDF (jsPDF/AutoTable) & Excel (SheetJS) Export Adapter
// Depends ONLY on domain/scoring.js and bundled offline libraries (window.jspdf, window.XLSX).

(function (root) {
  'use strict';

  const scoring = root.__hustGpa.domain.scoring;

  function svgToPngDataUrl(svgMarkup, pxWidth, pxHeight) {
    return new Promise((resolve, reject) => {
      try {
        const svgBlob = new Blob([svgMarkup], { type: 'image/svg+xml;charset=utf-8' });
        const blobUrl = URL.createObjectURL(svgBlob);
        const img = new Image();
        img.onload = () => {
          const scale = 2;
          const canvas = document.createElement('canvas');
          canvas.width = pxWidth * scale;
          canvas.height = pxHeight * scale;
          const ctx = canvas.getContext('2d');
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(0, 0, canvas.width, canvas.height);
          ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
          URL.revokeObjectURL(blobUrl);
          resolve(canvas.toDataURL('image/png'));
        };
        img.onerror = (err) => {
          URL.revokeObjectURL(blobUrl);
          reject(err);
        };
        img.src = blobUrl;
      } catch (err) {
        reject(err);
      }
    });
  }

  function createExportAdapter() {
    async function exportToPDF(exportData, renderChartSvg) {
      if (!exportData) {
        throw new Error('Hãy bấm "Tính GPA / CPA" trước khi xuất file.');
      }
      if (!root.jspdf || !root.jspdf.jsPDF) {
        throw new Error('Không tải được thư viện xuất PDF. Hãy kiểm tra lại libs/jspdf.umd.min.js.');
      }

      const { jsPDF } = root.jspdf;
      const doc = new jsPDF({ orientation: 'p', unit: 'pt', format: 'a4' });

      let fontName = 'helvetica';
      if (root.__NOTOSANS_VN_BASE64__) {
        fontName = 'NotoSansVN';
        doc.addFileToVFS('NotoSans-VN.ttf', root.__NOTOSANS_VN_BASE64__);
        doc.addFont('NotoSans-VN.ttf', fontName, 'normal');
        doc.addFont('NotoSans-VN.ttf', fontName, 'bold');
        doc.setFont(fontName, 'normal');
      }

      const pageHeight = doc.internal.pageSize.getHeight();
      const ensureSpace = (y, needed) => {
        if (y + needed > pageHeight - 40) {
          doc.addPage();
          return 40;
        }
        return y;
      };

      doc.setFontSize(16);
      doc.text('Bảng điểm tổng hợp - HUST Study Assistant (v3.0)', 40, 40);

      const { name: studentName, studentId } = exportData.studentInfo || {};
      let offsetY = 0;
      doc.setFontSize(11);
      if (studentName || studentId) {
        doc.text(`Sinh viên: ${studentName || '-'}   |   MSSV: ${studentId || '-'}`, 40, 58);
        offsetY = 14;
      }

      const showScore10 = Boolean(exportData.showScore10);
      const cpaLine = showScore10
        ? `CPA hệ 4: ${exportData.cpa.toFixed(2)}  |  CPA hệ 10: ${exportData.cpa10.toFixed(2)} (tổng ${exportData.totalCredit_CPA} tín chỉ, ${exportData.distinctCourses.length} học phần)`
        : `CPA hệ 4: ${exportData.cpa.toFixed(2)} (tổng ${exportData.totalCredit_CPA} tín chỉ, ${exportData.distinctCourses.length} học phần)`;
      doc.text(cpaLine, 40, 62 + offsetY);
      doc.text(scoring.note(exportData.cpa), 40, 78 + offsetY);

      const gpaHead = showScore10
        ? ['Học kỳ', 'GPA hệ 4', 'GPA hệ 10', 'Số tín chỉ']
        : ['Học kỳ', 'GPA hệ 4', 'Số tín chỉ'];
      const gpaBody = exportData.gpaBySemester.map((s) =>
        showScore10
          ? [s.name, s.gpa.toFixed(2), s.gpa10.toFixed(2), String(s.tinChi)]
          : [s.name, s.gpa.toFixed(2), String(s.tinChi)]
      );
      doc.autoTable({
        startY: 96 + offsetY,
        head: [gpaHead],
        body: gpaBody,
        styles: { fontSize: 9, font: fontName },
        headStyles: { fillColor: [192, 39, 45], font: fontName, fontStyle: 'bold' },
      });

      const afterGpaY = ensureSpace(doc.lastAutoTable ? doc.lastAutoTable.finalY + 20 : 200, 80);
      doc.setFontSize(12);
      doc.text('Bảng điểm chi tiết các học phần', 40, afterGpaY);

      const sortedCourses = exportData.distinctCourses.slice().sort((a, b) => a.ID.localeCompare(b.ID));
      const detailHead = showScore10
        ? ['Mã HP', 'Tên học phần', 'TC', 'Điểm chữ', 'Hệ 4', 'Hệ 10']
        : ['Mã HP', 'Tên học phần', 'TC', 'Điểm chữ', 'Hệ 4'];
      const detailBody = sortedCourses.map((it) =>
        showScore10
          ? [it.ID, it.Name, String(it.Credit), it.scoreLetter, it.score4.toFixed(2), scoring.convertScale4To10(it.score4).toFixed(2)]
          : [it.ID, it.Name, String(it.Credit), it.scoreLetter, it.score4.toFixed(2)]
      );
      doc.autoTable({
        startY: afterGpaY + 10,
        head: [detailHead],
        body: detailBody,
        styles: { fontSize: 8, font: fontName },
        headStyles: { fillColor: [192, 39, 45], font: fontName, fontStyle: 'bold' },
        didParseCell: (data) => {
          if (data.section === 'body' && sortedCourses[data.row.index] && sortedCourses[data.row.index].scoreLetter === 'F') {
            data.cell.styles.fillColor = [253, 234, 234];
            data.cell.styles.textColor = [183, 28, 28];
          }
        },
      });

      const afterDetailY = ensureSpace(doc.lastAutoTable ? doc.lastAutoTable.finalY + 20 : 400, 90);
      doc.setFontSize(12);
      doc.text('Lịch sử cảnh cáo học tập', 40, afterDetailY);
      doc.setFontSize(10);
      doc.text(
        `Tổng số tín chỉ đang nợ: ${exportData.canhCaoHienTai.Y} tín chỉ   |   Mức cảnh cáo hiện tại: Mức ${exportData.canhCaoHienTai.newLevel}`,
        40,
        afterDetailY + 16
      );

      doc.autoTable({
        startY: afterDetailY + 26,
        head: [['Học kỳ', 'Tín chỉ nợ trong kỳ (X)', 'Tổng tín chỉ đang nợ (Y)', 'Mức cảnh cáo']],
        body: exportData.historyCanhCao.map((it) => [it.semesterName, String(it.X), String(it.Y), `Mức ${it.newLevel}`]),
        styles: { fontSize: 8, font: fontName },
        headStyles: { fillColor: [192, 39, 45], font: fontName, fontStyle: 'bold' },
      });

      if (exportData.chartData && typeof renderChartSvg === 'function') {
        try {
          const { labels, pointLabels, gpaValues, cpaValues } = exportData.chartData;
          const gpaSvg = renderChartSvg('GPA - Điểm trung bình học kỳ', labels, gpaValues, '#c0272d', 'pdf-gpa', pointLabels, false, true);
          const cpaSvg = renderChartSvg('CPA - Điểm trung bình tích lũy', labels, cpaValues, '#c0272d', 'pdf-cpa', pointLabels, false, true);

          if (gpaSvg && cpaSvg) {
            const [gpaPng, cpaPng] = await Promise.all([
              svgToPngDataUrl(gpaSvg, 640, 250),
              svgToPngDataUrl(cpaSvg, 640, 250),
            ]);

            doc.addPage();
            doc.setFont(fontName, 'bold');
            doc.setFontSize(14);
            doc.text('Biểu đồ tiến trình GPA / CPA theo học kỳ', 40, 40);
            doc.setFont(fontName, 'normal');

            const imgWidth = 515;
            const imgHeight = imgWidth * (250 / 640);
            doc.addImage(gpaPng, 'PNG', 40, 56, imgWidth, imgHeight);
            doc.addImage(cpaPng, 'PNG', 40, 56 + imgHeight + 24, imgWidth, imgHeight);
          }
        } catch (e) {
          console.warn('[HUST GPA] Không thể chèn biểu đồ vào PDF:', e);
        }
      }

      doc.save('bang-diem-gpa-cpa.pdf');
    }

    function exportToExcel(exportData) {
      if (!exportData) {
        throw new Error('Hãy bấm "Tính GPA / CPA" trước khi xuất file.');
      }
      if (!root.XLSX) {
        throw new Error('Không tải được thư viện xuất Excel. Hãy kiểm tra lại libs/xlsx.full.min.js.');
      }

      const wb = root.XLSX.utils.book_new();
      const showScore10 = Boolean(exportData.showScore10);

      const infoRows =
        exportData.studentInfo && (exportData.studentInfo.name || exportData.studentInfo.studentId)
          ? [
              ['Sinh viên', exportData.studentInfo.name || '-'],
              ['MSSV', exportData.studentInfo.studentId || '-'],
              [],
            ]
          : [];
      const gpaHeader = showScore10
        ? ['Học kỳ', 'GPA hệ 4', 'GPA hệ 10', 'Số tín chỉ']
        : ['Học kỳ', 'GPA hệ 4', 'Số tín chỉ'];
      const gpaRows = exportData.gpaBySemester.map((s) =>
        showScore10
          ? [s.name, Number(s.gpa.toFixed(2)), Number(s.gpa10.toFixed(2)), s.tinChi]
          : [s.name, Number(s.gpa.toFixed(2)), s.tinChi]
      );
      const cpaRows = showScore10
        ? [
            ['CPA hệ 4', Number(exportData.cpa.toFixed(2))],
            ['CPA hệ 10', Number(exportData.cpa10.toFixed(2))],
          ]
        : [['CPA hệ 4', Number(exportData.cpa.toFixed(2))]];

      const wsGPA = root.XLSX.utils.aoa_to_sheet([
        ...infoRows,
        gpaHeader,
        ...gpaRows,
        [],
        ...cpaRows,
        ['Tổng tín chỉ CPA', exportData.totalCredit_CPA],
      ]);
      root.XLSX.utils.book_append_sheet(wb, wsGPA, 'GPA-CPA');

      const sortedCourses = exportData.distinctCourses.slice().sort((a, b) => a.ID.localeCompare(b.ID));
      const detailHeader = showScore10
        ? ['Mã học phần', 'Tên học phần', 'Số tín chỉ', 'Điểm chữ', 'Điểm hệ 4', 'Điểm hệ 10', 'Trạng thái']
        : ['Mã học phần', 'Tên học phần', 'Số tín chỉ', 'Điểm chữ', 'Điểm hệ 4', 'Trạng thái'];
      const detailRows = sortedCourses.map((it) => {
        const row = [it.ID, it.Name, it.Credit, it.scoreLetter, Number(it.score4.toFixed(2))];
        if (showScore10) row.push(Number(scoring.convertScale4To10(it.score4).toFixed(2)));
        row.push(it.scoreLetter === 'F' ? 'TRƯỢT' : '');
        return row;
      });
      const wsDetail = root.XLSX.utils.aoa_to_sheet([detailHeader, ...detailRows]);
      root.XLSX.utils.book_append_sheet(wb, wsDetail, 'Chi tiet mon');

      const wsWarning = root.XLSX.utils.aoa_to_sheet([
        ['Tổng số tín chỉ đang nợ', exportData.canhCaoHienTai.Y],
        ['Mức cảnh cáo hiện tại', `Mức ${exportData.canhCaoHienTai.newLevel}`],
        [],
        ['Học kỳ', 'Tín chỉ nợ trong kỳ (X)', 'Tổng tín chỉ đang nợ (Y)', 'Mức cảnh cáo'],
        ...exportData.historyCanhCao.map((it) => [it.semesterName, it.X, it.Y, `Mức ${it.newLevel}`]),
      ]);
      root.XLSX.utils.book_append_sheet(wb, wsWarning, 'Canh cao hoc tap');

      root.XLSX.writeFile(wb, 'bang-diem-gpa-cpa.xlsx');
    }

    return Object.freeze({
      svgToPngDataUrl,
      exportToPDF,
      exportToExcel,
    });
  }

  root.__hustGpa.infrastructure = root.__hustGpa.infrastructure || {};
  root.__hustGpa.infrastructure.exportAdapter = Object.freeze({
    createExportAdapter,
  });
})(typeof globalThis !== 'undefined' ? globalThis : this);
