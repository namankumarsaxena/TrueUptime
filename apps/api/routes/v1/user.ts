
import Router from "express"
import { AuthInput } from "../../types";
import { prismaClient } from "@repo/db/client";
import jwt from "jsonwebtoken";
import { authMiddleware } from "../../middleware";

const router  = Router();

router.post("/signup", async (req, res) => {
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

router.post("/signin", async (req, res) => {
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


export default router;