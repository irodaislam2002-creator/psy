import { getDb } from '../lib/db/client';

getDb()
  .then(() => console.warn('БД готова: схема создана, контент засеян.'))
  .catch((e) => {
    console.error(e);
    process.exit(1);
  });
