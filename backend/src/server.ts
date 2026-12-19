import { connectDatabase } from './config/db.js';
import { env } from './config/env.js';
import { createApp } from './app.js';
import { ensureDefaultOwnerSeed } from './modules/auth/auth.service.js';

async function bootstrap() {
  const db = await connectDatabase();
  const seed = await ensureDefaultOwnerSeed();

  const app = createApp();
  app.listen(env.PORT, () => {
    console.log(`[Happy Farm API] Running on http://localhost:${env.PORT}`);
    console.log(`[Happy Farm API] Database mode: ${db.mode}`);
    if (seed.created) {
      console.log(
        `[Happy Farm API] Initial OWNER account created -> username: "${seed.username}"`
      );
    }
  });
}

bootstrap().catch((err) => {
  console.error('[Happy Farm API] Failed to start:', err);
  process.exit(1);
});

