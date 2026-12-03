import app from './app.js';
import { ensureDemoPasswordHashes } from './auth.js';
import { pool } from './db.js';

const PORT = Number(process.env.PORT || 3000);

await ensureDemoPasswordHashes();

const server = app.listen(PORT, () => {
  console.log(`Uygulama çalışıyor: http://localhost:${PORT}`);
});

function shutdown(signal) {
  console.log(`\n${signal} alındı, sunucu kapatılıyor...`);
  server.close(async () => {
    try {
      await pool.end();
    } catch (err) {
      console.error('Veri tabanı havuzu kapatılırken hata:', err);
    }
    process.exit(0);
  });
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));
