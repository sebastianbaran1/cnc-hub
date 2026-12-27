import type { NextFunction, Request, Response } from "express";
import { auth } from "../config/auth.js";
import { fromNodeHeaders } from "better-auth/node";

export type RequestWithUser = Request & {
  user?: typeof auth.$Infer.Session.user;
};

export default async function requireContractor(
  req: RequestWithUser,
  res: Response,
  next: NextFunction,
) {
  try {
    const session = await auth.api.getSession({
      headers: fromNodeHeaders(req.headers),
    });
    if (!session) {
      res.status(401).json({ error: "Sesja jest nieważna" });
      return;
    }
    if (session.user.accountType !== "CONTRACTOR") {
      res.status(403).json({ error: "Brak uprawnień" });
      return;
    }
    req.user = session.user;
    next();
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Wewnętrzny błąd serwera" });
  }
}
