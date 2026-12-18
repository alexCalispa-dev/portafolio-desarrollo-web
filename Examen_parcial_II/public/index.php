<?php
declare(strict_types=1);

use App\Controllers\ClientController;
use App\Controllers\RentalController;
use App\Controllers\VehicleController;
use App\Core\Database;
use App\Models\Client;
use App\Models\Rental;
use App\Models\Vehicle;

session_set_cookie_params([
    'lifetime' => 0,
    'path' => '/',
    'secure' => isset($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off',
    'httponly' => true,
    'samesite' => 'Lax',
]);
session_start();
require dirname(__DIR__) . DIRECTORY_SEPARATOR . 'app' . DIRECTORY_SEPARATOR . 'Core' . DIRECTORY_SEPARATOR . 'Database.php';
require dirname(__DIR__) . DIRECTORY_SEPARATOR . 'app' . DIRECTORY_SEPARATOR . 'Core' . DIRECTORY_SEPARATOR . 'Controller.php';
require dirname(__DIR__) . DIRECTORY_SEPARATOR . 'app' . DIRECTORY_SEPARATOR . 'Models' . DIRECTORY_SEPARATOR . 'Vehicle.php';
require dirname(__DIR__) . DIRECTORY_SEPARATOR . 'app' . DIRECTORY_SEPARATOR . 'Models' . DIRECTORY_SEPARATOR . 'Client.php';
require dirname(__DIR__) . DIRECTORY_SEPARATOR . 'app' . DIRECTORY_SEPARATOR . 'Models' . DIRECTORY_SEPARATOR . 'Rental.php';
require dirname(__DIR__) . DIRECTORY_SEPARATOR . 'app' . DIRECTORY_SEPARATOR . 'Controllers' . DIRECTORY_SEPARATOR . 'VehicleController.php';
require dirname(__DIR__) . DIRECTORY_SEPARATOR . 'app' . DIRECTORY_SEPARATOR . 'Controllers' . DIRECTORY_SEPARATOR . 'ClientController.php';
require dirname(__DIR__) . DIRECTORY_SEPARATOR . 'app' . DIRECTORY_SEPARATOR . 'Controllers' . DIRECTORY_SEPARATOR . 'RentalController.php';

if (!isset($_SESSION['csrf_token'])) {
    $_SESSION['csrf_token'] = bin2hex(random_bytes(32));
}

$db = Database::connection();
$vehicleModel = new Vehicle($db);
$clientModel = new Client($db);
$rentalModel = new Rental($db);
$vehicles = new VehicleController($vehicleModel);
$clients = new ClientController($clientModel);
$rentals = new RentalController($rentalModel, $vehicleModel, $clientModel);

$action = $_GET['action'] ?? null;
if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    switch ($action) {
        case 'vehicles.store':
            $vehicles->store();
            break;
        case 'clients.store':
            $clients->store();
            break;
        case 'rentals.store':
            $rentals->store();
            break;
        case 'rentals.return':
            $rentals->markReturned();
            break;
        default:
            http_response_code(404);
            echo 'Acción no encontrada.';
    }
    exit;
}

switch ($_GET['page'] ?? 'rentals') {
    case 'vehicles':
        $vehicles->index();
        break;
    case 'clients':
        $clients->index();
        break;
    case 'rentals':
        $rentals->index();
        break;
    default:
        http_response_code(404);
        echo 'Página no encontrada.';
}
