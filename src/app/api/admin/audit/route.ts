import { requirePermission } from '@/lib/guard';
import { failure } from '@/lib/http';
import { db } from '@/lib/db';
export async function GET(){try{await requirePermission('admin');return Response.json(await db.auditoria.findMany({orderBy:{createdAt:'desc'},take:100}));}catch(e){return failure(e);}}
