import { Inngest } from 'inngest';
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
    { id: "make-report", triggers: [{ event: "report/requested" }], retries: 2 },
    async ({ event, step}) => {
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

export const functions = [
    sayHello,
    makeReport
];