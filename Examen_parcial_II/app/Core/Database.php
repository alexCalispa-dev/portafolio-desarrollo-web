<?php
declare(strict_types=1);

namespace App\Core;

use PDO;

final class Database
{
    private static ?PDO $connection = null;

    public static function connection(): PDO
    {
        if (self::$connection === null) {
            $root = dirname(__DIR__, 2);
            $storage = $root . DIRECTORY_SEPARATOR . 'storage';

            if (!is_dir($storage) && !mkdir($storage, 0755, true) && !is_dir($storage)) {
                throw new \RuntimeException('No se pudo crear el directorio de almacenamiento.');
            }

            self::$connection = new PDO('sqlite:' . $storage . DIRECTORY_SEPARATOR . 'alquileres.sqlite');
            self::$connection->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
            self::$connection->setAttribute(PDO::ATTR_DEFAULT_FETCH_MODE, PDO::FETCH_ASSOC);
            self::$connection->exec('PRAGMA foreign_keys = ON');
            $schema = file_get_contents($root . DIRECTORY_SEPARATOR . 'database' . DIRECTORY_SEPARATOR . 'schema.sql');
            if ($schema === false) {
                throw new \RuntimeException('No se pudo leer el esquema de la base de datos.');
            }
            self::$connection->exec($schema);
        }

        return self::$connection;
    }
}
