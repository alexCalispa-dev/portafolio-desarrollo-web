<?php
declare(strict_types=1);

namespace App\Controllers;

use App\Core\Controller;
use App\Models\Client;
use App\Models\Rental;
use App\Models\Vehicle;
use DomainException;
use PDOException;

final class RentalController extends Controller
{
    public function __construct(
        private Rental $rentals,
        private Vehicle $vehicles,
        private Client $clients
    ) {
    }

    public function index(): void
    {
        $this->render('rentals', [
            'title' => 'Alquileres',
            'page' => 'rentals',
            'rentals' => $this->rentals->all(),
            'vehicles' => $this->vehicles->available(),
            'clients' => $this->clients->all(),
            'csrfToken' => $this->csrfToken(),
        ]);
    }

    public function store(): void
    {
        if (!$this->verifyRequestToken()) {
            $this->render('error', ['title' => 'Solicitud no válida', 'message' => 'El formulario expiró. Recarga la página e inténtalo de nuevo.'], 403);
            return;
        }

        $vehicleId = filter_var($_POST['vehiculo_id'] ?? null, FILTER_VALIDATE_INT);
        $clientId = filter_var($_POST['cliente_id'] ?? null, FILTER_VALIDATE_INT);
        $startDate = trim((string) ($_POST['fecha_inicio'] ?? ''));
        $dueDate = trim((string) ($_POST['fecha_devolucion_prevista'] ?? ''));
        if ($vehicleId === false || $vehicleId < 1 || $clientId === false || $clientId < 1
            || !$this->validDate($startDate) || !$this->validDate($dueDate) || $dueDate < $startDate) {
            $this->render('error', ['title' => 'Datos no válidos', 'message' => 'Selecciona un vehículo y un cliente, y verifica las fechas.'], 422);
            return;
        }

        try {
            $this->rentals->create($vehicleId, $clientId, $startDate, $dueDate);
        } catch (DomainException $exception) {
            $this->render('error', ['title' => 'No se pudo crear el alquiler', 'message' => $exception->getMessage()], 409);
            return;
        } catch (PDOException $exception) {
            if (str_contains($exception->getMessage(), 'FOREIGN KEY')) {
                $this->render('error', ['title' => 'Datos no válidos', 'message' => 'El vehículo o cliente seleccionado ya no existe.'], 422);
                return;
            }
            throw $exception;
        }
        $this->redirect('rentals');
    }

    public function markReturned(): void
    {
        if (!$this->verifyRequestToken()) {
            $this->render('error', ['title' => 'Solicitud no válida', 'message' => 'El formulario expiró. Recarga la página e inténtalo de nuevo.'], 403);
            return;
        }

        $rentalId = filter_var($_POST['alquiler_id'] ?? null, FILTER_VALIDATE_INT);
        if ($rentalId === false || $rentalId < 1) {
            $this->render('error', ['title' => 'Datos no válidos', 'message' => 'El alquiler seleccionado no es válido.'], 422);
            return;
        }

        try {
            $this->rentals->markReturned($rentalId);
        } catch (DomainException $exception) {
            $this->render('error', ['title' => 'No se pudo registrar la devolución', 'message' => $exception->getMessage()], 409);
            return;
        }
        $this->redirect('rentals');
    }

    private function validDate(string $date): bool
    {
        $parsed = \DateTimeImmutable::createFromFormat('!Y-m-d', $date);
        return $parsed !== false && $parsed->format('Y-m-d') === $date;
    }
}
