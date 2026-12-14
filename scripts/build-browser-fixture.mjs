// Keep simulated services and all fixtures outside the deployable dist folder.
import { build } from 'vite';

process.env.VITE_SUPABASE_URL = 'https://isolated-workbench-qa.supabase.co';
process.env.VITE_SUPABASE_PUBLISHABLE_KEY = 'sb_publishable_localQA1234567890';
await build({ mode: 'test', envFile: false, build: { outDir: 'test-results/site' } });
