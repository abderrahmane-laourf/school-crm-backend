import { db } from "./src/db/db"
import { users } from "./src/db/schema"
import bcrypt from "bcryptjs"

async function seed() {
    console.log("🌱 Seeding SuperAdmin...")

    const email = "superadmin@school.com"
    const password = "superpassword123"

    try {
        const hashedPassword = await bcrypt.hash(password, 10)

        const [newUser] = await db.insert(users).values({
            email,
            password: hashedPassword,
            role: "SuperAdmin",
        }).onConflictDoNothing({ target: users.email }).returning()

        if (newUser) {
            console.log("✅ SuperAdmin created successfully!")
            console.log(`📧 Email: ${email}`)
            console.log(`🔑 Password: ${password}`)
        } else {
            console.log("⚠️ SuperAdmin already exists or couldn't be created.")
        }
    } catch (error) {
        console.error("❌ Error seeding SuperAdmin:", error)
    } finally {
        process.exit(0)
    }
}

seed()
