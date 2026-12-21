const fs=require('fs'); const source=fs.readFileSync('packages/focus/src/index.js','utf8');
if (source.includes('activateTimeout = setTimeout')) process.exit(0);
process.exit(1);
