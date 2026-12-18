<?php
declare(strict_types=1);

namespace App\Controllers;

use App\Core\Controller;
use App\Models\Client;
use PDOException;

final class ClientController extends Controller
{
    public function __construct(private Client $clients)
    {
    }

    public function index(): void
    {
        $this->render('clients', [
            'title' => 'Clientes',
            'page' => 'clients',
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

        $name = trim((string) ($_POST['nombre'] ?? ''));
        $surname = trim((string) ($_POST['apellido'] ?? ''));
        $license = trim((string) ($_POST['licencia'] ?? ''));
        $phone = trim((string) ($_POST['telefono'] ?? ''));
        if ($name === '' || $surname === '' || $license === '' || $phone === '') {
            $this->render('error', ['title' => 'Datos no válidos', 'message' => 'Completa todos los campos del cliente.'], 422);
            return;
        }

        try {
            $this->clients->create($name, $surname, $license, $phone);
        } catch (PDOException $exception) {
            if (str_contains($exception->getMessage(), 'UNIQUE constraint failed')) {
                $this->render('error', ['title' => 'Licencia registrada', 'message' => 'Ya existe un cliente con esa licencia.'], 409);
                return;
            }
            throw $exception;
        }
        $this->redirect('clients');
    }
}
