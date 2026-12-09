import { requirePermission } from '@/lib/guard';
import { failure,sameOrigin } from '@/lib/http';
import { editUser } from '@/lib/services/users.service';
import { updateUser } from '@/lib/validators/users';
export async function PATCH(req:Request,{params}:{params:Promise<{id:string}>}){try{sameOrigin(req);const actor=await requirePermission('admin');return Response.json(await editUser((await params).id,updateUser.parse(await req.json()),actor.id));}catch(e){return failure(e);}}
