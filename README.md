# Product Manager · Svelte 5 + Supabase

Aplicación web para registrar usuarios, iniciar sesión y registrar productos en Supabase.
Cada producto queda asociado al usuario autenticado que lo creó.

## Tecnologías

- Svelte 5 (runes: `$state`, `$derived`, `$effect`) con SvelteKit
- Supabase Authentication (correo y contraseña) y Supabase Database
- Bootstrap 5
- TypeScript

## Puesta en marcha

```bash
npm install
cp .env.example .env   # y completa la URL y la clave publicable de tu proyecto
npm run dev
```

Variables de `.env` (solo la clave **publicable** o anon, nunca la secret / service_role):

```
VITE_SUPABASE_URL=https://TU-PROYECTO.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=sb_publishable_...
```

## Base de datos

El script [supabase/schema.sql](supabase/schema.sql) crea la tabla `products`, otorga permisos
al rol `authenticated`, activa Row Level Security y define las políticas:

| Política | Operación | Regla |
| --- | --- | --- |
| Usuarios insertan sus propios productos | INSERT | `auth.uid() = user_id` |
| Usuarios ven sus propios productos | SELECT | `auth.uid() = user_id` |

`user_id` referencia a `auth.users(id)`. El identificador se obtiene de la sesión con
`supabase.auth.getUser()`, no de un campo del formulario, y RLS impide insertar
registros a nombre de otro usuario.

## Estructura

```
src/
├── lib/
│   ├── supabase.ts          # Cliente de Supabase (configuración separada)
│   ├── auth.svelte.ts       # Estado reactivo de la sesión y avisos
│   ├── productos.ts         # Categorías, tipos y validaciones del formulario
│   ├── errores.ts           # Mensajes de error claros para Auth y BD
│   └── components/Navbar.svelte
└── routes/
    ├── +layout.svelte / +layout.ts
    ├── +page.svelte         # Inicio de sesión y registro
    └── productos/+page.svelte  # Formulario protegido + lista de productos del usuario
```

## Funcionalidades

- Registro e inicio de sesión con correo y contraseña, con validación y mensajes claros.
- Confirmación visual al registrarse o iniciar sesión; cierre de sesión desde la barra.
- `/productos` solo es accesible con sesión activa (sin sesión redirige al inicio).
- Formulario con validación antes de enviar: nombre y descripción obligatorios, precio mayor
  que cero, stock entero no negativo y categoría obligatoria.
- Inserción con `insert()`, manejo de errores con `try/catch`, mensaje de confirmación y
  limpieza del formulario tras guardar.
