# Yavix-Logix — Integrante 1 / Jhon Pulupa
Rama propuesta: backend/core-auth. Base: docs/DATABASE.md y SECURITY_AND_PRIVACY.md del repositorio oficial. No reemplazar archivos de compañeros sin revisar diferencias.

## Instalación local (Node 22, PostgreSQL 16, Git)
1. Crear una base vacía `yavix_logix` y un usuario PostgreSQL con permisos sobre ella (pgAdmin o psql). Para `migrate dev` se necesita también permiso de crear una base temporal o configurar una shadow database.
2. Copiar `.env.example` a `.env`, ajustar DATABASE_URL y generar AUTH_SECRET con `node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"`. Elegir SEED_PASSWORD de al menos 12 caracteres, solo para pruebas.
3. Ejecutar `npm install`, `npx prisma validate`, `npx prisma migrate dev --name init`, `npx prisma generate`, `npm run db:seed`, `npm run typecheck`, `npm test`, `npm run dev`.
4. Abrir http://localhost:3000/api/auth/signin. Usuario admin@yavix.test y contraseña SEED_PASSWORD. Los otros roles usan gerente, compras, operador y postventa @yavix.test. No usar el seed en producción.
5. `npx prisma studio` permite inspeccionar los datos. No subir .env ni contraseñas.

## Contratos
GET /api/admin/users: lista sin hash (ADMIN). POST mismo endpoint: nombre, email, password, rol, bodegaId opcional. PATCH /api/admin/users/:id: campos anteriores opcionales y activo. GET /api/admin/audit: últimos 100 eventos (ADMIN). Para POST/PATCH enviar Origin igual al origen de la aplicación y cookie de sesión; el frontend debe manejar 400/401/403/404/409/500. No hay DELETE. Auth.js gestiona login/logout. Los servicios de otros módulos deben llamar requirePermission en el servidor y comprobar alcance de bodega, seleccionar DTOs sin costos y registrar movimientos en transacciones.

## Decisiones y pendientes
Se conservaron los 13 modelos oficiales y se propuso Auditoria como modelo 14 para registrar cambios de usuarios. Requiere aprobación. No se añadieron modelos de otros módulos. La migración inicial debe generarse y revisarse en PostgreSQL; no se incluye una migración ejecutada. Sesión JWT de 8 horas configurada; expiración estricta por inactividad, revocación de sesiones al cambiar contraseña, rate limiting, protección de auditoría a nivel SQL, alcance por bodega y pruebas integrales pendientes. No hay interfaz final: página mínima de prueba. Los módulos 2–8 no forman parte de esta entrega. No se han instalado dependencias ni ejecutado Prisma o Next.js en este entorno; se incluyen pruebas RBAC para ejecutar localmente.

## Subir a GitHub
Clonar https://github.com/FranciscoXavierCuevaCarrera/Yavix-logix.git y entrar al directorio. Ejecutar `git switch -c backend/core-auth`. Copiar el contenido de este ZIP a la raíz del clon, incluidos archivos ocultos, conservando docs/ y revisando conflictos. Ejecutar las pruebas anteriores, revisar `git status` y `git diff`, luego `git add .`, `git commit -m "feat: base de datos y seguridad del backend"`, `git push -u origin backend/core-auth`. Abrir Pull Request hacia la rama de integración acordada. Si no tienes permiso, solicitar acceso o usar fork. No subir directamente a main.

## Estado de validación y seguridad

Responsable: Jhon Pulupa — Integrante 1, líder del backend.
Fecha: 7 de diciembre de 2026.

Validaciones realizadas

- Configuración de PostgreSQL 18.
- Validación del esquema Prisma.
- Creación de la estructura inicial de la base de datos.
- Configuración de autenticación y sesiones.
- Verificación de roles y permisos.
- Pruebas automatizadas: 3 aprobadas y 0 fallidas.
- Validación de TypeScript sin errores.
- Compilación de Next.js exitosa.

Seguridad y dependencias
Se actualizó NextAuth a la versión 5.0.0-beta.32, eliminando las vulnerabilidades críticas reportadas en la auditoría inicial.
La última auditoría registra siete vulnerabilidades pendientes: una moderada y seis altas, relacionadas con dependencias de Prisma, Next.js y Zod.
No se aplicó npm audit fix --force debido al riesgo de introducir incompatibilidades con la arquitectura actual del proyecto.
Estas vulnerabilidades deberán revisarse y resolverse antes del despliegue en producción.
Las variables de entorno y credenciales locales se encuentran excluidas del control de versiones mediante .gitignore.