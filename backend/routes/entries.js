const express = require('express');
const { db } = require('../config/database');
const { authenticateToken, authorizeRole } = require('../middleware/auth');
const XLSX = require('xlsx');
const PDFDocument = require('pdfkit');

const router = express.Router();

// Créer une entrée/sortie (users et admin)
router.post('/', authenticateToken, (req, res) => {
  const { entry_date, entry_type, amount, description, comments } = req.body;
  const user_id = req.user.id;

  if (!entry_date || !entry_type || !amount) {
    return res.status(400).json({ error: 'Champs requis manquants' });
  }

  // Vérifier que la date n'est pas plus de 2 jours dans le passé pour les users
  if (req.user.role === 'user') {
    const entryDate = new Date(entry_date);
    const today = new Date();
    const diffTime = Math.abs(today - entryDate);
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

    if (diffDays > 2) {
      return res.status(400).json({ error: 'Vous ne pouvez insérer que jusqu\'à 2 jours après' });
    }
  }

  db.run(
    'INSERT INTO entries (user_id, entry_date, entry_type, amount, description, comments) VALUES (?, ?, ?, ?, ?, ?)',
    [user_id, entry_date, entry_type, amount, description || null, comments || null],
    function(err) {
      if (err) {
        if (err.message.includes('UNIQUE constraint failed')) {
          return res.status(400).json({ error: 'Une entrée existe déjà pour ce type et cette date' });
        }
        return res.status(500).json({ error: 'Erreur serveur' });
      }

      res.status(201).json({
        message: 'Entrée créée',
        id: this.lastID
      });
    }
  );
});

// Obtenir les entrées de l'utilisateur courant
router.get('/', authenticateToken, (req, res) => {
  const user_id = req.user.id;

  db.all(
    'SELECT * FROM entries WHERE user_id = ? ORDER BY entry_date DESC',
    [user_id],
    (err, rows) => {
      if (err) {
        return res.status(500).json({ error: 'Erreur serveur' });
      }
      res.json(rows);
    }
  );
});

// Obtenir le résumé global (totaux) - Accessible à tous les utilisateurs
router.get('/summary/global', authenticateToken, (req, res) => {
  db.get(
    `SELECT 
      SUM(CASE WHEN entry_type IN ('entrée', 'wifi') THEN amount ELSE 0 END) as total_entrees,
      SUM(CASE WHEN entry_type = 'sortie' THEN amount ELSE 0 END) as total_sorties,
      COUNT(*) as nombre_entrees
    FROM entries`,
    (err, row) => {
      if (err) {
        return res.status(500).json({ error: 'Erreur serveur' });
      }
      
      const data = {
        total_entrees: row.total_entrees || 0,
        total_sorties: row.total_sorties || 0,
        nombre_entrees: row.nombre_entrees || 0,
        solde: (row.total_entrees || 0) - (row.total_sorties || 0)
      };
      
      res.json(data);
    }
  );
});

// Obtenir le résumé de la semaine actuelle - Pour tous
router.get('/summary/week', authenticateToken, (req, res) => {
  // Calculer le début et la fin de la semaine
  const today = new Date();
  const startOfWeek = new Date(today);
  startOfWeek.setDate(today.getDate() - today.getDay());
  
  const startDate = startOfWeek.toISOString().split('T')[0];
  const endDate = today.toISOString().split('T')[0];

  db.get(
    `SELECT 
      SUM(CASE WHEN entry_type IN ('entrée', 'wifi') THEN amount ELSE 0 END) as total_entrees,
      SUM(CASE WHEN entry_type = 'sortie' THEN amount ELSE 0 END) as total_sorties,
      COUNT(*) as nombre_entrees
    FROM entries
    WHERE entry_date BETWEEN ? AND ?`,
    [startDate, endDate],
    (err, row) => {
      if (err) {
        return res.status(500).json({ error: 'Erreur serveur' });
      }
      
      const data = {
        total_entrees: row.total_entrees || 0,
        total_sorties: row.total_sorties || 0,
        nombre_entrees: row.nombre_entrees || 0,
        solde: (row.total_entrees || 0) - (row.total_sorties || 0),
        periode: `${startDate} à ${endDate}`
      };
      
      res.json(data);
    }
  );
});

