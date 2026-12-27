
import Router from "express"
import { prismaClient } from "@repo/db/client"
import { authMiddleware } from "../../middleware";

const router  = Router();

router.get("/", authMiddleware, async (req, res) => {
    const websites = await prismaClient.website.findMany({
        where: {
            userId: req.userId
        },
        include: {
            ticks: {
                orderBy: [{
                    createdAt : 'desc'
            }],
            take:1
        }
    }
    })

    res.json({
        websites
    })
})

export default router;