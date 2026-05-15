const http = require('http');
const https = require('https');
const fs = require('fs');
const path = require('path');

const PORT = 3000;

// --- CONFIG ---
const TELEGRAM_BOT_TOKEN = process.env.TELEGRAM_BOT_TOKEN;
const TELEGRAM_CHAT_ID = process.env.TELEGRAM_CHAT_ID;

// --- SERVER LOGIC ---
const server = http.createServer((req, res) => {
  if (req.method === 'POST' && req.url === '/api/notify') {
    let body = '';
    req.on('data', chunk => { body += chunk.toString(); });
    req.on('end', () => {
      try {
        const data = JSON.parse(body);
        const { answers, score, contact } = data;

        if (!TELEGRAM_BOT_TOKEN || !TELEGRAM_CHAT_ID) {
          console.warn("Telegram not configured");
          res.writeHead(200, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ success: true, message: "Mock success" }));
          return;
        }

        const message = `
🎯 *Новая заявка с сайта "Тонус"*
---
👤 *Клиент:* ${contact.name || "Не указано"}
📞 *Телефон:* ${contact.phone}
📅 *Дата:* ${contact.date}
⏰ *Время:* ${contact.time}
---
📊 *Результат теста:* ${score} баллов
---
❓ *Ответы:*
${answers.map((a, i) => `${i + 1}. ${a.question}: ${a.answer}`).join("\n")}
`;

        const tgReq = https.request({
          hostname: 'api.telegram.org',
          port: 443,
          path: `/bot${TELEGRAM_BOT_TOKEN}/sendMessage`,
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          }
        }, tgRes => {
          res.writeHead(200, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ success: true }));
        });

        tgReq.on('error', (e) => {
          console.error(e);
          res.writeHead(500);
          res.end(JSON.stringify({ error: "Failed to send message" }));
        });

        tgReq.write(JSON.stringify({
          chat_id: TELEGRAM_CHAT_ID,
          text: message,
          parse_mode: 'Markdown'
        }));
        tgReq.end();

      } catch (err) {
        res.writeHead(400);
        res.end(JSON.stringify({ error: "Invalid JSON" }));
      }
    });
  } else if (req.method === 'GET') {
    // Serve index.html for all GET requests (SPA style)
    fs.readFile(path.join(__dirname, 'index.html'), (err, content) => {
      if (err) {
        res.writeHead(500);
        res.end('Error loading index.html');
      } else {
        res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
        res.end(content);
      }
    });
  } else {
    res.writeHead(404);
    res.end('Not Found');
  }
});

server.listen(PORT, '0.0.0.0', () => {
  console.log(`Server running on port ${PORT}`);
});
