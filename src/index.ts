import { Hono } from "hono"
import { logger } from "hono/logger"
import { cors } from "hono/cors"
import authRoutes from "./modules/auth/auth.routes"

const app = new Hono()

// Middleware
app.use("*", logger())
app.use("*", cors())

// Routes
app.route("/api/auth", authRoutes)

// Default route
app.get("/", (c) => c.text("School CRM API is running!"))

const port = process.env.PORT || 3000

export default {
  port,
  fetch: app.fetch,
}
