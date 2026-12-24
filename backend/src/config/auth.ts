import { betterAuth } from "better-auth";
import prisma from "./db.js";
import { prismaAdapter } from "better-auth/adapters/prisma";

export const auth = betterAuth({
  database: prismaAdapter(prisma, { provider: "postgresql" }),
  emailAndPassword: { enabled: true },
  trustedOrigins: ["http://localhost:5173"],
  user: {
    additionalFields: {
      accountType: {
        type: ["CLIENT", "CONTRACTOR"],
        required: true,
        input: true,
        returned: true,
      },
      phone: {
        type: "string",
        required: true,
        input: true,
        returned: true,
      },
    },
  },
});
