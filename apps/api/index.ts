import "dotenv/config";
import jwt from "jsonwebtoken";
import express from "express";
const app = express();
import v1Router from "./routes/v1";
import cors from "cors";
app.use(cors());

app.use(express.json())

app.use("/api/v1", v1Router);

app.listen(3001, () => {
    console.log("server running on http://localhost:3001")
})