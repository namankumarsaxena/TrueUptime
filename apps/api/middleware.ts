import type { NextFunction, Request, Response } from "express";
import jwt from "jsonwebtoken";
import "dotenv/config";

export function authMiddleware(req: Request, res: Response, next: NextFunction) {
    const header = req.headers.authorization!;
    try {
        let data = jwt.verify(header, process.env.JWT_SECRET!)

        if (typeof data === "string" || !data.sub) {
            res.status(403).json({
                message: "Invalid token payload"
            });
            return;
        }

        req.userId = data.sub;
         next()
    } catch (e) {
        res.status(403).json({
            message: "Invalid or expired token"
        });
    }

}