// Obtenir toutes les entrées (admin seulement)
router.get('/all', authenticateToken, authorizeRole(['admin']), (req, res) => {
  db.all(
    `SELECT e.*, u.username FROM entries e 
     JOIN users u ON e.user_id = u.id 
     ORDER BY e.entry_date DESC`,
    (err, rows) => {
      if (err) {
        return res.status(500).json({ error: 'Erreur serveur' });
      }
      res.json(rows);
    }
  );
});

// ============ EXPORT ROUTES - MUST COME BEFORE PARAM ROUTES ============

// Export USER ENTRIES to Excel
router.get('/export/user/:userId/excel', authenticateToken, authorizeRole(['admin']), (req, res) => {
  const { userId } = req.params;
  const { startDate, endDate } = req.query;

  if (!startDate || !endDate) {
    return res.status(400).json({ error: 'Dates requises' });
  }

  // D'abord récupérer le nom de l'utilisateur
  db.get('SELECT username FROM users WHERE id = ?', [userId], (err, user) => {
    if (err || !user) {
      return res.status(500).json({ error: 'Utilisateur non trouvé' });
    }

    db.all(
      `SELECT entry_date, entry_type, amount, description, comments
      FROM entries
      WHERE user_id = ? AND entry_date BETWEEN ? AND ?
      ORDER BY entry_date DESC`,
      [userId, startDate, endDate],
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

          // Ajouter d'abord la feuille de résumé
          const summaryData = [
            ['CYBER ASTECH CI - RÉSUMÉ FINANCIER - BILAN UTILISATEUR'],
            [`Utilisateur: ${user.username}`],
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
          worksheet['!cols'] = [{ wch: 15 }, { wch: 15 }, { wch: 12 }, { wch: 30 }, { wch: 30 }];
          XLSX.utils.book_append_sheet(workbook, worksheet, 'Détail');
          
          res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
          res.setHeader('Content-Disposition', `attachment; filename="bilan-utilisateur_${user.username}_${startDate}_${endDate}.xlsx"`);
          
          res.end(XLSX.write(workbook, { bookType: 'xlsx', type: 'buffer' }));
        } catch (error) {
          return res.status(500).json({ error: 'Erreur lors de la génération du fichier Excel' });
        }
      }
    );
  });
});

