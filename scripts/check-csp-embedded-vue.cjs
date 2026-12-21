const fs = require('fs');
const file = process.argv[2];
if (!file) process.exit(2);
const source = fs.readFileSync(file, 'utf8');
if (/@vue\/(?:reactivity|shared) v3\.5\.4[0-5]\b/.test(source)) process.exit(1);
if (!/@vue\/(?:reactivity|shared) v3\.5\.4[6-9]\b/.test(source)) process.exit(1);
