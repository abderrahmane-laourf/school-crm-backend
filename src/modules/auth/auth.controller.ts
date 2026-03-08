import { Context } from "hono"
import { login as loginService, refreshToken as refreshService, logout as logoutService, register as registerService, forgotPassword as forgotPasswordService, resetPassword as resetPasswordService } from "./auth.service"
import { setCookie, deleteCookie, getCookie } from "hono/cookie"

export const login = async (c: Context) => {
    try {
        const { email, password } = await c.req.json()

        if (!email || !password) {
            return c.json({ error: "Email and password are required" }, 400)
        }

        const result = await loginService(email, password)

        if ("error" in result) {
            return c.json({ error: result.error }, 401)
        }

        return c.json({
            message: "Login successful",
            user: result.user,
            accessToken: result.accessToken,
            refreshToken: result.refreshToken
        })
    } catch (error) {
        console.error("Login error details:", error)
        return c.json({ error: "Internal server error", details: error instanceof Error ? error.message : String(error) }, 500)
    }
}

export const refresh = async (c: Context) => {
    try {
        const { refreshToken } = await c.req.json()

        if (!refreshToken) {
            return c.json({ error: "No refresh token provided" }, 401)
        }

        const result = await refreshService(refreshToken)

        if ("error" in result) {
            return c.json({ error: result.error }, 401)
        }

        return c.json({
            message: "Token refreshed",
            accessToken: result.accessToken,
            refreshToken: result.refreshToken
        })
    } catch (error) {
        console.error("Refresh token error details:", error)
        return c.json({ error: "Internal server error", details: error instanceof Error ? error.message : String(error) }, 500)
    }
}

export const logout = async (c: Context) => {
    try {
        const { refreshToken } = await c.req.json()
        if (refreshToken) {
            await logoutService(refreshToken)
        }
        return c.json({ message: "Logged out successfully" })
    } catch (error) {
        console.error("Logout error details:", error)
        return c.json({ error: "Internal server error" }, 500)
    }
}

export const forgotPassword = async (c: Context) => {
    try {
        const { email } = await c.req.json()
        if (!email) return c.json({ error: "Email is required" }, 400)

        const result = await forgotPasswordService(email)
        if ("error" in result) return c.json({ error: result.error }, 404)

        return c.json(result)
    } catch (error) {
        console.error("Forgot password error:", error)
        return c.json({ error: "Internal server error", details: error instanceof Error ? error.message : String(error) }, 500)
    }
}

export const resetPassword = async (c: Context) => {
    try {
        const { email, otp, newPassword } = await c.req.json()
        if (!email || !otp || !newPassword) return c.json({ error: "Email, OTP and new password are required" }, 400)

        const result = await resetPasswordService(otp, email, newPassword)
        if ("error" in result) return c.json({ error: result.error }, 400)

        return c.json(result)
    } catch (error) {
        console.error("Reset password error:", error)
        return c.json({ error: "Internal server error", details: error instanceof Error ? error.message : String(error) }, 500)
    }
}
