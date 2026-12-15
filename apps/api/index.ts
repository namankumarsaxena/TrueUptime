import "dotenv/config";
import jwt from "jsonwebtoken"
import express from "express"
const app = express();
import v1Router from "./routes/v1"
import { prismaClient } from "@repo/db/client";
import cors from "cors";
import { AuthInput } from "./types";
import { authMiddleware } from "./middleware";
app.use(cors());

app.use(express.json())

// app.use("/api/v1", v1Router);

app.post("/website", authMiddleware, async (req, res) => {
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

app.get("/status/:websiteId", authMiddleware, async (req, res) => {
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
        userid: website.userId
    })
})

app.post("/user/signup", async (req, res) => {
    const data = AuthInput.safeParse(req.body);
    if (!data.success) {
        res.status(403).send("")
        return;
    }
    try {
        let user = await prismaClient.user.create({
            data: {
                username: data.data.username,
                password: data.data.password
            }
        })
        res.json({
            id: user.id
        })
    } catch(e) {
        res.status(403).json({
            message: "User already exist"
        })
    }
})

app.post("/user/signin", async (req, res) => {
    const data = AuthInput.safeParse(req.body);
    if (!data.success) {
        res.status(403).send("")
        return;
    }
    let user = await prismaClient.user.findFirst({
        where: {
            username: data.data.username
        }
    })
    if (user?.password !== data.data.password) {
        res.status(403).json({
            message: "Wrong password"
        })
        return;
    }
    let token = jwt.sign({
        sub: user.id
    }, process.env.JWT_SECRET!)
    res.json({
        jwt:token
    })
})

app.get("/websites", authMiddleware, async (req, res) => {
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

app.listen(3001, () => {
    console.log("server running on http://localhost:3001")
})