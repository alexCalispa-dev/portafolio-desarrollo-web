#!/usr/bin/env bash
# Pruebas de integración contra el servidor real (con cookies, CSRF y base de datos).
#
# Uso:   bash tests/smoke.sh                      (API en http://localhost:3000)
#        BASE=http://localhost:3000 RUN_LOCKOUT=1 bash tests/smoke.sh
#
# RUN_LOCKOUT=1 también prueba el bloqueo por intentos; deja a usuario@demo.com
# bloqueado durante LOGIN_LOCK_MINUTES (por eso es opcional).

BASE=${BASE:-http://localhost:3000}
ADMIN_EMAIL=${ADMIN_EMAIL:-admin@demo.com};   ADMIN_PASSWORD=${ADMIN_PASSWORD:-Admin123!}
USER_EMAIL=${USER_EMAIL:-usuario@demo.com};   USER_PASSWORD=${USER_PASSWORD:-Usuario123!}

PASS=0; FAIL=0
TMP=$(mktemp -d); BODY="$TMP/body"; HEAD="$TMP/head"

ok()   { PASS=$((PASS+1)); echo "  OK    $1"; }
fail() { FAIL=$((FAIL+1)); echo "  FALLA $1  (esperado: $2, real: $3)"; }
eq()   { [ "$2" = "$3" ] && ok "$1" || fail "$1" "$2" "$3"; }
has()  { grep -q "$2" "$3" && ok "$1" || fail "$1" "contiene $2" "no lo contiene"; }

xsrf() { awk '$6=="XSRF-TOKEN"{print $7}' "$1" | tail -1; }
sid()  { awk '$6=="app_session"{print $7}' "$1" | tail -1; }

# req JAR MÉTODO RUTA [JSON]  -> imprime el código HTTP; cuerpo en $BODY, cabeceras en $HEAD
req() {
  local jar=$1 method=$2 path=$3 data=$4 args=()
  [ "$method" != "GET" ] && args+=(-H "X-XSRF-TOKEN: $(xsrf "$jar")")
  [ -n "$data" ] && args+=(-H "Content-Type: application/json" -d "$data")
  curl -s -o "$BODY" -D "$HEAD" -w "%{http_code}" -b "$jar" -c "$jar" -X "$method" "${args[@]}" "$BASE$path"
}
# igual que req pero SIN enviar la cabecera CSRF
req_nocsrf() {
  local jar=$1 method=$2 path=$3 data=$4
  curl -s -o "$BODY" -D "$HEAD" -w "%{http_code}" -b "$jar" -c "$jar" -X "$method" \
       -H "Content-Type: application/json" -d "${data:-{\}}" "$BASE$path"
}

A="$TMP/admin.jar"; U="$TMP/user.jar"; N="$TMP/anon.jar"

echo; echo "1. Cookies al abrir la aplicación"
eq "GET /api/auth/csrf responde 200" 200 "$(req $A GET /api/auth/csrf)"
has "cookie de sesión con nombre propio (app_session)" "app_session" "$HEAD"
grep -i "^set-cookie: app_session" "$HEAD" | grep -qi "httponly"     && ok "cookie de sesión es HttpOnly"        || fail "cookie de sesión es HttpOnly" "HttpOnly" "falta"
grep -i "^set-cookie: app_session" "$HEAD" | grep -qi "samesite=strict" && ok "cookie de sesión con SameSite=Strict" || fail "SameSite=Strict" "Strict" "falta"
grep -i "^set-cookie: XSRF-TOKEN"  "$HEAD" | grep -qi "httponly"     && fail "XSRF-TOKEN legible por JS" "sin HttpOnly" "tiene HttpOnly" || ok "XSRF-TOKEN legible por JavaScript (sin HttpOnly)"
has "cabecera X-Content-Type-Options" "nosniff" "$HEAD"
has "cuerpo trae el csrfToken" "csrfToken" "$BODY"

echo; echo "2. Protección CSRF"
eq "POST login SIN token CSRF -> 403" 403 "$(req_nocsrf $A POST /api/auth/login "{\"email\":\"$ADMIN_EMAIL\",\"password\":\"$ADMIN_PASSWORD\"}")"
has "código CSRF_INVALID" "CSRF_INVALID" "$BODY"
eq "POST login con token falso -> 403" 403 "$(curl -s -o /dev/null -w '%{http_code}' -b $A -X POST -H 'X-XSRF-TOKEN: falso' -H 'Content-Type: application/json' -d '{}' $BASE/api/auth/login)"

echo; echo "3. Login: errores"
eq "correo inválido -> 400" 400 "$(req $A POST /api/auth/login '{"email":"xx","password":"a"}')"
has "detalle por campo (fields.email)" '"email"' "$BODY"
eq "faltan datos -> 400" 400 "$(req $A POST /api/auth/login '{}')"
eq "JSON mal formado -> 400" 400 "$(req $A POST /api/auth/login '{roto')"
eq "contraseña incorrecta -> 401" 401 "$(req $A POST /api/auth/login "{\"email\":\"$ADMIN_EMAIL\",\"password\":\"incorrecta\"}")"
has "mensaje genérico" "INVALID_CREDENTIALS" "$BODY"
eq "usuario inexistente -> 401" 401 "$(req $A POST /api/auth/login '{"email":"nadie@demo.com","password":"Clave123!"}')"

echo; echo "4. Rutas protegidas sin sesión"
eq "GET /api/clientes sin sesión -> 401" 401 "$(req $N GET /api/clientes)"
has "código UNAUTHENTICATED" "UNAUTHENTICATED" "$BODY"
eq "GET /api/auth/me sin sesión -> 401" 401 "$(req $N GET /api/auth/me)"
eq "ruta inexistente -> 404" 404 "$(req $N GET /api/nada)"
eq "método no permitido -> 405" 405 "$(req $N PATCH /api/clientes)"

echo; echo "5. Login correcto y regeneración de la sesión"
req $A GET /api/auth/csrf >/dev/null
SID_ANTES=$(sid $A); XSRF_ANTES=$(xsrf $A)
eq "login admin -> 200" 200 "$(req $A POST /api/auth/login "{\"email\":\"$ADMIN_EMAIL\",\"password\":\"$ADMIN_PASSWORD\"}")"
has "devuelve el usuario" '"rol":"admin"' "$BODY"
grep -q "password" "$BODY" && fail "no devuelve la contraseña" "sin password" "la devuelve" || ok "la respuesta NO incluye contraseña ni hash"
SID_DESPUES=$(sid $A)
[ -n "$SID_DESPUES" ] && [ "$SID_ANTES" != "$SID_DESPUES" ] && ok "el ID de sesión cambia tras el login (anti fijación)" || fail "ID de sesión regenerado" "distinto" "igual"
[ "$XSRF_ANTES" != "$(xsrf $A)" ] && ok "el token CSRF se renueva tras el login" || fail "token CSRF renovado" "distinto" "igual"
eq "con la sesión VIEJA ya no hay acceso" 401 "$(curl -s -o /dev/null -w '%{http_code}' -H "Cookie: app_session=$SID_ANTES" $BASE/api/clientes)"
eq "GET /api/auth/me -> 200" 200 "$(req $A GET /api/auth/me)"

echo; echo "6. CRUD de clientes (admin)"
eq "listar -> 200" 200 "$(req $A GET /api/clientes)"
has "trae los clientes de ejemplo" "Torres" "$BODY"
eq "crear -> 201" 201 "$(req $A POST /api/clientes '{"nombres":"Prueba","apellidos":"Smoke","cedula":"1111111111","email":"prueba@mail.com","telefono":"0999999999","ciudad":"Loja"}')"
has "cabecera Location" "Location: /api/clientes/" "$HEAD"
ID=$(grep -o '"id":[0-9]*' "$BODY" | head -1 | grep -o '[0-9]*')
eq "crear con datos inválidos -> 400" 400 "$(req $A POST /api/clientes '{"nombres":"","apellidos":"","cedula":"12","email":"mal"}')"
has "detalle de errores por campo" '"cedula"' "$BODY"
eq "cédula duplicada -> 409" 409 "$(req $A POST /api/clientes '{"nombres":"Otro","apellidos":"Smoke","cedula":"1111111111","email":"otro@mail.com"}')"
eq "obtener uno -> 200" 200 "$(req $A GET /api/clientes/$ID)"
eq "actualizar -> 200" 200 "$(req $A PUT /api/clientes/$ID '{"nombres":"Editado","apellidos":"Smoke","cedula":"1111111111","email":"prueba@mail.com"}')"
has "el cambio se guardó" "Editado" "$BODY"
eq "mutación sin token CSRF (con sesión) -> 403" 403 "$(req_nocsrf $A PUT /api/clientes/$ID '{"nombres":"X"}')"
eq "cliente inexistente -> 404" 404 "$(req $A GET /api/clientes/99999)"
eq "id no numérico -> 404" 404 "$(req $A GET /api/clientes/abc)"

echo; echo "7. Roles (403)"
req $U GET /api/auth/csrf >/dev/null
eq "login usuario normal -> 200" 200 "$(req $U POST /api/auth/login "{\"email\":\"$USER_EMAIL\",\"password\":\"$USER_PASSWORD\"}")"
eq "usuario normal puede listar -> 200" 200 "$(req $U GET /api/clientes)"
eq "usuario normal NO puede eliminar -> 403" 403 "$(req $U DELETE /api/clientes/$ID)"
has "código FORBIDDEN" "FORBIDDEN" "$BODY"
eq "admin desactiva -> 204" 204 "$(req $A DELETE /api/clientes/$ID)"
eq "ya no existe -> 404" 404 "$(req $A GET /api/clientes/$ID)"

echo; echo "8. Logout"
eq "logout -> 200" 200 "$(req $A POST /api/auth/logout)"
grep -i "^set-cookie: app_session" "$HEAD" | grep -qi "expires=.*1970\|max-age=0" && ok "la cookie de sesión se expira" || fail "cookie de sesión expirada" "expires 1970" "no expira"
eq "después del logout /api/clientes -> 401" 401 "$(curl -s -o /dev/null -w '%{http_code}' -b $A $BASE/api/clientes)"
eq "logout sin sesión -> 401" 401 "$(req $N POST /api/auth/logout)"

if [ "$RUN_LOCKOUT" = "1" ]; then
  echo; echo "9. Bloqueo por intentos fallidos"
  L="$TMP/lock.jar"; req $L GET /api/auth/csrf >/dev/null
  for i in 1 2 3 4; do req $L POST /api/auth/login "{\"email\":\"$USER_EMAIL\",\"password\":\"mala$i\"}" >/dev/null; done
  eq "5.º intento fallido -> 429" 429 "$(req $L POST /api/auth/login "{\"email\":\"$USER_EMAIL\",\"password\":\"mala5\"}")"
  has "cabecera Retry-After" "Retry-After" "$HEAD"
  has "retryAfter en el cuerpo" "retryAfter" "$BODY"
  eq "bloqueado: ni la contraseña correcta entra -> 429" 429 "$(req $L POST /api/auth/login "{\"email\":\"$USER_EMAIL\",\"password\":\"$USER_PASSWORD\"}")"
fi

rm -rf "$TMP"
echo; echo "Resultado: $PASS correctas, $FAIL con falla"
[ "$FAIL" -eq 0 ]
