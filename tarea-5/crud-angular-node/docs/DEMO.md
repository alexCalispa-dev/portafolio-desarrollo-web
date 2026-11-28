# Guion para grabar la demo (≈ 1 minuto)

Grabe la pantalla (por ejemplo con ScreenToGif en Windows o con la grabadora de Xbox `Win + G`)
y guarde el resultado como `docs/demo.gif` o `docs/demo.mp4`.

Tenga encendidos MySQL (XAMPP), el backend (`npm start` en `backend/`) y el frontend (`npm start` en `frontend/`).

| Seg. | Qué mostrar | Qué debe verse |
|------|-------------|----------------|
| 0–5   | Abrir `http://localhost:4200/clientes` sin haber iniciado sesión | Lo manda a `/login` (ruta protegida) |
| 5–15  | Enviar el formulario vacío y con un correo mal escrito | Mensajes de validación; el botón está deshabilitado |
| 15–20 | Poner una contraseña incorrecta | Mensaje "Correo o contraseña incorrectos" |
| 20–25 | Iniciar sesión con `admin@demo.com` | Entra a la tabla de clientes |
| 25–30 | Abrir DevTools → Application → Cookies | `app_session` marcada **HttpOnly** y `SameSite=Strict`; `XSRF-TOKEN` |
| 30–45 | Pulsar **+ Nuevo cliente**, llenar y guardar | El registro aparece en la tabla; probar una cédula repetida (error en el campo) |
| 45–50 | Editar un cliente y eliminar otro | Cambios en la tabla |
| 50–60 | **Cerrar sesión** y volver a `/clientes` | Redirige al login; las cookies desaparecieron |

Opcional (20 s más): inicie con `usuario@demo.com` y compruebe que **no** aparece el botón *Eliminar*.
