const express = require('express');
const { db } = require('../config/database');
const { authenticateToken, authorizeRole } = require('../middleware/auth');
const XLSX = require('xlsx');
const PDFDocument = require('pdfkit');

const router = express.Router();

// Obtenir les bilans selon la période (admin seulement)
router.get('/period', authenticateToken, authorizeRole(['admin']), (req, res) => {
  const { startDate, endDate } = req.query;

  if (!startDate || !endDate) {
    return res.status(400).json({ error: 'Dates de début et fin requises' });
  }

  db.all(
    `SELECT 
      e.id, e.entry_date, e.entry_type, e.amount, e.description, e.comments,
      u.username
    FROM entries e
    JOIN users u ON e.user_id = u.id
    WHERE e.entry_date BETWEEN ? AND ?
    ORDER BY e.entry_date DESC, u.username`,
    [startDate, endDate],
    (err, rows) => {
      if (err) {
        return res.status(500).json({ error: 'Erreur serveur' });
      }
      res.json(rows);
    }
  );
});

// Obtenir les données de la semaine en cours (visible par users)
router.get('/week-current', authenticateToken, (req, res) => {
  const today = new Date();
  const startOfWeek = new Date(today);
  startOfWeek.setDate(today.getDate() - today.getDay());
  
  const startDate = startOfWeek.toISOString().split('T')[0];
  const endDate = today.toISOString().split('T')[0];

  db.all(
    `SELECT 
      e.id, e.entry_date, e.entry_type, e.amount, e.description, e.comments,
      u.username
    FROM entries e
    JOIN users u ON e.user_id = u.id
    WHERE e.entry_date BETWEEN ? AND ?
    ORDER BY e.entry_date DESC`,
    [startDate, endDate],
    (err, rows) => {
      if (err) {
        return res.status(500).json({ error: 'Erreur serveur' });
      }
      res.json(rows);
    }
  );
});

// Exporter en Excel
router.get('/export/excel', authenticateToken, authorizeRole(['admin']), (req, res) => {
  const { startDate, endDate } = req.query;

  if (!startDate || !endDate) {
    return res.status(400).json({ error: 'Dates requises' });
  }

  db.all(
    `SELECT 
      u.username,
      e.entry_date,
      e.entry_type,
      e.amount,
      e.description,
      e.comments
    FROM entries e
    JOIN users u ON e.user_id = u.id
    WHERE e.entry_date BETWEEN ? AND ?
    ORDER BY e.entry_date DESC, u.username`,
    [startDate, endDate],
    (err, rows) => {
      if (err) {
        return res.status(500).json({ error: 'Erreur serveur' });
      }

      try {
        // Calculer le bilan financier
        let totalIncome = 0;
        let totalExpense = 0;
        
        rows.forEach((row) => {
          if (row.entry_type === 'entrée' || row.entry_type === 'wifi') {
            totalIncome += row.amount;
          } else if (row.entry_type === 'sortie') {
            totalExpense += row.amount;
          }
        });
        
        const balance = totalIncome - totalExpense;

        // Créer un workbook Excel
        const workbook = XLSX.utils.book_new();

        // Ajouter d'abord la feuille de résumé (elle sera la première)
        const summaryData = [
          ['CYBER ASTECH CI - RÉSUMÉ FINANCIER'],
          [],
          ['Type', 'Montant (FCFA)'],
          ['Entrées', totalIncome.toFixed(2)],
          ['Sorties', totalExpense.toFixed(2)],
          ['Solde Net', balance.toFixed(2)],
          [],
          ['Période', `${startDate} à ${endDate}`],
          ['Nombre d\'opérations', rows.length]
        ];
        
        const summarySheet = XLSX.utils.aoa_to_sheet(summaryData);
        summarySheet['!cols'] = [{ wch: 25 }, { wch: 20 }];
        XLSX.utils.book_append_sheet(workbook, summarySheet, 'Résumé');

        // Puis ajouter la feuille détaillée
        const worksheet = XLSX.utils.json_to_sheet(rows || []);
        worksheet['!cols'] = [{ wch: 20 }, { wch: 15 }, { wch: 15 }, { wch: 12 }, { wch: 30 }, { wch: 30 }];
        XLSX.utils.book_append_sheet(workbook, worksheet, 'Détail');

        // Envoyer le fichier
        res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
        res.setHeader('Content-Disposition', `attachment; filename="bilan_${startDate}_${endDate}.xlsx"`);
        
        XLSX.write(workbook, { bookType: 'xlsx', type: 'buffer' });
        res.end(XLSX.write(workbook, { bookType: 'xlsx', type: 'buffer' }));
      } catch (error) {
        return res.status(500).json({ error: 'Erreur lors de la génération du fichier Excel' });
      }
    }
  );
});

