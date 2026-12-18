CREATE TABLE IF NOT EXISTS vehiculos (
    vehiculo_id INTEGER PRIMARY KEY AUTOINCREMENT,
    marca TEXT NOT NULL CHECK (length(trim(marca)) > 0),
    modelo TEXT NOT NULL CHECK (length(trim(modelo)) > 0),
    anio INTEGER NOT NULL CHECK (anio >= 1886),
    disponible INTEGER NOT NULL DEFAULT 1 CHECK (disponible IN (0, 1))
);

CREATE TABLE IF NOT EXISTS clientes (
    cliente_id INTEGER PRIMARY KEY AUTOINCREMENT,
    nombre TEXT NOT NULL CHECK (length(trim(nombre)) > 0),
    apellido TEXT NOT NULL CHECK (length(trim(apellido)) > 0),
    licencia TEXT NOT NULL UNIQUE CHECK (length(trim(licencia)) > 0),
    telefono TEXT NOT NULL CHECK (length(trim(telefono)) > 0)
);

CREATE TABLE IF NOT EXISTS alquileres (
    alquiler_id INTEGER PRIMARY KEY AUTOINCREMENT,
    vehiculo_id INTEGER NOT NULL REFERENCES vehiculos (vehiculo_id),
    cliente_id INTEGER NOT NULL REFERENCES clientes (cliente_id),
    fecha_inicio TEXT NOT NULL,
    fecha_devolucion_prevista TEXT NOT NULL,
    fecha_devolucion_real TEXT,
    estado TEXT NOT NULL DEFAULT 'activo' CHECK (estado IN ('activo', 'devuelto')),
    CHECK (fecha_devolucion_prevista >= fecha_inicio)
);
