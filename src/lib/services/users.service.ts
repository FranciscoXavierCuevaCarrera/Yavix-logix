import { db } from '../db';
import { hash } from 'bcryptjs';
import { Prisma } from '@prisma/client';
import { z } from 'zod';
import { createUser, updateUser } from '../validators/users';
export const safeUser = {id:true,nombre:true,email:true,rol:true,activo:true,bodegaId:true,createdAt:true,updatedAt:true} satisfies Prisma.UsuarioSelect;
export async function listUsers(){return db.usuario.findMany({select:safeUser,orderBy:{nombre:'asc'},take:200});}
export async function addUser(input:z.infer<typeof createUser>,actor:string){
 const {password,...data}=input;const passwordHash=await hash(password,12);
 return db.$transaction(async tx=>{const u=await tx.usuario.create({data:{...data,passwordHash},select:safeUser});await tx.auditoria.create({data:{usuarioId:actor,accion:'USUARIO_CREAR',referencia:u.id}});return u;});
}
export async function editUser(id:string,input:z.infer<typeof updateUser>,actor:string){
 if(id===actor && (input.activo===false || input.rol && input.rol!=='ADMIN'))throw new Error('SELF_LOCK');
 const {password,...data}=input;const passwordHash=password?await hash(password,12):undefined;
 return db.$transaction(async tx=>{const u=await tx.usuario.update({where:{id},data:{...data,passwordHash},select:safeUser});await tx.auditoria.create({data:{usuarioId:actor,accion:'USUARIO_EDITAR',referencia:id}});return u;});
}
