/**
 * Dirección base de la API. Es RELATIVA a propósito: así el navegador envía
 * las cookies al mismo origen (con el proxy de `ng serve` o con el sitio
 * publicado junto a la API) y Angular agrega solo la cabecera X-XSRF-TOKEN.
 */
export const API_URL = '/api';
