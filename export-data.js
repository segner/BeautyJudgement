#!/usr/bin/env node

const admin = require('firebase-admin');
const fs = require('fs');
const path = require('path');
const { parseArgs } = require('util');

// Parse command-line arguments
const { values } = parseArgs({
  options: {
    format: { type: 'string', default: 'json', short: 'f' },
    output: { type: 'string', default: null, short: 'o' },
    'include-images': { type: 'boolean', default: false, short: 'i' },
    'max-records': { type: 'string', default: null, short: 'm' },
  },
});

// Initialize Firebase Admin SDK
function initializeFirebase() {
  const keyPath = process.env.FIREBASE_KEY_PATH;
  
  if (!keyPath) {
    console.error('❌ Error: FIREBASE_KEY_PATH environment variable not set');
    console.error('\nUsage:');
    console.error('  export FIREBASE_KEY_PATH=/path/to/serviceAccountKey.json');
    console.error('  node export-data.js [options]');
    process.exit(1);
  }

  if (!fs.existsSync(keyPath)) {
    console.error(`❌ Error: Firebase key file not found at ${keyPath}`);
    process.exit(1);
  }

  const serviceAccount = JSON.parse(fs.readFileSync(keyPath, 'utf8'));
  
  admin.initializeApp({
    credential: admin.credential.cert(serviceAccount),
    projectId: 'beautyjudgement-f5259',
  });

  return admin.firestore();
}

// Fetch all paintings from Firestore
async function fetchPaintings(db) {
  try {
    console.log('📥 Fetching paintings from Firestore...');
    const collection = db.collection('paintings');
    const snapshot = await collection.orderBy('createdAt', 'desc').get();
    
    if (snapshot.empty) {
      console.warn('⚠️  No paintings found in database');
      return [];
    }

    let data = snapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data(),
      createdAt: doc.data().createdAt ? doc.data().createdAt.toDate?.().toISOString() : null,
    }));

    // Apply max records limit if specified
    if (values['max-records']) {
      const max = parseInt(values['max-records'], 10);
      if (!isNaN(max) && max > 0) {
        data = data.slice(0, max);
      }
    }

    // Remove base64 images if not requested
    if (!values['include-images']) {
      data = data.map(item => ({
        ...item,
        thumbnail: item.thumbnail ? '[thumbnail data]' : null,
      }));
    }

    console.log(`✅ Found ${data.length} paintings`);
    return data;
  } catch (error) {
    console.error('❌ Error fetching paintings:', error.message);
    process.exit(1);
  }
}

// Export as JSON
function exportJSON(data, outputPath) {
  try {
    const json = JSON.stringify(data, null, 2);
    fs.writeFileSync(outputPath, json, 'utf8');
    const sizeKb = (fs.statSync(outputPath).size / 1024).toFixed(2);
    console.log(`✅ JSON exported to: ${outputPath} (${sizeKb} KB)`);
  } catch (error) {
    console.error('❌ Error exporting JSON:', error.message);
    process.exit(1);
  }
}

// Export as CSV
function exportCSV(data, outputPath) {
  try {
    if (data.length === 0) {
      console.warn('⚠️  No data to export');
      return;
    }

    // Build CSV header
    const headers = [
      'ID',
      'Name',
      'Overall Score',
      'Created At',
      'Komposition',
      'Farbgebung',
      'Technik',
      'Originalität',
      'Emotionale Tiefe',
      'Licht & Schatten',
      'Gesamteindruck',
    ];

    // Build CSV rows
    const rows = data.map(item => [
      item.id,
      item.name || '—',
      item.overall || '—',
      item.createdAt || '—',
      item.criteria?.komposition?.score || '—',
      item.criteria?.farbgebung?.score || '—',
      item.criteria?.technik?.score || '—',
      item.criteria?.originalitaet?.score || '—',
      item.criteria?.emotion?.score || '—',
      item.criteria?.licht?.score || '—',
      item.criteria?.gesamteindruck?.score || '—',
    ]);

    // Escape CSV values
    const escapeCSV = val => {
      const str = String(val);
      return str.includes(',') || str.includes('"') ? `"${str.replace(/"/g, '""')}"` : str;
    };

    const csv = [
      headers.map(escapeCSV).join(','),
      ...rows.map(row => row.map(escapeCSV).join(',')),
    ].join('\n');

    fs.writeFileSync(outputPath, csv, 'utf8');
    const sizeKb = (fs.statSync(outputPath).size / 1024).toFixed(2);
    console.log(`✅ CSV exported to: ${outputPath} (${sizeKb} KB)`);
  } catch (error) {
    console.error('❌ Error exporting CSV:', error.message);
    process.exit(1);
  }
}

// Main execution
async function main() {
  console.log('\n🎨 BeautyJudgement Database Export');
  console.log('==================================\n');

  // Validate format
  if (!['json', 'csv'].includes(values.format)) {
    console.error('❌ Invalid format. Use: json or csv');
    process.exit(1);
  }

  // Set default output filename
  const timestamp = new Date().toISOString().split('T')[0];
  const defaultOutput = values.output || `paintings-${timestamp}.${values.format}`;

  console.log(`📋 Format: ${values.format.toUpperCase()}`);
  console.log(`💾 Output: ${defaultOutput}`);
  console.log(`🖼️  Include images: ${values['include-images'] ? 'Yes' : 'No'}\n`);

  // Initialize Firebase and fetch data
  const db = initializeFirebase();
  const data = await fetchPaintings(db);

  // Export based on format
  if (values.format === 'json') {
    exportJSON(data, defaultOutput);
  } else if (values.format === 'csv') {
    exportCSV(data, defaultOutput);
  }

  console.log('\n✨ Export complete!\n');
  process.exit(0);
}

main();
