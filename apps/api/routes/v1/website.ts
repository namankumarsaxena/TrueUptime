
import Router from "express"
import { prismaClient } from "@repo/db/client"
import { authMiddleware } from "../../middleware";

const router  = Router();

router.post("/", authMiddleware, async (req, res) => {
    if (!req.body.url) {
        res.status(411).json({})
        return
    }
    const website = await prismaClient.website.create({
        data: {
            url: req.body.url,
            timeAdded: new Date(),
            userId: req.userId!
        }
    })

    res.json({
        id: website.id
    })
})


export default router;