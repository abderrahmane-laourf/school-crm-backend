import { db } from "../../db/db"
import { users, refreshTokens } from "../../db/schema"
import jwt from "jsonwebtoken"
import bcrypt from "bcryptjs"
import { eq, and, gt } from "drizzle-orm"
import { randomBytes } from "crypto"
import { sendOTPEmail } from "../../utils/email"

interface UserPayload {
    userId: number
    email: string
    role: string
}

const generateTokens = async (user: UserPayload) => {
    const accessTokenSecret = process.env.JWT_SECRET
    const refreshTokenSecret = process.env.REFRESH_TOKEN_SECRET

    if (!accessTokenSecret || !refreshTokenSecret) {
        throw new Error("Secrets are not defined in the environment")
    }

    const accessToken = jwt.sign(user, accessTokenSecret, { expiresIn: "15m" })
    const refreshToken = jwt.sign({ userId: user.userId }, refreshTokenSecret, { expiresIn: "7d" })

    // Save refresh token to database
    const expiresAt = new Date()
    expiresAt.setDate(expiresAt.getDate() + 7)

    await db.insert(refreshTokens).values({
        token: refreshToken,
        userId: user.userId,
        expiresAt: expiresAt,
    })

    return { accessToken, refreshToken }
}

export const login = async (email: string, password: string) => {
    try {
        const user = await db.query.users.findFirst({
            where: (users, { eq }) => eq(users.email, email),
        })

        if (!user) {
            return { error: "User not found" }
        }

        const valid = await bcrypt.compare(password, user.password)

        if (!valid) {
            return { error: "Invalid password" }
        }

        const tokens = await generateTokens({
            userId: user.id,
            email: user.email,
            role: user.role
        })

        return {
            ...tokens,
            user: { id: user.id, email: user.email, role: user.role }
        }
    } catch (error) {
        console.error("Database error in login service:", error)
        throw error
    }
}

export const register = async (userData: { email: string, password: string, role?: string }) => {
    try {
        // Check if user already exists
        const existingUser = await db.query.users.findFirst({
            where: (u, { eq }) => eq(u.email, userData.email),
        })

        if (existingUser) {
            return { error: "User already exists" }
        }

        // Hash password
        const hashedPassword = await bcrypt.hash(userData.password, 10)

        // Insert user
        const [newUser] = await db.insert(users).values({
            email: userData.email,
            password: hashedPassword,
            role: (userData.role as any) || "student",
        }).returning()

        return {
            message: "User registered successfully",
            user: { id: newUser.id, email: newUser.email, role: newUser.role }
        }
    } catch (error) {
        console.error("Database error in register service:", error)
        throw error
    }
}

export const refreshToken = async (token: string) => {
    const refreshTokenSecret = process.env.REFRESH_TOKEN_SECRET

    if (!refreshTokenSecret) {
        throw new Error("REFRESH_TOKEN_SECRET is not defined")
    }

    try {
        // 1. Verify token exists in DB
        const storedToken = await db.query.refreshTokens.findFirst({
            where: (rt, { eq }) => eq(rt.token, token),
        })

        if (!storedToken || storedToken.expiresAt < new Date()) {
            if (storedToken) {
                await db.delete(refreshTokens).where(eq(refreshTokens.id, storedToken.id))
            }
            return { error: "Invalid or expired refresh token" }
        }

        // 2. Verify JWT
        const payload = jwt.verify(token, refreshTokenSecret) as { userId: number }
        
        const user = await db.query.users.findFirst({
            where: (users, { eq }) => eq(users.id, payload.userId),
        })

        if (!user) {
            return { error: "User not found" }
        }

        // 3. Delete old token (Rotation)
        await db.delete(refreshTokens).where(eq(refreshTokens.id, storedToken.id))

        // 4. Generate new tokens
        return await generateTokens({
            userId: user.id,
            email: user.email,
            role: user.role
        })
    } catch (error) {
        return { error: "Invalid refresh token" }
    }
}

export const logout = async (token: string) => {
    if (token) {
        await db.delete(refreshTokens).where(eq(refreshTokens.token, token))
    }
}

export const forgotPassword = async (email: string) => {
    const user = await db.query.users.findFirst({
        where: (u, { eq }) => eq(u.email, email),
    })

    if (!user) {
        return { error: "User not found" }
    }

    // Generate 6-digit OTP
    const otp = Math.floor(100000 + Math.random() * 900000).toString()
    const otpExpires = new Date(Date.now() + 10 * 60 * 1000) // 10 minutes from now

    await db.update(users)
        .set({
            otp: otp,
            otpExpires: otpExpires,
        })
        .where(eq(users.id, user.id))

    // Send email via Mailtrap
    await sendOTPEmail(email, otp)

    return { message: "OTP sent to your email" }
}

export const resetPassword = async (otp: string, email: string, newPassword: string) => {
    const user = await db.query.users.findFirst({
        where: (u, { and, eq, gt }) => and(
            eq(u.email, email),
            eq(u.otp, otp),
            gt(u.otpExpires, new Date())
        ),
    })

    if (!user) {
        return { error: "Invalid or expired OTP" }
    }

    const hashedPassword = await bcrypt.hash(newPassword, 10)

    await db.update(users)
        .set({
            password: hashedPassword,
            otp: null,
            otpExpires: null,
        })
        .where(eq(users.id, user.id))

    return { message: "Password reset successfully" }
}
