# Evaluacion parcial II

RentaFácil sirve para llevar el control de los vehículos que se alquilan y de las personas que los rentan. Desde el sistema se puede:
Cada alquiler relaciona un vehículo con un cliente. Al crear un alquiler, el vehículo pasa a no disponible; al registrar su devolución, vuelve a estar disponible.

- Registrar vehículos y consultar si están disponibles.
- Registrar clientes con sus datos y número de licencia.
- Crear un alquiler indicando el vehículo, el cliente y las fechas.
- Registrar la devolución de un vehículo. Al hacerlo, queda disponible para otro alquiler.

El proyecto está hecho con PHP y SQLite. El código se organiza en controladores, modelos y vistas (MVC).

## Requisitos

- PHP 8.1 o superior
- Extensiones PDO y PDO SQLite habilitadas

## Ejecutar

Desde la raíz del proyecto:

```bash
php -S localhost:8000 -t public
```

Abre <http://localhost:8000>. La base de datos `storage/alquileres.sqlite` y sus tablas se crean automáticamente al iniciar la aplicación.

## Estructura

- `app/Controllers`: procesa las páginas y formularios.
- `app/Models`: consultas y operaciones PDO.
- `app/Views`: plantillas HTML.
- `database/schema.sql`: tablas de vehículos, clientes y alquileres.

## Tablas de la base de datos

- **Vehiculos**: `vehiculo_id` (clave primaria), `marca`, `modelo`, `anio` (año del vehículo) y `disponible` (1 si está disponible, 0 si está alquilado).
- **Clientes**: `cliente_id` (clave primaria), `nombre`, `apellido`, `licencia` (única) y `telefono`.
- **Alquileres**: `alquiler_id` (clave primaria), `vehiculo_id` y `cliente_id` (claves foráneas), `fecha_inicio`, `fecha_devolucion_prevista`, `fecha_devolucion_real` y `estado` (`activo` o `devuelto`).


