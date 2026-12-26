
import Router from "express"
import usersRouter from "./user"
import websiteRouter from "./website"
import statusRouter from "./status"
const router  = Router();

router.use("/user", usersRouter)
router.use("/website", websiteRouter)
router.use("/status", statusRouter)
router.use("/")

export default router;