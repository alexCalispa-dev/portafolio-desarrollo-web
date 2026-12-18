<!doctype html>
<html lang="es">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title><?= htmlspecialchars($title, ENT_QUOTES, 'UTF-8') ?> | RentaFácil</title>
    <link rel="stylesheet" href="/assets/style.css">
</head>
<body>
    <header class="topbar">
        <a class="brand" href="/?page=rentals">RentaFácil</a>
        <nav aria-label="Navegación principal">
            <a class="<?= $page === 'rentals' ? 'active' : '' ?>" href="/?page=rentals">Alquileres</a>
            <a class="<?= $page === 'vehicles' ? 'active' : '' ?>" href="/?page=vehicles">Vehículos</a>
            <a class="<?= $page === 'clients' ? 'active' : '' ?>" href="/?page=clients">Clientes</a>
        </nav>
    </header>
    <main class="container">
        <h1><?= htmlspecialchars($title, ENT_QUOTES, 'UTF-8') ?></h1>
        <?php require $contentView; ?>
    </main>
</body>
</html>
