import nodemailer from "nodemailer"

const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST,
  port: Number(process.env.SMTP_PORT),
  auth: {
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS,
  },
})

export const sendOTPEmail = async (to: string, otp: string) => {
  const mailOptions = {
    from: `"School CRM" <${process.env.EMAIL_FROM}>`,
    to,
    subject: "Your Password Reset OTP",
    text: `Your password reset OTP is: ${otp}. It is valid for 10 minutes.`,
    html: `
      <div style="font-family: sans-serif; max-width: 600px; margin: auto;">
        <h2 style="color: #333;">Password Reset Request</h2>
        <p>You requested a password reset. Use the following OTP to reset your password:</p>
        <div style="font-size: 24px; font-weight: bold; padding: 10px; background: #f4f4f4; text-align: center; border-radius: 5px;">
          ${otp}
        </div>
        <p>This OTP is valid for <strong>10 minutes</strong>. If you didn't request this, please ignore this email.</p>
      </div>
    `,
  }

  try {
    await transporter.sendMail(mailOptions)
    console.log(`✅ OTP Email sent to ${to}`)
  } catch (error) {
    console.error("❌ Error sending email:", error)
    throw new Error("Failed to send OTP email")
  }
}
