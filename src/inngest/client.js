import { Inngest, cron } from 'inngest';
import { reports } from '../reports/store.js';

export const inngest = new Inngest({ id: "report-api" });

const sayHello = inngest.createFunction(
    { id: "say-hello", triggers: [{ event: "test/hello" }] },
    async ({ event, step }) => {
        await step.sleep("wait-a-moment", "5s");
        return { message: "Hello from the background!" };
    }
);

const makeReport = inngest.createFunction(
    {
        id: "make-report",
        triggers: [{ event: "report/requested" }],
        retries: 2,
        onFailure: async ({ event, error }) => {
            const { id, topic } = event.data.event.data ?? {};
            if (!id) return;

            reports.set(id, {
                id,
                topic,
                status: "failed",
                error: error.message
            });
        }
    },
    async ({ event, step }) => {
        await step.sleep("do-the-slow-work", "8s");

        const { id, topic } = event.data;

        await step.run("build-report", async () => {

            if (topic === "fail") {
                throw new Error("The report oven is broken!");
            }

            reports.set(id, {
                id,
                topic,
                status: "done",
                result: `Here is your report about ${topic}`
            })

            return { message: "Report stored" }
        });
    }
);

const heartbeat = inngest.createFunction(
    { id: "heartbeat", triggers: [ cron("* * * * *") ] },
    async ({ step }) => {
        const allReports = Array.from(reports.values());
        
        const pendingCount = allReports.filter(
            report => report.status === "pending"
        ).length;
        const doneCount = allReports.filter(
            report => report.status === "done"
        ).length;
        const failedCount = allReports.filter(
            report => report.status === "failed"
        ).length;

        const summary = `Heartbeat: ${pendingCount} pending, ${doneCount} done, ${failedCount} failed`;
        console.log(summary);

        return {
            Pending: pendingCount,
            Done: doneCount,
            Failed: failedCount
        };
    }

)

export const functions = [
    sayHello,
    makeReport,
    heartbeat
];