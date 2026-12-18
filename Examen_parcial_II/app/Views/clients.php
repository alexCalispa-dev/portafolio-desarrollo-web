<section class="panel">
    <h2>Registrar cliente</h2>
    <form method="post" action="/?action=clients.store" class="form-grid">
        <input type="hidden" name="csrf_token" value="<?= htmlspecialchars($csrfToken, ENT_QUOTES, 'UTF-8') ?>">
        <label>Nombre<input name="nombre" maxlength="100" required></label>
        <label>Apellido<input name="apellido" maxlength="100" required></label>
        <label>Licencia<input name="licencia" maxlength="50" required></label>
        <label>Teléfono<input name="telefono" type="tel" maxlength="30" required></label>
        <button type="submit">Guardar cliente</button>
    </form>
</section>
<section class="panel">
    <h2>Clientes registrados</h2>
    <?php if (!$clients): ?>
        <p class="muted">Aún no hay clientes registrados.</p>
    <?php else: ?>
        <div class="table-wrap"><table>
            <thead><tr><th>Nombre</th><th>Licencia</th><th>Teléfono</th></tr></thead>
            <tbody><?php foreach ($clients as $client): ?>
                <tr>
                    <td><?= htmlspecialchars($client['nombre'] . ' ' . $client['apellido'], ENT_QUOTES, 'UTF-8') ?></td>
                    <td><?= htmlspecialchars($client['licencia'], ENT_QUOTES, 'UTF-8') ?></td>
                    <td><?= htmlspecialchars($client['telefono'], ENT_QUOTES, 'UTF-8') ?></td>
                </tr>
            <?php endforeach; ?></tbody>
        </table></div>
    <?php endif; ?>
</section>
