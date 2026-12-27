import type { NextFunction, Request, Response } from "express";
import { auth } from "../config/auth.js";

export async function requireAuth(
  req: Request,
  res: Response,
  next: NextFunction
) {
  try {
    const headers = new Headers();

    for (const [key, value] of Object.entries(req.headers)) {
      if (Array.isArray(value)) {
        value.forEach((item) => headers.append(key, item));
      } else if (value !== undefined) {
        headers.set(key, value);
      }
    }

    const session = await auth.api.getSession({
      headers,
    });

    if (!session) {
      res.status(401).json({
        success: false,
        message: "Authentication required",
      });
      return;
    }

    res.locals.user = session.user;
    next();
  } catch (error) {
    console.error("Authentication middleware error:", error);

    res.status(401).json({
      success: false,
      message: "Unable to verify your session",
    });
  }
}

export function requireAdmin(
  req: Request,
  res: Response,
  next: NextFunction
) {
  const user = res.locals.user as { role?: string } | undefined;

  if (!user || user.role !== "admin") {
    res.status(403).json({
      success: false,
      message: "Admin access required",
    });
    return;
  }

  next();
}

export function requireAdminOrVolunteer(
  req: Request,
  res: Response,
  next: NextFunction
) {
  const user = res.locals.user as { role?: string } | undefined;
  const role = user?.role?.toLowerCase();

  if (role !== "admin" && role !== "volunteer") {
    res.status(403).json({
      success: false,
      message: "Admin or volunteer access required",
    });
    return;
  }

  next();
}
