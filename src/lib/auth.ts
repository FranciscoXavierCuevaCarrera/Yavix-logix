import NextAuth from 'next-auth';
import Credentials from 'next-auth/providers/credentials';
import { compare } from 'bcryptjs';
import { db } from './db';
import { loginSchema } from './validators/users';
export const { handlers, auth, signIn, signOut } = NextAuth({
 session:{strategy:'jwt',maxAge:8*60*60},
 providers:[Credentials({credentials:{email:{},password:{}},authorize:async credentials=>{
 const parsed=loginSchema.safeParse({email:credentials.email,password:credentials.password});
 if(!parsed.success)return null;
 const u=await db.usuario.findUnique({where:{email:parsed.data.email}});
 if(!u?.activo || !(await compare(parsed.data.password,u.passwordHash)))return null;
 return {id:u.id,name:u.nombre,email:u.email,role:u.rol,bodegaId:u.bodegaId};
 }})],
 callbacks:{jwt({token,user}){if(user){token.role=user.role;token.bodegaId=user.bodegaId;}return token;},session({session,token}){if(token.sub)session.user.id=token.sub;session.user.role=token.role;session.user.bodegaId=token.bodegaId;return session;}}
});
