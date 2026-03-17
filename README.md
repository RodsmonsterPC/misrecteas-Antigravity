# MisRecetas 🍳

Una aplicación web de recetas completa, diseñada para amantes de la cocina que desean descubrir, guardar y compartir sus platos favoritos. Construida con **Next.js 14**, **TypeScript** y **Supabase**, enfocada en un diseño limpio, moderno y responsivo usando CSS nativo.

## Características Principales ✨

- **Exploración de Recetas:** Listado paginado con búsqueda en tiempo real y filtrado por categorías.
- **Detalle de Receta:** Vista completa con ingredientes, pasos detallados, tiempo de preparación, nivel de dificultad y likes.
- **Sistema de Usuarios:** Registro e inicio de sesión seguros mediante Supabase Auth.
- **Interacción Social:**
  - Votar recetas (Like / Dislike).
  - Guardar recetas en **Favoritos** personales.
  - Sistema de comentarios en cada receta (con soporte para respuestas del autor).
- **Gestión de Perfil:**
  - Subida de foto de perfil (con validación de tamaño, peso y formato).
  - Edición de información personal (Nombre, Biografía).
  - Cambio de email y contraseña.
- **Panel de Creador:**
  - Creación y edición de recetas propias.
  - Gestión dinámica de lista de ingredientes y pasos de preparación.
  - Eliminación de recetas.
- **Diseño a Medida:** Sistema de diseño puro en CSS (`globals.css`) sin frameworks externos, utilizando variables CSS, tipografía moderna, notificaciones Toast visuales e iconos integrados.

## Stack Tecnológico 🛠️

- **Frontend:**
  - [Next.js 14](https://nextjs.org/) (App Router, Server Components)
  - [React 18](https://react.dev/)
  - [TypeScript](https://www.typescriptlang.org/)
  - CSS3 (Nativo, Variables CSS, Flexbox/Grid)
- **Backend & Base de Datos:**
  - [Supabase](https://supabase.com/) (PostgreSQL, Auth, Storage)
  - `@supabase/ssr` para autenticación con cookies en Server/Client Components.

## Estructura de la Base de Datos 🗄️

El proyecto utiliza PostgreSQL alojado en Supabase con las siguientes tablas principales:
- `profiles`: Extensión de datos de usuario (nombre, biografía, avatar).
- `recipes`: Información principal de la receta.
- `categories`: Tipos de receta (Entrante, Principal, Postre, etc).
- `recipe_ingredients`: Relación muchos-a-muchos con cantidades.
- `ingredients`: Catálogo base de ingredientes.
- `votes`: Sistema de likes/dislikes por usuario.
- `favorites`: Relación usuario-receta guardada.
- `comments`: Sistema de comentarios y respuestas.

## Instalación y Desarrollo Local 💻

1. **Clonar el repositorio y entrar en la carpeta:**
   ```bash
   cd misrecetas-app
   ```

2. **Instalar dependencias:**
   ```bash
   npm install
   ```

3. **Configurar Variables de Entorno:**
   Crea un archivo `.env.local` en la raíz del proyecto (`misrecetas-app/`) con tus credenciales de Supabase:
   ```env
   NEXT_PUBLIC_SUPABASE_URL=tu_supabase_url
   NEXT_PUBLIC_SUPABASE_ANON_KEY=tu_supabase_anon_key
   ```

4. **Ejecutar el servidor de desarrollo:**
   ```bash
   npm run dev
   ```
   Abre [http://localhost:3000](http://localhost:3000) en tu navegador para ver la aplicación.

## Decisiones Técnicas y Estilo 🎨

- **CSS Centralizado:** Todo el diseño parte de un único archivo `src/styles/globals.css`. Se utiliza un `font-size` base en el `html` de `62.5%` para que `1rem = 10px`, facilitando medidas proporcionales.
- **Server Actions vs Client Components:** Se maximiza el uso de componentes de servidor para SEO (como el listado y detalle público) y se reserva `'use client'` estrictamente para interactividad (formularios, validaciones, toasts).
- **Notificaciones (Toasts):** Se implementó un sistema de notificaciones propio de uso global sin dependencias (evitando los molestos `alert` nativos).
- **Seguridad (RLS):** Toda la lógica de "quién puede editar qué" está fuertemente doble-asegurada (frontend + Row Level Security en la BD de Supabase).

---
**Desarrollado y estructurado según las especificaciones del cliente.**
