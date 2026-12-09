import { AccessError } from './guard';
import { Prisma } from '@prisma/client';
import { ZodError } from 'zod';
export function failure(e:unknown){
 if(e instanceof AccessError)return Response.json({error:e.message},{status:e.status});
 if(e instanceof ZodError || e instanceof SyntaxError)return Response.json({error:'Datos inválidos'},{status:400});
 if(e instanceof Error && e.message==='SELF_LOCK')return Response.json({error:'No puede retirar su propio acceso'},{status:409});
 if(e instanceof Prisma.PrismaClientKnownRequestError){if(e.code==='P2002'||e.code==='P2003')return Response.json({error:'Conflicto de datos'},{status:409});if(e.code==='P2025')return Response.json({error:'No encontrado'},{status:404});}
 return Response.json({error:'Error interno'},{status:500});
}
export function sameOrigin(req:Request){const origin=req.headers.get('origin');if(origin!==new URL(req.url).origin)throw new AccessError(403);}
