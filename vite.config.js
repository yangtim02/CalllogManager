import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [
    react(),
    {
      name: 'api-middleware',
      configureServer(server) {
        server.middlewares.use((req, res, next) => {
          if (req.method === 'POST' && req.url === '/api/upload-log') {
            let body = '';
            
            // Read incoming request stream
            req.on('data', chunk => {
              body += chunk.toString();
            });

            req.on('end', () => {
              try {
                if (!body) {
                  res.statusCode = 400;
                  res.setHeader('Content-Type', 'application/json');
                  res.end(JSON.stringify({ success: false, message: 'Empty request body' }));
                  return;
                }

                const data = JSON.parse(body);
                const { id, caller, called, category, date, time, duration, messages, audioBase64 } = data;

                if (!id || !caller || !called || !messages) {
                  res.statusCode = 400;
                  res.setHeader('Content-Type', 'application/json');
                  res.end(JSON.stringify({ success: false, message: 'Missing required fields: id, caller, called, messages' }));
                  return;
                }

                // Sanitize caller and called to pure digits
                const cleanCaller = caller.replace(/\D/g, '');
                const cleanCalled = called.replace(/\D/g, '');

                // 1. Process base64 audio and save to public/sound/
                const soundDir = path.resolve(__dirname, 'public/sound');
                if (!fs.existsSync(soundDir)) {
                  fs.mkdirSync(soundDir, { recursive: true });
                }

                if (audioBase64) {
                  const audioBuffer = Buffer.from(audioBase64, 'base64');
                  fs.writeFileSync(path.join(soundDir, `${id}.wav`), audioBuffer);
                } else {
                  // If no audio is uploaded, copy LOG-001.wav as a default placeholder
                  const defaultAudio = path.join(soundDir, 'LOG-001.wav');
                  if (fs.existsSync(defaultAudio)) {
                    fs.copyFileSync(defaultAudio, path.join(soundDir, `${id}.wav`));
                  }
                }

                // 2. Save metadata to public/sound/external_logs.json
                const externalLogsPath = path.join(soundDir, 'external_logs.json');
                let externalLogs = [];
                if (fs.existsSync(externalLogsPath)) {
                  try {
                    externalLogs = JSON.parse(fs.readFileSync(externalLogsPath, 'utf8'));
                  } catch (e) {
                    externalLogs = [];
                  }
                }

                // Remove duplicate if ID already exists
                externalLogs = externalLogs.filter(log => log.id !== id);

                externalLogs.push({
                  id,
                  caller: cleanCaller,
                  called: cleanCalled,
                  category: category || '一般通話',
                  date: date || new Date().toISOString().split('T')[0],
                  time: time || new Date().toTimeString().split(' ')[0],
                  duration: duration || '0m 10s',
                  status: '已接通',
                  messages: messages
                });

                fs.writeFileSync(externalLogsPath, JSON.stringify(externalLogs, null, 2));

                res.statusCode = 200;
                res.setHeader('Content-Type', 'application/json');
                res.end(JSON.stringify({ success: true, message: `Log ${id} uploaded and stored successfully` }));
              } catch (err) {
                res.statusCode = 500;
                res.setHeader('Content-Type', 'application/json');
                res.end(JSON.stringify({ success: false, message: 'Failed to process API request: ' + err.message }));
              }
            });
          } else {
            next();
          }
        });
      }
    }
  ],
  server: {
    port: 3000,
    host: true
  }
});
