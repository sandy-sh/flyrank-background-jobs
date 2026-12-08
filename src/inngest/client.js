import { Inngest } from 'inngest';

export const inngest = new Inngest({ id: "report-api" });

const sayHello = inngest.createFunction(
    { id: "say-hello", triggers: [{ event: "test/hello" }] },
    async ({ event, step }) => {
        await step.sleep("wait-a-moment", "5s");
        return { message: "Hello from the background!" };
    },
);

export const functions = [
    sayHello
];