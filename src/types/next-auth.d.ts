import type { Rol } from '@prisma/client';
import type { DefaultSession } from 'next-auth';

import 'next-auth';
import 'next-auth/jwt';
import '@auth/core/jwt';

declare module 'next-auth' {
  interface User {
    role: Rol;
    bodegaId: string | null;
  }

  interface Session {
    user: DefaultSession['user'] & {
      id: string;
      role: Rol;
      bodegaId: string | null;
    };
  }
}

declare module 'next-auth/jwt' {
  interface JWT {
    role: Rol;
    bodegaId: string | null;
  }
}

declare module '@auth/core/jwt' {
  interface JWT {
    role: Rol;
    bodegaId: string | null;
  }
}