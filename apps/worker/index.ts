import { xAck, xReadGroup } from "redisstream/client"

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

import axios from 'axios'

async function main() {
    while(1) {

        xAck(REGION_ID)
    }
    
}

main();