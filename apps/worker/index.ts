import { xAckBulk, xReadGroup } from "redisstream/client"
import axios from 'axios'
import {prismaClient} from "@repo/db/client"

const REGION_ID = process.env.REGION_ID!;
const WORKER_ID = process.env.WORKER_ID!;

//18e69ed7-12c7-4cb2-baf9-ed34c7c18962 - india
//72066fb8-0fde-4318-9619-ea9d51d4694b - usa
//cbc52f5a-3f46-4604-a6f4-f418a6c7b9af - africa

if (!REGION_ID) {
    throw new Error("Region not provided");
}

if (!WORKER_ID) {
    throw new Error("Region not provided");
}

async function main() {
    while(1) {
        const response = await xReadGroup(REGION_ID, WORKER_ID);

        if(!response) {
            continue;
        }

        let promise = response.map(({message}) => fetchWebsite(message.url, message.id))
        await Promise.all(promise);

        xAckBulk(REGION_ID, response.map(({id}) => id))
    }
    
}

async function fetchWebsite(url: string, websiteId:string) {
    return new Promise<void>((resolve, reject) => {
        const startTime = Date.now();

        axios.get(url)
            .then(async () => {
                const endTime = Date.now();
                await prismaClient.websiteTick.create({
                    data: {
                        response_time_ms: endTime - startTime,
                        status: "Up",
                        region_id: REGION_ID,
                        website_id:websiteId
                    }
                })
                resolve()
            })
            .catch(async () => {
                const endTime = Date.now();
                await prismaClient.websiteTick.create({
                    data: {
                        response_time_ms: endTime - startTime,
                        status: "Down",
                        region_id: REGION_ID,
                        website_id: websiteId
                    }
                })
                resolve()
            })
    })
}

main();