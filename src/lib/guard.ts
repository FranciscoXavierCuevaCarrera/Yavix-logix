import { auth } from './auth';
import { db } from './db';
import { can, type Permission } from './permissions';
export class AccessError extends Error {constructor(public status:401|403){super('Acceso denegado');}}
export async function requirePermission(action:Permission){
 const session=await auth(); if(!session?.user.id)throw new AccessError(401);
 const u=await db.usuario.findUnique({where:{id:session.user.id},select:{id:true,rol:true,activo:true,bodegaId:true}});
 if(!u?.activo)throw new AccessError(401); if(!can(u.rol,action))throw new AccessError(403);return u;
}
