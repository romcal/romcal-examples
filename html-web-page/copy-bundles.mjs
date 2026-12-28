import { copyFileSync } from 'node:fs';

// Resolve each package from this workspace, including when npm hoists it to the root.
copyFileSync(new URL('../iife/romcal.js', import.meta.resolve('romcal')), 'public/romcal/romcal.js');
copyFileSync(new URL('../iife/fr.js', import.meta.resolve('@romcal/calendar.france')), 'public/romcal/fr.js');
