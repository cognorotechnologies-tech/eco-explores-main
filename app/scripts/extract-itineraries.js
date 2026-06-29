const mammoth = require('mammoth');
const fs = require('fs');
const path = require('path');

const dir = path.resolve(__dirname, '../../itinerary');
const outDir = path.resolve(__dirname, '../itinerary-text');

if (!fs.existsSync(outDir)) fs.mkdirSync(outDir, { recursive: true });

async function main() {
  const files = fs.readdirSync(dir).filter(f => f.endsWith('.docx'));
  console.log(`Found ${files.length} docx files\n`);

  for (const file of files) {
    const filePath = path.join(dir, file);
    try {
      const result = await mammoth.extractRawText({ path: filePath });
      const outFile = path.join(outDir, file.replace('.docx', '.txt'));
      fs.writeFileSync(outFile, result.value);
      console.log(`✓ ${file} (${result.value.length} chars)`);
    } catch (err) {
      console.error(`✗ ${file}: ${err.message}`);
    }
  }
  console.log('\nDone! Text files saved to:', outDir);
}

main();
