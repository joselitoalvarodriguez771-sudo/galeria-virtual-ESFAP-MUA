# Backend — Galería ESFAP MUA

## Imágenes y medios de las obras

Configura `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY` y `CLOUDINARY_API_SECRET` en `galeria backend/.env`. El servidor toma esas credenciales del entorno y guarda en la base de datos las URL seguras que devuelve Cloudinary. No publiques ni compartas los valores del archivo `.env`.

Al enviar una obra de estudiante, su imagen o medio se carga a Cloudinary para que el docente pueda revisarla; la obra no se muestra en la galería pública mientras está pendiente o rechazada. Cuando el docente la aprueba, su estado pasa a `Publicado` y aparece en la galería. Música requiere una portada y un archivo de audio o video (máximo 100 MB), además de instrumento o voz, género/formato, duración, descripción y año. Artes Visuales requiere imagen, técnica, materiales, descripción y año. Pintura y Escultura también requieren dimensiones; Pintura puede registrar el soporte. Las obras institucionales cargadas por un administrador se publican directamente.

## Crear el primer administrador

El registro público no permite seleccionar ni crear cuentas de administrador. Para crear la cuenta inicial, ejecuta este comando desde la carpeta `galeria backend` después de aplicar las migraciones y el seeder de roles.

En PowerShell, define los datos solo en la sesión actual y ejecuta el script:

```powershell
$env:ADMIN_NOMBRES = "Nombre"
$env:ADMIN_APELLIDOS = "Apellido"
$env:ADMIN_EMAIL = "admin@ejemplo.com"
$env:ADMIN_PASSWORD = "Usa-una-contrasena-larga-y-unica"
npm run create:admin
Remove-Item Env:ADMIN_NOMBRES, Env:ADMIN_APELLIDOS, Env:ADMIN_EMAIL, Env:ADMIN_PASSWORD
```

La contraseña debe tener al menos 12 caracteres. El script toma la configuración de base de datos correspondiente a `NODE_ENV` (por defecto, `development`), no imprime la contraseña y falla si falta el rol administrador o el correo ya está registrado. No guardes contraseñas reales en este archivo ni en el control de versiones.

Luego, el administrador inicial puede crear cuentas adicionales desde **Administradores** en el panel. Las cuentas adicionales solo pueden crearse con una sesión activa de administrador y una contraseña inicial de al menos 12 caracteres. Desde **Usuarios**, los administradores pueden activar o desactivar otras cuentas; la aplicación impide desactivar la propia cuenta y el último administrador activo.

## Ayudantes y permisos de administración

Al iniciar el backend se comprueban las columnas de permisos y medios y se agregan a las tablas correspondientes si faltan. También puedes ejecutar `npm run db:migrate` desde `galeria backend`; las migraciones son idempotentes. Las cuentas de administrador existentes y las creadas como **administrador general** conservan acceso completo. El administrador general puede crear ayudantes con permisos individuales para consultar o activar usuarios, crear ayudantes, consultar/subir/editar/eliminar/publicar obras y administrar exposiciones. Un ayudante no puede otorgar a otro permisos que él mismo no tenga.

Los estudiantes pueden editar obras propias mientras estén pendientes y eliminar obras propias pendientes o rechazadas. Una obra rechazada se debe corregir y reenviar para volver a revisión; una obra publicada no puede ser modificada ni eliminada por el estudiante. Los administradores con permiso pueden editar o eliminar obras desde el panel administrativo.

La obra rechazada permanece en el panel del estudiante con las observaciones docentes. El estudiante puede corregir todas sus descripciones y, opcionalmente, reemplazar la imagen antes de reenviarla. Las revisiones anteriores quedan disponibles como historial; las calificaciones docentes se validan en el servidor entre 0 y 20.