// Export USER ENTRIES to PDF
router.get('/export/user/:userId/pdf', authenticateToken, authorizeRole(['admin']), (req, res) => {
  const { userId } = req.params;
  const { startDate, endDate } = req.query;

  if (!startDate || !endDate) {
    return res.status(400).json({ error: 'Dates requises' });
  }

  // D'abord récupérer le nom de l'utilisateur
  db.get('SELECT username FROM users WHERE id = ?', [userId], (err, user) => {
    if (err || !user) {
      return res.status(500).json({ error: 'Utilisateur non trouvé' });
    }

    db.all(
      `SELECT entry_date, entry_type, amount, description, comments
      FROM entries
      WHERE user_id = ? AND entry_date BETWEEN ? AND ?
      ORDER BY entry_date DESC`,
      [userId, startDate, endDate],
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
        res.setHeader('Content-Disposition', `attachment; filename="bilan-utilisateur_${user.username}_${startDate}_${endDate}.pdf"`);

        doc.pipe(res);
        
        // En-tête principal
        doc.fontSize(20).font('Helvetica-Bold').text('🔐 CYBER ASTECH CI', 50, 30);
        doc.fontSize(14).font('Helvetica').text('Système de Gestion Entrées/Sorties', 50, 55);
        doc.moveTo(50, 80).lineTo(550, 80).stroke();
        
        doc.fontSize(12).font('Helvetica-Bold').text('BILAN UTILISATEUR', 50, 105);
        doc.fontSize(11).font('Helvetica').text(`Utilisateur: ${user.username}`, 50, 125);
        doc.fontSize(11).font('Helvetica').text(`Période: ${startDate} à ${endDate}`, 50, 145);
        doc.moveTo(50, 165).lineTo(550, 165).stroke();
        
        // RÉSUMÉ FINANCIER
        doc.fontSize(14).font('Helvetica-Bold').text('═══ RÉSUMÉ FINANCIER ═══', 50, 185);
        
        const summaryY = 225;
        const cardWidth = 150;
        const cardHeight = 80;
        const spacing = 15;
        
        // Card Entrées
        doc.fillColor('#90EE90');
        doc.rect(50, summaryY, cardWidth, cardHeight).fill();
        doc.strokeColor('#228B22').lineWidth(2);
        doc.rect(50, summaryY, cardWidth, cardHeight).stroke();
        doc.fillColor('#000000').fontSize(11).font('Helvetica').text('ENTRÉES', 55, summaryY + 15, { width: 140 });
        doc.fontSize(16).font('Helvetica-Bold').text(`${totalIncome.toFixed(2)} FCFA`, 55, summaryY + 35, { width: 140 });
        
        // Card Sorties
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
        
        let y = summaryY + cardHeight + 60;
        doc.fontSize(12).font('Helvetica-Bold').text('DÉTAILS DES OPÉRATIONS', 50, y);
        doc.moveTo(50, y + 20).lineTo(550, y + 20).stroke();
        y += 35;

        if (rows && rows.length > 0) {
          rows.forEach((row) => {
            if (y > 750) {
              doc.addPage();
              y = 50;
            }
            doc.fillColor('#000000').fontSize(9).font('Helvetica');
            const typeColor = (row.entry_type === 'entrée' || row.entry_type === 'wifi') ? '#4caf50' : '#f44336';
            doc.fillColor(typeColor).text(`${row.entry_type.toUpperCase()}`, 50, y, { width: 70 });
            doc.fillColor('#000000').text(`${row.entry_date}`, 120, y, { width: 70 });
            doc.text(`${row.amount.toFixed(2)} FCFA`, 190, y, { width: 120 }, { align: 'right' });
            y += 20;
          });
        } else {
          doc.fillColor('#000000').fontSize(10).text('Aucune donnée', 50, y);
        }

        doc.end();
      }
    );
  });
});

// Export MY ENTRIES to Excel
router.get('/export/my-entries/excel', authenticateToken, (req, res) => {
  const { startDate, endDate } = req.query;
  const userId = req.user.id;

  if (!startDate || !endDate) {
    return res.status(400).json({ error: 'Dates requises' });
  }

  db.all(
    `SELECT entry_date, entry_type, amount, description, comments
    FROM entries
    WHERE user_id = ? AND entry_date BETWEEN ? AND ?
    ORDER BY entry_date DESC`,
    [userId, startDate, endDate],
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

        // Feuille de résumé
        const summaryData = [
          ['RÉSUMÉ FINANCIER - MES ENTRÉES'],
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

        // Feuille détaillée
        const worksheet = XLSX.utils.json_to_sheet(rows || []);
        worksheet['!cols'] = [{ wch: 15 }, { wch: 15 }, { wch: 12 }, { wch: 30 }, { wch: 30 }];
        XLSX.utils.book_append_sheet(workbook, worksheet, 'Détail');
        
        res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
        res.setHeader('Content-Disposition', `attachment; filename="mes-entrees_${startDate}_${endDate}.xlsx"`);
        
        res.end(XLSX.write(workbook, { bookType: 'xlsx', type: 'buffer' }));
      } catch (error) {
        return res.status(500).json({ error: 'Erreur lors de la génération du fichier Excel' });
      }
    }
  );
});

