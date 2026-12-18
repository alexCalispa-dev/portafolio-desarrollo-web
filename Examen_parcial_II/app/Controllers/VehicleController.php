<?php
declare(strict_types=1);

namespace App\Controllers;

use App\Core\Controller;
use App\Models\Vehicle;
final class VehicleController extends Controller
{
    public function __construct(private Vehicle $vehicles)
    {
    }

    public function index(): void
    {
        $this->render('vehicles', [
            'title' => 'Vehículos',
            'page' => 'vehicles',
            'vehicles' => $this->vehicles->all(),
            'csrfToken' => $this->csrfToken(),
        ]);
    }

    public function store(): void
    {
        if (!$this->verifyRequestToken()) {
            $this->render('error', ['title' => 'Solicitud no válida', 'message' => 'El formulario expiró. Recarga la página e inténtalo de nuevo.'], 403);
            return;
        }

        $brand = trim((string) ($_POST['marca'] ?? ''));
        $model = trim((string) ($_POST['modelo'] ?? ''));
        $year = filter_var($_POST['anio'] ?? null, FILTER_VALIDATE_INT);
        if ($brand === '' || $model === '' || $year === false || $year < 1886 || $year > (int) date('Y') + 1) {
            $this->render('error', ['title' => 'Datos no válidos', 'message' => 'Ingresa marca, modelo y un año válido.'], 422);
            return;
        }

        $this->vehicles->create($brand, $model, $year);
        $this->redirect('vehicles');
    }
}
