// npm run seed: rebuild data/db.json from the seed (restart the API afterwards, or use Reset demo in the UI)
import { resetToSeed } from './store.js';
resetToSeed();
console.log('Demo data reset to Saturday 19:30.');
