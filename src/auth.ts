import bcrypt from "bcryptjs";
import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";
import { z } from "zod";
import { prisma } from "@/lib/prisma";

const loginSchema = z.object({
  email: z.string().trim().email("Correo electrónico inválido"),
  password: z.string().min(1, "La contraseña es requerida"),
});

export const { handlers, auth, signIn, signOut } = NextAuth({
  session: {
    strategy: "jwt",
    maxAge: 8 * 60 * 60, // 8 horas máximas de sesión
  },
  pages: {
    signIn: "/login",
  },
  providers: [
    Credentials({
      name: "Credenciales",
      credentials: {
        email: { label: "Correo", type: "email" },
        password: { label: "Contraseña", type: "password" },
      },
      async authorize(rawCredentials) {
        const parsed = loginSchema.safeParse(rawCredentials);
        if (!parsed.success) {
          return null;
        }

        const email = parsed.data.email.toLowerCase();
        const usuario = await prisma.usuario.findUnique({
          where: { email },
          select: {
            id: true,
            nombre: true,
            email: true,
            passwordHash: true,
            rol: true,
            activo: true,
            bodegaId: true,
          },
        });

        if (!usuario || !usuario.activo) {
          return null;
        }

        const passwordValida = await bcrypt.compare(
          parsed.data.password,
          usuario.passwordHash
        );
        if (!passwordValida) {
          return null;
        }

        await prisma.usuario.update({
          where: { id: usuario.id },
          data: { lastActivityAt: new Date() },
        });

        return {
          id: usuario.id,
          name: usuario.nombre,
          nombre: usuario.nombre,
          email: usuario.email,
          rol: usuario.rol,
          bodegaId: usuario.bodegaId,
        };
      },
    }),
  ],
  callbacks: {
    jwt({ token, user }) {
      if (user) {
        token.id = user.id;
        token.nombre = user.nombre;
        token.rol = user.rol;
        token.bodegaId = user.bodegaId;
      }
      return token;
    },
    session({ session, token }) {
      if (session.user) {
        session.user.id = token.id;
        session.user.nombre = token.nombre;
        session.user.name = token.nombre;
        session.user.rol = token.rol;
        session.user.bodegaId = token.bodegaId;
      }
      return session;
    },
  },
});