// Export MY ENTRIES to PDF
router.get('/export/my-entries/pdf', authenticateToken, (req, res) => {
  const { startDate, endDate } = req.query;
  const userId = req.user.id;

  if (!startDate || !endDate) {
    return res.status(400).json({ error: 'Dates requises' });
  }

  db.all(
    `SELECT entry_date, entry_type, amount, description, comments
    FROM entries
    WHERE user_id = ? AND entry_date BETWEEN ? AND ?
    ORDER BY entry_date DESC`,
    [userId, startDate, endDate],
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
      res.setHeader('Content-Disposition', `attachment; filename="mes-entrees_${startDate}_${endDate}.pdf"`);

      doc.pipe(res);
      
      // En-tête principal
      doc.fontSize(20).font('Helvetica-Bold').text('MES ENTRÉES/SORTIES', 50, 30);
      doc.fontSize(12).font('Helvetica').text(`Période: ${startDate} à ${endDate}`, 50, 60);
      doc.moveTo(50, 85).lineTo(550, 85).stroke();
      
      // RÉSUMÉ FINANCIER
      doc.fontSize(14).font('Helvetica-Bold').text('═══ RÉSUMÉ FINANCIER ═══', 50, 110);
      
      const summaryY = 150;
      const cardWidth = 150;
      const cardHeight = 80;
      const spacing = 15;
      
      // Card Entrées
      doc.fillColor('#90EE90');
      doc.rect(50, summaryY, cardWidth, cardHeight).fill();
      doc.strokeColor('#228B22').lineWidth(2);
      doc.rect(50, summaryY, cardWidth, cardHeight).stroke();
      doc.fillColor('#000000').fontSize(11).font('Helvetica').text('ENTRÉES', 55, summaryY + 15, { width: 140 });
      doc.fontSize(16).font('Helvetica-Bold').text(`${totalIncome.toFixed(2)} FCFA`, 55, summaryY + 35, { width: 140 });
      
      // Card Sorties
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
      
      let y = summaryY + cardHeight + 60;
      doc.fontSize(12).font('Helvetica-Bold').text('DÉTAILS DES OPÉRATIONS', 50, y);
      doc.moveTo(50, y + 20).lineTo(550, y + 20).stroke();
      y += 35;

      if (rows && rows.length > 0) {
        rows.forEach((row) => {
          if (y > 750) {
            doc.addPage();
            y = 50;
          }
          doc.fillColor('#000000').fontSize(9).font('Helvetica');
          const typeColor = (row.entry_type === 'entrée' || row.entry_type === 'wifi') ? '#4caf50' : '#f44336';
          doc.fillColor(typeColor).text(`${row.entry_type.toUpperCase()}`, 50, y, { width: 70 });
          doc.fillColor('#000000').text(`${row.entry_date}`, 120, y, { width: 70 });
          doc.text(`${row.amount.toFixed(2)} FCFA`, 190, y, { width: 120 }, { align: 'right' });
          y += 20;
        });
      } else {
        doc.fillColor('#000000').fontSize(10).text('Aucune donnée', 50, y);
      }

      doc.end();
    }
  );
});

// Export ALL ENTRIES to Excel
router.get('/export/all/excel', authenticateToken, authorizeRole(['admin']), (req, res) => {
  const { startDate, endDate } = req.query;
  const params = [];
  
  let query = `SELECT u.username, e.entry_date, e.entry_type, e.amount, e.description, e.comments
    FROM entries e
    JOIN users u ON e.user_id = u.id
    WHERE 1=1`;
  
  if (startDate) {
    query += ' AND e.entry_date >= ?';
    params.push(startDate);
  }
  if (endDate) {
    query += ' AND e.entry_date <= ?';
    params.push(endDate);
  }
  
  query += ' ORDER BY e.entry_date DESC';
  
  db.all(query, params, (err, rows) => {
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

        // Feuille de résumé
        const summaryData = [
          ['RÉSUMÉ FINANCIER - TOUTES LES ENTRÉES'],
          []
        ];
        
        // Ajouter les dates de la période si filtrées
        if (startDate || endDate) {
          summaryData.push(['PÉRIODE']);
          if (startDate) {
            summaryData.push(['Date de début', startDate]);
          }
          if (endDate) {
            summaryData.push(['Date de fin', endDate]);
          }
          summaryData.push([]);
        }
        
        summaryData.push(
          ['Type', 'Montant (FCFA)'],
          ['Entrées', totalIncome.toFixed(2)],
          ['Sorties', totalExpense.toFixed(2)],
          ['Solde Net', balance.toFixed(2)],
          [],
          ['Nombre d\'opérations', rows.length]
        );
        
        const summarySheet = XLSX.utils.aoa_to_sheet(summaryData);
        summarySheet['!cols'] = [{ wch: 25 }, { wch: 20 }];
        XLSX.utils.book_append_sheet(workbook, summarySheet, 'Résumé');

        // Feuille détaillée
        const worksheet = XLSX.utils.json_to_sheet(rows || []);
        worksheet['!cols'] = [{ wch: 20 }, { wch: 15 }, { wch: 15 }, { wch: 12 }, { wch: 30 }, { wch: 30 }];
        XLSX.utils.book_append_sheet(workbook, worksheet, 'Détail');
        
        res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
        res.setHeader('Content-Disposition', `attachment; filename="toutes-les-entrees.xlsx"`);
        
        res.end(XLSX.write(workbook, { bookType: 'xlsx', type: 'buffer' }));
      } catch (error) {
        return res.status(500).json({ error: 'Erreur lors de la génération du fichier Excel' });
      }
    }
  );
});