// Exporter en PDF
router.get('/export/pdf', authenticateToken, authorizeRole(['admin']), (req, res) => {
  const { startDate, endDate } = req.query;

  if (!startDate || !endDate) {
    return res.status(400).json({ error: 'Dates requises' });
  }

  db.all(
    `SELECT 
      u.username,
      e.entry_date,
      e.entry_type,
      e.amount,
      e.description
    FROM entries e
    JOIN users u ON e.user_id = u.id
    WHERE e.entry_date BETWEEN ? AND ?
    ORDER BY e.entry_date DESC, u.username`,
    [startDate, endDate],
    (err, rows) => {
      if (err) {
        return res.status(500).json({ error: 'Erreur serveur' });
      }

      // Calculer le bilan financier
      let totalIncome = 0;
      let totalExpense = 0;
      
      rows.forEach((row) => {
        if (row.entry_type === 'entrée' || row.entry_type === 'wifi') {
          totalIncome += row.amount;
        } else if (row.entry_type === 'sortie') {
          totalExpense += row.amount;
        }
      });
      
      const balance = totalIncome - totalExpense;

      const doc = new PDFDocument();
      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader('Content-Disposition', `attachment; filename="bilan_${startDate}_${endDate}.pdf"`);

      doc.pipe(res);
      
      // En-tête principal
      doc.fontSize(20).font('Helvetica-Bold').text('BILAN FINANCIER', 50, 30);
      doc.fontSize(12).font('Helvetica').text(`Entrées/Sorties - Période: ${startDate} à ${endDate}`, 50, 60);
      doc.moveTo(50, 85).lineTo(550, 85).stroke();
      
      // En-tête principal
      doc.fontSize(20).font('Helvetica-Bold').text('🔐 CYBER ASTECH CI', 50, 30);
      doc.fontSize(14).font('Helvetica').text('Système de Gestion Entrées/Sorties', 50, 55);
      doc.moveTo(50, 80).lineTo(550, 80).stroke();
      
      // RÉSUMÉ FINANCIER - Section très visible
      doc.fontSize(14).font('Helvetica-Bold').text('═══ RÉSUMÉ FINANCIER ═══', 50, 110);
      
      const summaryY = 150;
      const cardWidth = 150;
      const cardHeight = 80;
      const spacing = 15;
      
      // Card Entrées (vert)
      doc.fillColor('#90EE90');
      doc.rect(50, summaryY, cardWidth, cardHeight).fill();
      doc.strokeColor('#228B22').lineWidth(2);
      doc.rect(50, summaryY, cardWidth, cardHeight).stroke();
      doc.fillColor('#000000').fontSize(11).font('Helvetica').text('ENTRÉES', 55, summaryY + 15, { width: 140 });
      doc.fontSize(16).font('Helvetica-Bold').text(`${totalIncome.toFixed(2)} FCFA`, 55, summaryY + 35, { width: 140 });
      
      // Card Sorties (rouge)
      doc.fillColor('#FFB6C1');
      doc.rect(50 + cardWidth + spacing, summaryY, cardWidth, cardHeight).fill();
      doc.strokeColor('#DC143C').lineWidth(2);
      doc.rect(50 + cardWidth + spacing, summaryY, cardWidth, cardHeight).stroke();
      doc.fillColor('#000000').fontSize(11).font('Helvetica').text('SORTIES', 55 + cardWidth + spacing, summaryY + 15, { width: 140 });
      doc.fontSize(16).font('Helvetica-Bold').text(`${totalExpense.toFixed(2)} FCFA`, 55 + cardWidth + spacing, summaryY + 35, { width: 140 });
      
      // Card Solde Net
      const soldeColor = balance >= 0 ? '#FFD700' : '#FF6347';
      const soldeBorder = balance >= 0 ? '#DAA520' : '#8B0000';
      doc.fillColor(soldeColor);
      doc.rect(50 + (cardWidth + spacing) * 2, summaryY, cardWidth, cardHeight).fill();
      doc.strokeColor(soldeBorder).lineWidth(2);
      doc.rect(50 + (cardWidth + spacing) * 2, summaryY, cardWidth, cardHeight).stroke();
      doc.fillColor('#000000').fontSize(11).font('Helvetica').text('SOLDE NET', 55 + (cardWidth + spacing) * 2, summaryY + 15, { width: 140 });
      doc.fontSize(16).font('Helvetica-Bold').text(`${balance.toFixed(2)} FCFA`, 55 + (cardWidth + spacing) * 2, summaryY + 35, { width: 140 });
      
      // Infos complémentaires
      let infoY = summaryY + cardHeight + 40;
      doc.fillColor('#000000').fontSize(10).font('Helvetica').text(`Nombre d'opérations: ${rows.length}`, 50, infoY);
      
      let y = infoY + 40;
      doc.fontSize(12).font('Helvetica-Bold').text('DÉTAILS DES OPÉRATIONS', 50, y);
      doc.moveTo(50, y + 20).lineTo(550, y + 20).stroke();
      y += 35;

      rows.forEach((row, index) => {
        if (y > 750) {
          doc.addPage();
          y = 50;
        }
        doc.fontSize(9).font('Helvetica');
        const typeColor = (row.entry_type === 'entrée' || row.entry_type === 'wifi') ? '#4caf50' : '#f44336';
        doc.fillColor(typeColor).text(`${row.entry_type.toUpperCase().padEnd(10)}`, 50, y, { width: 60 });
        doc.fillColor('black').text(`${row.username}`, 110, y, { width: 80 });
        doc.text(`${row.entry_date}`, 190, y, { width: 70 });
        doc.text(`${row.amount.toFixed(2)} FCFA`, 270, y, { width: 70 }, { align: 'right' });
        y += 18;
      });

      doc.end();
    }
  );
});

module.exports = router;
