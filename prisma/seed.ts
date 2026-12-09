import { PrismaClient, Rol } from '@prisma/client';
import { hash } from 'bcryptjs';
const db=new PrismaClient();
async function main(){
 const password=process.env.SEED_PASSWORD;
 if(!password || password.length<12 || Buffer.byteLength(password)>72)throw new Error('Configure SEED_PASSWORD (12 caracteres mínimo, 72 bytes máximo)');
 const passwordHash=await hash(password,12);
 const b=await db.bodega.upsert({where:{codigo:'BOD-UIO-01'},update:{},create:{codigo:'BOD-UIO-01',nombre:'Quito demo',direccion:'Dirección ficticia'}});
 const g=await db.bodega.upsert({where:{codigo:'BOD-GYE-01'},update:{},create:{codigo:'BOD-GYE-01',nombre:'Guayaquil demo',direccion:'Dirección ficticia'}});
 for(const x of [b,g])await db.ubicacion.upsert({where:{bodegaId_codigo:{bodegaId:x.id,codigo:'A-01-N1'}},update:{},create:{bodegaId:x.id,codigo:'A-01-N1'}});
 for(const rol of Object.values(Rol)){const email=rol.toLowerCase()+'@yavix.test';await db.usuario.upsert({where:{email},update:{},create:{nombre:rol+' demo',email,passwordHash,rol,bodegaId:rol==='OPERADOR'?b.id:null}});}
 for(let i=1;i<=2;i++){const ruc='DEMO-'+i;await db.proveedor.upsert({where:{ruc},update:{},create:{ruc,razonSocial:'Proveedor ficticio '+i}});}
 for(let i=1;i<=6;i++){const sku='DEMO-'+i;await db.producto.upsert({where:{sku},update:{},create:{sku,nombre:'Producto ficticio '+i,marca:'Demo',categoria:i<=4?'Equipo':'Accesorio',requiereSerie:i<=4}});}
}
main().catch(e=>{console.error(e);process.exitCode=1;}).finally(()=>db.$disconnect());