// Export ALL ENTRIES to PDF
router.get('/export/all/pdf', authenticateToken, authorizeRole(['admin']), (req, res) => {
  const { startDate, endDate } = req.query;
  const params = [];
  
  let query = `SELECT u.username, e.entry_date, e.entry_type, e.amount, e.description
    FROM entries e
    JOIN users u ON e.user_id = u.id
    WHERE 1=1`;
  
  if (startDate) {
    query += ' AND e.entry_date >= ?';
    params.push(startDate);
  }
  if (endDate) {
    query += ' AND e.entry_date <= ?';
    params.push(endDate);
  }
  
  query += ' ORDER BY e.entry_date DESC';
  
  db.all(query, params, (err, rows) => {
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
      res.setHeader('Content-Disposition', `attachment; filename="toutes-les-entrees.pdf"`);

      doc.pipe(res);
      
      // En-tête principal
      let currentY = 30;
      doc.fontSize(20).font('Helvetica-Bold').text('TOUTES LES ENTRÉES/SORTIES', 50, currentY);
      currentY += 35;
      
      // Afficher la période si filtrée
      if (startDate || endDate) {
        doc.fontSize(11).font('Helvetica').text('Période: ', 50, currentY);
        let periodText = '';
        if (startDate) {
          periodText += `du ${startDate}`;
        }
        if (endDate) {
          periodText += ` au ${endDate}`;
        }
        doc.fontSize(11).font('Helvetica-Bold').text(periodText, 130, currentY);
        currentY += 20;
      }
      
      doc.fontSize(12).font('Helvetica').text(`Bilan`, 50, currentY);
      currentY += 25;
      doc.moveTo(50, currentY).lineTo(550, currentY).stroke();
      
      // RÉSUMÉ FINANCIER
      doc.fontSize(14).font('Helvetica-Bold').text('═══ RÉSUMÉ FINANCIER ═══', 50, currentY + 25);
      
      const summaryY = currentY + 65;
      const cardWidth = 150;
      const cardHeight = 80;
      const spacing = 15;
      
      // Card Entrées
      doc.fillColor('#90EE90');
      doc.rect(50, summaryY, cardWidth, cardHeight).fill();
      doc.strokeColor('#228B22').lineWidth(2);
      doc.rect(50, summaryY, cardWidth, cardHeight).stroke();
      doc.fillColor('#000000').fontSize(11).font('Helvetica').text('ENTRÉES', 55, summaryY + 15, { width: 140 });
      doc.fontSize(16).font('Helvetica-Bold').text(`${totalIncome.toFixed(2)} FCFA`, 55, summaryY + 35, { width: 140 });
      
      // Card Sorties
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
      
      let y = summaryY + cardHeight + 60;
      doc.fontSize(12).font('Helvetica-Bold').text('DÉTAILS DES OPÉRATIONS', 50, y);
      doc.moveTo(50, y + 20).lineTo(550, y + 20).stroke();
      y += 35;

      if (rows && rows.length > 0) {
        rows.forEach((row) => {
          if (y > 750) {
            doc.addPage();
            y = 50;
          }
          doc.fillColor('#000000').fontSize(9).font('Helvetica');
          const typeColor = (row.entry_type === 'entrée' || row.entry_type === 'wifi') ? '#4caf50' : '#f44336';
          doc.fillColor(typeColor).text(`${row.entry_type.toUpperCase()}`, 50, y, { width: 70 });
          doc.fillColor('#000000').text(`${row.username}`, 120, y, { width: 100 });
          doc.text(`${row.entry_date}`, 220, y, { width: 70 });
          doc.text(`${row.amount.toFixed(2)} FCFA`, 290, y, { width: 100 }, { align: 'right' });
          y += 20;
        });
      } else {
        doc.fillColor('#000000').fontSize(10).text('Aucune donnée', 50, y);
      }

      doc.end();
    }
  );
});

