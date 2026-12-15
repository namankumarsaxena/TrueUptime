import { xAckBulk, xReadGroup } from "redisstream/client";
import axios from "axios";
import { prismaClient } from "@repo/db/client";
import "dotenv/config";

const REGION_ID = process.env.REGION_ID!;
const WORKER_ID = process.env.WORKER_ID!;

if (!REGION_ID) {
    throw new Error("Region not provided");
}

if (!WORKER_ID) {
    throw new Error("Worker ID not provided");
}

async function main() {
    while (true) {
        const response = await xReadGroup(
            REGION_ID,
            WORKER_ID
        );

        if (!response?.length) {
            continue;
        }

        const results = await Promise.allSettled(
            response.map(({ message }) =>
                fetchWebsite(message.url, message.id)
            )
        );

        const completed = response.filter(
            (_, index) =>
                results[index]?.status === "fulfilled"
        );

        await xAckBulk(
            REGION_ID,
            completed.map(({ id }) => id)
        );

        if (completed.length !== response.length) {
            console.error(
                "Some checks failed to save"
            );
        }
    }
}

async function fetchWebsite(
    url: string,
    websiteId: string
) {
    const startTime = Date.now();

    let status: "Up" | "Down" = "Up";

    try {
        await axios.get(url, {
            timeout: 10000,
            signal: AbortSignal.timeout(10000)
        });

    } catch {
        status = "Down";
    }

    const endTime = Date.now();

    await prismaClient.websiteTick.create({
        data: {
            response_time_ms: endTime - startTime,
            status,
            region_id: REGION_ID,
            website_id: websiteId
        }
    });
}

main().catch((error) => {
    console.error("Worker failed", error);
    process.exit(1);
});