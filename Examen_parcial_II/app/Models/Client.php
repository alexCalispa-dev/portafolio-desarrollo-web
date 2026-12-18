<?php
declare(strict_types=1);

namespace App\Models;

use PDO;

final class Client
{
    public function __construct(private PDO $db)
    {
    }

    public function all(): array
    {
        return $this->db->query('SELECT * FROM clientes ORDER BY apellido, nombre')->fetchAll();
    }

    public function create(string $name, string $surname, string $license, string $phone): void
    {
        $statement = $this->db->prepare(
            'INSERT INTO clientes (nombre, apellido, licencia, telefono) VALUES (:nombre, :apellido, :licencia, :telefono)'
        );
        $statement->execute([
            'nombre' => $name,
            'apellido' => $surname,
            'licencia' => $license,
            'telefono' => $phone,
        ]);
    }
}
