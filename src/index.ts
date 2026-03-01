import "dotenv/config";
import nodemailer from "nodemailer";
import http from "http";

const transporter = nodemailer.createTransport({
  service: "gmail",
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS,
  },
});

// Definición de tools
const tools = [
  {
    name: "send_email",
    description: "Envía un correo electrónico",
    inputSchema: {
      type: "object",
      properties: {
        to:      { type: "string", description: "Email destino" },
        subject: { type: "string", description: "Asunto" },
        body:    { type: "string", description: "Cuerpo del mensaje" },
        cc:      { type: "string", description: "CC opcional" }
      },
      required: ["to", "subject", "body"]
    }
  }
];

// Handler de tools
async function handleTool(name: string, args: any) {
  if (name === "send_email") {
    const { to, subject, body, cc } = args;
    await transporter.sendMail({
      from: process.env.EMAIL_USER,
      to, subject,
      text: body,
      ...(cc && { cc })
    });
    return { content: [{ type: "text", text: `✓ Email enviado a ${to}` }] };
  }
  throw new Error(`Tool no encontrada: ${name}`);
}

// HTTP Server
const httpServer = http.createServer((req, res) => {
  if (req.method !== "POST") {
    res.writeHead(405);
    res.end("Method Not Allowed");
    return;
  }

  let body = "";
  req.on("data", chunk => { body += chunk.toString(); });
  req.on("end", async () => {
    try {
      const { method, params, id } = JSON.parse(body);

      if (method === "tools/list") {
        res.writeHead(200, { "Content-Type": "application/json" });
        res.end(JSON.stringify({
          jsonrpc: "2.0", id,
          result: { tools }
        }));
        return;
      }

      if (method === "tools/call") {
        const result = await handleTool(params.name, params.arguments);
        res.writeHead(200, { "Content-Type": "application/json" });
        res.end(JSON.stringify({
          jsonrpc: "2.0", id,
          result
        }));
        return;
      }

      res.writeHead(404, { "Content-Type": "application/json" });
      res.end(JSON.stringify({ error: "Method not found" }));

    } catch (err) {
      res.writeHead(500, { "Content-Type": "application/json" });
      res.end(JSON.stringify({ error: String(err) }));
    }
  });
});

httpServer.listen(3001, "127.0.0.1", () => {
  console.error("MCP corriendo en http://127.0.0.1:3001");
});
