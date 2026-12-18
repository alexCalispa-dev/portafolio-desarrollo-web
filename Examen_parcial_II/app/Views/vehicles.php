<section class="panel">
    <h2>Registrar vehículo</h2>
    <form method="post" action="/?action=vehicles.store" class="form-grid">
        <input type="hidden" name="csrf_token" value="<?= htmlspecialchars($csrfToken, ENT_QUOTES, 'UTF-8') ?>">
        <label>Marca<input name="marca" maxlength="80" required></label>
        <label>Modelo<input name="modelo" maxlength="80" required></label>
        <label>Año<input name="anio" type="number" min="1886" max="<?= (int) date('Y') + 1 ?>" required></label>
        <button type="submit">Guardar vehículo</button>
    </form>
</section>
<section class="panel">
    <h2>Vehículos registrados</h2>
    <?php if (!$vehicles): ?>
        <p class="muted">Aún no hay vehículos registrados.</p>
    <?php else: ?>
        <div class="table-wrap"><table>
            <thead><tr><th>Vehículo</th><th>Año</th><th>Disponibilidad</th></tr></thead>
            <tbody><?php foreach ($vehicles as $vehicle): ?>
                <tr>
                    <td><?= htmlspecialchars($vehicle['marca'] . ' ' . $vehicle['modelo'], ENT_QUOTES, 'UTF-8') ?></td>
                    <td><?= (int) $vehicle['anio'] ?></td>
                    <td><span class="badge <?= $vehicle['disponible'] ? 'available' : 'busy' ?>"><?= $vehicle['disponible'] ? 'Disponible' : 'Alquilado' ?></span></td>
                </tr>
            <?php endforeach; ?></tbody>
        </table></div>
    <?php endif; ?>
</section>
