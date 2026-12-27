import type { Request, Response } from "express";
import { getDB } from "../../config/db.js";
import {
  CONTACT_COLLECTION,
  type ContactMessage,
} from "./contact.model.js";

export async function createContactMessage(req: Request, res: Response) {
  try {
    const { name, email, subject, message } = req.body ?? {};

    if (
      typeof name !== "string" ||
      typeof email !== "string" ||
      typeof subject !== "string" ||
      typeof message !== "string"
    ) {
      return res.status(400).json({
        success: false,
        message: "Please provide all contact form fields.",
      });
    }

    const cleanName = name.trim();
    const cleanEmail = email.trim().toLowerCase();
    const cleanSubject = subject.trim();
    const cleanMessage = message.trim();

    if (!cleanName || !cleanEmail || !cleanSubject || !cleanMessage) {
      return res.status(400).json({
        success: false,
        message: "All contact form fields are required.",
      });
    }

    if (cleanName.length > 100 || cleanSubject.length > 150) {
      return res.status(400).json({
        success: false,
        message: "Name or subject is too long.",
      });
    }

    if (
      cleanMessage.length < 10 ||
      cleanMessage.length > 3000 ||
      cleanEmail.length > 254 ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)
    ) {
      return res.status(400).json({
        success: false,
        message: "Please provide a valid email and message (10–3000 characters).",
      });
    }

    const contactMessage: ContactMessage = {
      name: cleanName,
      email: cleanEmail,
      subject: cleanSubject,
      message: cleanMessage,
      createdAt: new Date(),
    };

    await getDB()
      .collection<ContactMessage>(CONTACT_COLLECTION)
      .insertOne(contactMessage);

    return res.status(201).json({
      success: true,
      message: "Your message has been sent successfully. Thank you for contacting BloodLink!",
    });
  } catch (error) {
    console.error("Contact form submission failed:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to send your message right now. Please try again later.",
    });
  }
}
