import { writeFileSync } from 'node:fs';
writeFileSync('scripts/jobs4.json', JSON.stringify([
 ['URL status / redirect checker', String.raw`status (code )?checker|redirect (checker|chain|tracer)|http status|broken link|dead link|url (status|checker)`, 'backlink'],
 ['Hiring Cafe jobs', String.raw`hiring.?cafe`],
 ['Instahyre / India jobs', String.raw`instahyre|naukri`],
]));
