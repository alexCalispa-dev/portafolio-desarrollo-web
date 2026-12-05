# Frontend — Angular

Ver el [README principal](../README.md) para los pasos completos.

```bash
npm install
npm start      # http://localhost:4200  (requiere la API Node en http://localhost:3000)
npm test       # pruebas unitarias (Vitest)
npm run build  # compilación de producción en dist/
```

`npm start` usa `proxy.conf.json`, que reenvía `/api` a `http://localhost:3000`.
Si cambia el puerto de la API (`PORT` en `backend/.env`), cambie también el `target` de ese archivo.
