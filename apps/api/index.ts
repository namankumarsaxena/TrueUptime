import "dotenv/config";
import jwt from "jsonwebtoken";
import express from "express";
const app = express();
import v1Router from "./routes/v1";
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
        userid: website.userId,
         ticks: website.ticks
    })
})

app.post("/user/signup", async (req, res) => {
    const data = AuthInput.safeParse(req.body);

    if (!data.success || !data.data.username.trim()
        || !data.data.password) {
        res.status(400).json({
            message: "Invalid inputs"
        });
        return;
    }

    const { username, password } = data.data;

    const hashedPassword = await Bun.password.hash(
        password,
        "argon2id"
    );

    try {
        const user = await prismaClient.user.create({
            data: {
                username,
                password: hashedPassword,
                passwordHashed: true
            }
        });

        res.status(200).json({
            id: user.id
        });

    } catch (error) {
        if (
            error instanceof Error &&
            "code" in error &&
            error.code === "P2002"
        ) {
            res.status(409).json({
                message: "Username already exists"
            });
            return;
        }

        res.status(500).json({
            message: "Internal server error"
        });
    }
});

app.post("/user/signin", async (req, res) => {
    const data = AuthInput.safeParse(req.body);

    if (!data.success) {
        res.status(400).json({
            message: "Invalid inputs"
        });
        return;
    }

    const user = await prismaClient.user.findUnique({
        where: {
            username: data.data.username
        }
    });

    if (!user?.passwordHashed) {
        res.status(401).json({
            message: "Invalid credentials"
        });
        return;
    }

    const isValidPassword = await Bun.password.verify(
        data.data.password,
        user.password
    );

    if (!isValidPassword) {
        res.status(401).json({
            message: "Invalid credentials"
        });
        return;
    }

    const token = jwt.sign(
        { sub: user.id },
        process.env.JWT_SECRET!
    );

    res.json({
        jwt: token
    });
});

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