
import Router from "express"
import { authMiddleware } from "../../middleware";
import { prismaClient } from "@repo/db/client";

const router  = Router();

router.get("/:websiteId", authMiddleware, async (req, res) => {
    const website = await prismaClient.website.findFirst({
        where: {
            userId: req.userId!,
            id: req.params.websiteId
        },
        include: {
            ticks: {
                orderBy: [{
                    createdAt: 'desc'
                }],
                take: 10
            }
        }
    })
    if (!website) {
        res.status(409).json({
            message: "Not found"
        })
        return;
    }
    res.json({
        url: website.url,
        id: website.id,
        userid: website.userId,
        ticks: website.ticks
    })
})

export default router;