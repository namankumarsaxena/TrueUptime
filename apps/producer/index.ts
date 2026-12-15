import { prismaClient } from '@repo/db/client';
import "dotenv/config";
import { xAddBulk } from 'redisstream/client';

async function main() {

    let websites = await prismaClient.website.findMany({
        select: {
            url: true,
            id: true
        }
    })

    console.log(websites.length)

    await xAddBulk(websites.map(w => ({
        url: w.url,
        id: w.id
    })))
   
}
    
    setInterval(() => {
        main()
     }, 3 * 1000 * 60)

main();