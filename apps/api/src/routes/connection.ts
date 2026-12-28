import { Router } from "express";
import {
  CreateConnectionBodySchema,
  TestConnectionBodySchema,
  UpdateConnectionBodySchema,
} from "@tuple/contracts";
import * as connectionController from "../controllers/connection";
import { authenticate } from "../middleware/auth";
import { connectionLimiter } from "../middleware/rateLimits";
import { validate } from "../middleware/validate";
import { asyncHandler } from "../lib/asyncHandler";
import { objectIdParam } from "../lib/objectId";

const router = Router();

// All connection routes are protected
router.use(authenticate);
objectIdParam(router, "id");

router.get("/sheets/service-account", asyncHandler(connectionController.getSheetsServiceAccount));
router.post("/sample", connectionLimiter, asyncHandler(connectionController.createSampleConnection));
router.post("/test", connectionLimiter, validate({ body: TestConnectionBodySchema }), asyncHandler(connectionController.testConnection));
router.post("/", connectionLimiter, validate({ body: CreateConnectionBodySchema }), asyncHandler(connectionController.createConnection));
router.get("/", asyncHandler(connectionController.getConnections));
router.get("/:id", asyncHandler(connectionController.getConnection));
router.patch("/:id", validate({ body: UpdateConnectionBodySchema }), asyncHandler(connectionController.updateConnection));
router.post("/:id/refresh", asyncHandler(connectionController.refreshConnection));
router.delete("/:id", asyncHandler(connectionController.deleteConnection));

export default router;
