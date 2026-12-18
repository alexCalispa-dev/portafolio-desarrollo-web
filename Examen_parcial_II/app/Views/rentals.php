<section class="panel">
    <h2>Crear alquiler</h2>
    <?php if (!$vehicles || !$clients): ?>
        <p class="muted">Para alquilar, registra al menos un vehículo disponible y un cliente.</p>
    <?php else: ?>
        <form method="post" action="/?action=rentals.store" class="form-grid">
            <input type="hidden" name="csrf_token" value="<?= htmlspecialchars($csrfToken, ENT_QUOTES, 'UTF-8') ?>">
            <label>Vehículo
                <select name="vehiculo_id" required>
                    <?php foreach ($vehicles as $vehicle): ?>
                        <option value="<?= (int) $vehicle['vehiculo_id'] ?>"><?= htmlspecialchars($vehicle['marca'] . ' ' . $vehicle['modelo'] . ' (' . $vehicle['anio'] . ')', ENT_QUOTES, 'UTF-8') ?></option>
                    <?php endforeach; ?>
                </select>
            </label>
            <label>Cliente
                <select name="cliente_id" required>
                    <?php foreach ($clients as $client): ?>
                        <option value="<?= (int) $client['cliente_id'] ?>"><?= htmlspecialchars($client['nombre'] . ' ' . $client['apellido'], ENT_QUOTES, 'UTF-8') ?></option>
                    <?php endforeach; ?>
                </select>
            </label>
            <label>Fecha de inicio<input type="date" name="fecha_inicio" value="<?= date('Y-m-d') ?>" required></label>
            <label>Devolución prevista<input type="date" name="fecha_devolucion_prevista" value="<?= date('Y-m-d', strtotime('+1 day')) ?>" required></label>
            <button type="submit">Crear alquiler</button>
        </form>
    <?php endif; ?>
</section>
<section class="panel">
    <h2>Historial de alquileres</h2>
    <?php if (!$rentals): ?>
        <p class="muted">Todavía no hay alquileres.</p>
    <?php else: ?>
        <div class="table-wrap"><table>
            <thead><tr><th>Vehículo</th><th>Cliente</th><th>Inicio</th><th>Devolución prevista</th><th>Estado</th><th></th></tr></thead>
            <tbody><?php foreach ($rentals as $rental): ?>
                <tr>
                    <td><?= htmlspecialchars($rental['marca'] . ' ' . $rental['modelo'], ENT_QUOTES, 'UTF-8') ?></td>
                    <td><?= htmlspecialchars($rental['nombre'] . ' ' . $rental['apellido'], ENT_QUOTES, 'UTF-8') ?></td>
                    <td><?= htmlspecialchars($rental['fecha_inicio'], ENT_QUOTES, 'UTF-8') ?></td>
                    <td><?= htmlspecialchars($rental['fecha_devolucion_prevista'], ENT_QUOTES, 'UTF-8') ?></td>
                    <td><span class="badge <?= $rental['estado'] === 'activo' ? 'busy' : 'available' ?>"><?= $rental['estado'] === 'activo' ? 'Activo' : 'Devuelto' ?></span></td>
                    <td>
                        <?php if ($rental['estado'] === 'activo'): ?>
                            <form method="post" action="/?action=rentals.return">
                                <input type="hidden" name="csrf_token" value="<?= htmlspecialchars($csrfToken, ENT_QUOTES, 'UTF-8') ?>">
                                <input type="hidden" name="alquiler_id" value="<?= (int) $rental['alquiler_id'] ?>">
                                <button class="button-small" type="submit">Registrar devolución</button>
                            </form>
                        <?php endif; ?>
                    </td>
                </tr>
            <?php endforeach; ?></tbody>
        </table></div>
    <?php endif; ?>
</section>
