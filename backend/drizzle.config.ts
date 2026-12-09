import 'dotenv/config';
import { defineConfig } from 'drizzle-kit';

const config = defineConfig({

	schema : "./src/db/schema.ts",
	out : "",//dont need migrations, for now
	dialect : 'postgresql',
	dbCredentials : {
		url : process.env.DATABASE_URL!
	}

});

export default config;
