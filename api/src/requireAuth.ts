import jwt, { JwtPayload } from "jsonwebtoken";
import { Request, Response, NextFunction } from "express";

const JWT_SECRET = process.env.JWT_SECRET || "dev-secret";

export default function requireAuth(
  req: Request,
  res: Response,
  next: NextFunction
) {
  const token = req.cookies?.token;
  if (!token) return res.status(401).json({ message: "No autenticado" });

  try {
    const decoded = jwt.verify(token, JWT_SECRET) as JwtPayload | string;
    const sub = typeof decoded === "string" ? undefined : decoded.sub;

    if (!sub || typeof sub !== "string") {
      return res.status(401).json({ message: "Token Invalido" });
    }

    req.userId = sub;
    next();
  } catch {
    return res.status(401).json({ message: "token invalido" });
  }
}
