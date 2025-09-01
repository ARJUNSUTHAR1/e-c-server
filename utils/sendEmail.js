import nodemailer from "nodemailer";

export default async function sendEmail(email, subject, message) {
	try {
		const transporter = nodemailer.createTransport({
			service: process.env.SERVICE,
			port: Number(process.env.EMAIL_PORT),
			secure: Boolean(process.env.SECURE),
			auth: {
				user: process.env.USER,
				pass: process.env.PASS,
			},
			logger: true,
			debug: true,
		});


		await transporter.sendMail({
			from: process.env.USER,
			to: email,
			subject: subject,
			html: message, // 👈 Send as HTML instead of plain text
		});

		console.log("email sent successfully");
	} catch (error) {
		console.log("email not sent!");
		console.log(error);
		return error;
	}
}
