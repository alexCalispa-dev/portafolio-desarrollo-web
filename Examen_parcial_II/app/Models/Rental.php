<?php
declare(strict_types=1);

namespace App\Models;

use PDO;
use Throwable;

final class Rental
{
    public function __construct(private PDO $db)
    {
    }

    public function all(): array
    {
        return $this->db->query(
            'SELECT a.*, v.marca, v.modelo, c.nombre, c.apellido
             FROM alquileres a
             JOIN vehiculos v ON v.vehiculo_id = a.vehiculo_id
             JOIN clientes c ON c.cliente_id = a.cliente_id
             ORDER BY a.estado, a.fecha_inicio DESC'
        )->fetchAll();
    }

    public function create(int $vehicleId, int $clientId, string $startDate, string $dueDate): void
    {
        $this->db->beginTransaction();
        try {
            $update = $this->db->prepare('UPDATE vehiculos SET disponible = 0 WHERE vehiculo_id = :id AND disponible = 1');
            $update->execute(['id' => $vehicleId]);
            if ($update->rowCount() !== 1) {
                throw new \DomainException('El vehículo ya no está disponible.');
            }

            $insert = $this->db->prepare(
                'INSERT INTO alquileres (vehiculo_id, cliente_id, fecha_inicio, fecha_devolucion_prevista)
                 VALUES (:vehiculo_id, :cliente_id, :inicio, :devolucion)'
            );
            $insert->execute([
                'vehiculo_id' => $vehicleId,
                'cliente_id' => $clientId,
                'inicio' => $startDate,
                'devolucion' => $dueDate,
            ]);
            $this->db->commit();
        } catch (Throwable $exception) {
            if ($this->db->inTransaction()) {
                $this->db->rollBack();
            }
            throw $exception;
        }
    }

    public function markReturned(int $rentalId): void
    {
        $this->db->beginTransaction();
        try {
            $query = $this->db->prepare('SELECT vehiculo_id FROM alquileres WHERE alquiler_id = :id AND estado = :estado');
            $query->execute(['id' => $rentalId, 'estado' => 'activo']);
            $rental = $query->fetch();
            if (!$rental) {
                throw new \DomainException('El alquiler no está activo.');
            }

            $updateRental = $this->db->prepare(
                'UPDATE alquileres SET estado = :estado, fecha_devolucion_real = :fecha WHERE alquiler_id = :id'
            );
            $updateRental->execute([
                'estado' => 'devuelto',
                'fecha' => date('Y-m-d'),
                'id' => $rentalId,
            ]);
            $updateVehicle = $this->db->prepare('UPDATE vehiculos SET disponible = 1 WHERE vehiculo_id = :id');
            $updateVehicle->execute(['id' => $rental['vehiculo_id']]);
            $this->db->commit();
        } catch (Throwable $exception) {
            if ($this->db->inTransaction()) {
                $this->db->rollBack();
            }
            throw $exception;
        }
    }
}
