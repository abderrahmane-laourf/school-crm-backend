import { Context, Next } from "hono"
import { getCookie } from "hono/cookie"
import jwt from "jsonwebtoken"

interface JWTPayload {
    userId: number
    email: string
    role: string
}

export const authMiddleware = async (c: Context, next: Next) => {
    const authHeader = c.req.header("Authorization")

    if (!authHeader || !authHeader.startsWith("Bearer ")) {
        return c.json({ error: "Unauthorized: No token provided" }, 401)
    }

    const token = authHeader.split(" ")[1]

    const jwtSecret = process.env.JWT_SECRET

    if (!jwtSecret) {
        throw new Error("JWT_SECRET is not defined in the environment")
    }

    try {
        const payload = jwt.verify(token, jwtSecret) as JWTPayload
        c.set("user", payload)
        await next()
    } catch (error) {
        return c.json({ error: "Unauthorized: Invalid token" }, 401)
    }
}

export const roleMiddleware = (allowedRoles: string[]) => {
    return async (c: Context, next: Next) => {
        const user = c.get("user") as JWTPayload

        if (!user || !allowedRoles.includes(user.role)) {
            return c.json({ error: "Forbidden: You don't have permission to access this resource" }, 403)
        }

        await next()
    }
}
