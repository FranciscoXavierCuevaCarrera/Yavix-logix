import { requirePermission } from '@/lib/guard';
import { failure,sameOrigin } from '@/lib/http';
import { listUsers,addUser } from '@/lib/services/users.service';
import { createUser } from '@/lib/validators/users';
export async function GET(){try{await requirePermission('admin');return Response.json(await listUsers());}catch(e){return failure(e);}}
export async function POST(req:Request){try{sameOrigin(req);const actor=await requirePermission('admin');return Response.json(await addUser(createUser.parse(await req.json()),actor.id),{status:201});}catch(e){return failure(e);}}
