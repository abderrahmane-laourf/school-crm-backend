import { Hono } from "hono"
import { login, refresh, logout, forgotPassword, resetPassword } from "./auth.controller"
import { authMiddleware, roleMiddleware } from "../../middleware/auth.middleware"

const authRoutes = new Hono()

authRoutes.post("/login", login)
authRoutes.post("/refresh", refresh)
authRoutes.post("/logout", logout)
authRoutes.post("/forgot-password", forgotPassword)
authRoutes.post("/reset-password", resetPassword)

// Example of a protected route
authRoutes.get("/me", authMiddleware, (c) => {
    const user = c.get("user")
    return c.json({ user })
})

// Route for SuperAdmin only
authRoutes.get("/super-admin-only", authMiddleware, roleMiddleware(["SuperAdmin"]), (c) => {
    return c.json({ message: "Welcome, SuperAdmin! You have full access." })
})
export default authRoutes
