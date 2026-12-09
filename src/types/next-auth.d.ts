import type { Rol } from "@prisma/client";
import type { DefaultSession } from "next-auth";
import type { DefaultJWT } from "next-auth/jwt";

declare module "next-auth" {
  interface User {
    id: string;
    nombre: string;
    email: string;
    rol: Rol;
    bodegaId: string | null;
  }

  interface Session {
    user: {
      id: string;
      nombre: string;
      email: string;
      rol: Rol;
      bodegaId: string | null;
    } & DefaultSession["user"];
  }
}

declare module "next-auth/jwt" {
  interface JWT extends DefaultJWT {
    id: string;
    nombre: string;
    rol: Rol;
    bodegaId: string | null;
  }
}
