import 'dotenv/config';
import express from 'express';
import { serve } from 'inngest/express';
import { inngest, functions } from './inngest/client.js';
import { reports } from './reports/store.js';
import { randomUUID } from 'node:crypto';

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());

app.get('/health', (req, res) => {
    res.json({ status: 'ok' });
});

app.use("/api/inngest", serve({ client: inngest, functions }));

app.post("/reports", async function (req, res) {
    try {
        const { topic } = req.body ?? {};

        if (typeof topic !== "string" || topic.trim() === "") {
            return res.status(400).json({
                error: "Topic cannot be empty"
            });
        }

        const id = randomUUID();
        const data = {
            id,
            topic,
            status : "pending"
        }

        reports.set(id, data);

        await inngest.send({
            name: "report/requested",
            data
        })

        res.status(202).json({
            id,
            status: "pending"
        });
    } catch (err) {
        return res.status(500).json({
            error: "Internal server error"
        });
    }
});

app.get("/reports/:id", function (req, res) {
    try {
        const { id } = req.params;

        if (!reports.has(id)) {
            return res.status(404).json({
                error: "Unknown id"
            });
        }

        const report = reports.get(id);

        return res.status(200).json(report);

    } catch (err) {
        return res.status(500).json({
            error: "Internal server error"
        });
    }
});

app.listen(PORT, () => {
    console.log(`Server is running on http://localhost:${PORT}`);
});