import { z } from 'zod';
import { Rol } from '@prisma/client';
export const loginSchema = z.object({email:z.string().trim().email().transform(v=>v.toLowerCase()),password:z.string().min(1).max(72)});
const password = z.string().min(12).refine(v=>Buffer.byteLength(v,'utf8')<=72,'Máximo 72 bytes');
export const createUser = z.object({nombre:z.string().trim().min(2).max(120),email:z.string().trim().email().transform(v=>v.toLowerCase()),password,rol:z.nativeEnum(Rol),bodegaId:z.string().min(1).nullable().optional()}).strict();
export const updateUser = createUser.partial().extend({activo:z.boolean().optional()}).strict().refine(v=>Object.keys(v).length>0);