// ============ PARAM ROUTES - COME AFTER EXPORT ROUTES ============

// Obtenir les entrées d'un utilisateur spécifique avec filtre de période (admin seulement)
router.get('/user/:userId', authenticateToken, authorizeRole(['admin']), (req, res) => {
  const { userId } = req.params;
  const { startDate, endDate } = req.query;

  if (!startDate || !endDate) {
    return res.status(400).json({ error: 'Dates de début et fin requises' });
  }

  db.all(
    `SELECT * FROM entries 
     WHERE user_id = ? AND entry_date BETWEEN ? AND ?
     ORDER BY entry_date DESC`,
    [userId, startDate, endDate],
    (err, rows) => {
      if (err) {
        return res.status(500).json({ error: 'Erreur serveur' });
      }
      res.json(rows);
    }
  );
});

// Obtenir le bilan d'un utilisateur spécifique avec filtre de période (admin seulement)
router.get('/user/:userId/summary', authenticateToken, authorizeRole(['admin']), (req, res) => {
  const { userId } = req.params;
  const { startDate, endDate } = req.query;

  if (!startDate || !endDate) {
    return res.status(400).json({ error: 'Dates de début et fin requises' });
  }

  db.get(
    `SELECT 
      SUM(CASE WHEN entry_type IN ('entrée', 'wifi') THEN amount ELSE 0 END) as total_entrees,
      SUM(CASE WHEN entry_type = 'sortie' THEN amount ELSE 0 END) as total_sorties,
      COUNT(*) as nombre_entrees
    FROM entries
    WHERE user_id = ? AND entry_date BETWEEN ? AND ?`,
    [userId, startDate, endDate],
    (err, row) => {
      if (err) {
        console.error('Erreur DB pour user summary:', err);
        return res.status(500).json({ error: 'Erreur serveur' });
      }
      
      // Vérifier si row existe et contient des données
      const data = {
        total_entrees: (row && row.total_entrees) || 0,
        total_sorties: (row && row.total_sorties) || 0,
        nombre_entrees: (row && row.nombre_entrees) || 0,
        solde: ((row && row.total_entrees) || 0) - ((row && row.total_sorties) || 0),
        periode: `${startDate} à ${endDate}`
      };
      
      res.json(data);
    }
  );
});

// Mettre à jour une entrée (admin seulement)
router.put('/:id', authenticateToken, authorizeRole(['admin']), (req, res) => {
  const { id } = req.params;
  const { entry_type, amount, description, comments } = req.body;

  db.run(
    'UPDATE entries SET entry_type = ?, amount = ?, description = ?, comments = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?',
    [entry_type, amount, description || null, comments || null, id],
    function(err) {
      if (err) {
        return res.status(500).json({ error: 'Erreur serveur' });
      }

      if (this.changes === 0) {
        return res.status(404).json({ error: 'Entrée non trouvée' });
      }

      res.json({ message: 'Entrée mise à jour' });
    }
  );
});

// Supprimer une entrée (admin seulement)
router.delete('/:id', authenticateToken, authorizeRole(['admin']), (req, res) => {
  const { id } = req.params;

  db.run(
    'DELETE FROM entries WHERE id = ?',
    [id],
    function(err) {
      if (err) {
        return res.status(500).json({ error: 'Erreur serveur' });
      }

      if (this.changes === 0) {
        return res.status(404).json({ error: 'Entrée non trouvée' });
      }

      res.json({ message: 'Entrée supprimée' });
    }
  );
});

module.exports = router;
