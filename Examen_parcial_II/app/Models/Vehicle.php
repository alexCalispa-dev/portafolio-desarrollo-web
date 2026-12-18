<?php
declare(strict_types=1);

namespace App\Models;

use PDO;

final class Vehicle
{
    public function __construct(private PDO $db)
    {
    }

    public function all(): array
    {
        return $this->db->query('SELECT * FROM vehiculos ORDER BY marca, modelo')->fetchAll();
    }

    public function create(string $brand, string $model, int $year): void
    {
        $statement = $this->db->prepare('INSERT INTO vehiculos (marca, modelo, anio) VALUES (:marca, :modelo, :anio)');
        $statement->execute(['marca' => $brand, 'modelo' => $model, 'anio' => $year]);
    }

    public function available(): array
    {
        return $this->db->query('SELECT vehiculo_id, marca, modelo, anio FROM vehiculos WHERE disponible = 1 ORDER BY marca, modelo')->fetchAll();
    }
}
