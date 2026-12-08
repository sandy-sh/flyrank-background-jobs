import 'dotenv/config';
import express from 'express';
import { serve } from 'inngest/express';
import { inngest, functions } from './inngest/client.js';

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());

app.get('/health', (req, res) => {
    res.json({ status: 'ok' });
});

app.use("/api/inngest", serve({ client: inngest, functions }));

app.listen(PORT, () => {
    console.log(`Server is running on http://localhost:${PORT}`);
});