import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const serverRoot = path.resolve(__dirname, '..');
const projectRoot = path.resolve(serverRoot, '..');

export function loadEnvironment() {
  const serverEnvPath = path.join(serverRoot, '.env');
  const rootEnvPath = path.join(projectRoot, '.env');

  if (fs.existsSync(serverEnvPath)) {
    dotenv.config({ path: serverEnvPath });
  }
  if (fs.existsSync(rootEnvPath)) {
    dotenv.config({ path: rootEnvPath });
  }

  // Safely support a root .env line containing a bare mongodb URI if MONGO_URI key was omitted
  if (!process.env.MONGO_URI && fs.existsSync(rootEnvPath)) {
    const lines = fs.readFileSync(rootEnvPath, 'utf8').split(/\r?\n/);
    const bareUriLine = lines.find((line) => /^mongodb(\+srv)?:\/\//.test(line.trim()));
    if (bareUriLine) {
      process.env.MONGO_URI = bareUriLine.trim();
    }
  }
}

