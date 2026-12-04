# Backend — Galería ESFAP MUA

## Base de datos MySQL local

El backend usa exclusivamente la instancia local de MySQL definida en `galeria backend/.env`: `DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USER` y `DB_PASSWORD`. `DB_HOST` debe ser `localhost`, `127.0.0.1` o `::1`; no se usan variables `MYSQL_ADDON_*` ni bases de datos remotas. `DB_PASSWORD` puede quedar vacío solo si el usuario local de MySQL está configurado sin contraseña; si MySQL rechaza el acceso, coloca ahí la contraseña de ese usuario local y reinicia el backend.

Configura también `JWT_SECRET` como una clave aleatoria privada de al menos 32 caracteres en el `.env`. Se usa para firmar las sesiones y debe mantenerse igual entre reinicios; si cambia o falta, los tokens guardados dejan de ser válidos y el backend no inicia. Las sesiones se conservan en el navegador hasta cerrar sesión y vencen después de 30 días.

El pool de conexiones está limitado a dos conexiones por proceso. Asegúrate de que el servicio MySQL local esté iniciado antes de ejecutar el backend. Para desarrollo, abre una terminal en `galeria backend` y ejecuta `npm run dev`; deja esa terminal abierta mientras uses la aplicación. En otra terminal, inicia el frontend con `npm run dev` desde `galeria frontend`.

Duplica `.env.example` como `.env` dentro de `galeria backend` y completa la conexión MySQL, la clave JWT y los datos del administrador inicial antes de iniciar por primera vez. Crea una vez la base en tu MySQL local; el ejemplo usa el valor predeterminado `galeria_esfap` (si cambias `DB_NAME`, usa el mismo nombre en este comando):

```sql
CREATE DATABASE IF NOT EXISTS galeria_esfap CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
```

Configura además las credenciales SMTP de Gmail (usa una contraseña de aplicación) y Cloudinary para habilitar el registro por correo y la carga de medios. `npm start` y `npm run dev` aplican migraciones y seeders antes de iniciar la API; también puedes ejecutar `npm run db:setup` por separado. No copies credenciales a este README ni las guardes en el repositorio.

No ejecutes comandos manuales en el hosting: al arrancar la aplicación, `npm start` ejecuta automáticamente `npm run db:setup` antes de iniciar la API. Comprueba en los logs del despliegue que terminen las migraciones, se carguen los seeders iniciales y aparezca `Servidor activo`. Si falta una variable de conexión o, en el primer arranque, una variable del administrador, el inicio falla explícitamente y debe corregirse en la configuración privada del hosting.

`db:setup` aplica las ocho migraciones iniciales en orden de dependencia y carga los datos necesarios: tres roles (Administrador, Estudiante y Docente), cuatro especialidades (Música, Artes Visuales, Pintura y Escultura), tres categorías y el administrador general. El esquema inicial ya contiene todas las columnas vigentes para permisos, medios, especialidades y descripciones de exposición. No se crea una tabla separada de verificaciones de correo: el registro y la recuperación guardan el código y su expiración en `usuarios`; esos campos son necesarios para que funcionen. La tabla de usuarios no tiene campos de foto ni URL de perfil. Esta versión de las migraciones está preparada para una base **vacía** y no conserva compatibilidad con historiales de migración de versiones anteriores. No ejecutes `db:setup` sobre una base existente; crea una base nueva y deja intacta la anterior hasta respaldarla. Si una base antigua contiene una tabla `verificaciones_correo`, esta versión no la crea ni la elimina automáticamente.

## Imágenes y medios de las obras

Configura `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY` y `CLOUDINARY_API_SECRET` en `galeria backend/.env`. El servidor toma esas credenciales del entorno y guarda en la base de datos las URL seguras que devuelve Cloudinary. No publiques ni compartas los valores del archivo `.env`.

Al enviar una obra de estudiante, su imagen o medio se carga a Cloudinary para que el docente pueda revisarla; la obra no se muestra en la galería pública mientras está pendiente o rechazada. Cuando el docente la aprueba, su estado pasa a `Publicado` y aparece en la galería. Música requiere un archivo de audio o video (máximo 100 MB), además de instrumento o voz, género/formato, duración, descripción y año; el audio requiere portada, mientras que el video puede publicarse sin ella. Artes Visuales, Pintura y Escultura requieren imagen, técnica, ubicación, descripción y año. Pintura y Escultura también requieren dimensiones; Pintura puede registrar el soporte. El administrador puede publicar obras institucionales o grupales, o enviarlas como alumno seleccionando su especialidad para que queden pendientes de revisión.

## Administrador general inicial

El registro público no permite seleccionar ni crear cuentas de administrador. Durante la inicialización de una base de datos nueva, el seeder crea automáticamente el primer administrador general con los datos de `ADMIN_NOMBRES`, `ADMIN_APELLIDOS`, `ADMIN_EMAIL` y `ADMIN_PASSWORD` configurados en el entorno. El administrador se crea activo, con rol de administrador y sin permisos restringidos; la contraseña se almacena con hash y debe tener al menos 12 caracteres. El seeder no reemplaza ni duplica un administrador general ya existente.

Esta separación es intencional: las migraciones mantienen el esquema, mientras que los seeders cargan datos iniciales. Nunca se debe incluir una contraseña predeterminada en una migración o en el código fuente. Configura las variables como secretos del entorno antes del primer `npm start`; en desarrollo puedes guardarlas en el `.env` local, que no debe subirse al control de versiones.

Luego, el administrador inicial puede crear cuentas adicionales desde **Administradores** en el panel. Las cuentas adicionales solo pueden crearse con una sesión activa de administrador y una contraseña inicial de al menos 12 caracteres. Desde **Usuarios**, los administradores pueden activar o desactivar otras cuentas; la aplicación impide desactivar la propia cuenta y el último administrador activo.

## Ayudantes y permisos de administración

Las migraciones agregan permisos, medios y especialidad por obra y retiran los campos antiguos que ya no se usan; el servidor no cambia el esquema al arrancar. Los paneles no usan fotos ni URL de perfil. Todos los usuarios pueden consultar sus datos desde **Mi perfil**, pero solo el administrador general puede modificar su nombre, correo, teléfono y contraseña. Para guardar cambios debe confirmar su contraseña actual. El rol y la especialidad los gestiona la institución. Las rutas privadas verifican sesión y permisos en el servidor; las cuentas administradoras tienen acceso completo y los ayudantes quedan limitados a los permisos asignados.

Los estudiantes pueden editar obras propias mientras estén pendientes y eliminar obras propias pendientes o rechazadas. Una obra rechazada se debe corregir y reenviar para volver a revisión; una obra publicada no puede ser modificada ni eliminada por el estudiante. Los administradores pueden editar, eliminar y moderar obras desde el panel administrativo.

La obra rechazada permanece en el panel del estudiante con las observaciones docentes. El estudiante puede corregir todas sus descripciones y, opcionalmente, reemplazar la imagen antes de reenviarla. Las revisiones anteriores quedan disponibles como historial; las calificaciones docentes se validan en el servidor entre 0 y 20.
