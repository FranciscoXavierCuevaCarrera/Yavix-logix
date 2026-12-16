import type { NextAuthConfig } from "next-auth";

export const authConfig = {
  session: {
    strategy: "jwt",
    maxAge: 8 * 60 * 60, // 8 horas máximas de sesión
  },
  pages: {
    signIn: "/login",
  },
  providers: [],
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
} satisfies NextAuthConfig;
