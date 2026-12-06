# vigia-hetzner

Aviso al celular (app **ntfy**) cuando hay cupo en los planes baratos de Hetzner (CX33, CAX21, CX23, CAX11).

- Revisa cada 20 segundos mientras corre (GitHub lo prende cada ~5 minutos).
- **Solo mira:** usa una llave de Hetzner de **solo lectura** y nunca compra nada.
- El aviso trae un botón **"Comprar ahora"** que abre la consola de Hetzner con el servidor ya escogido; solo hay que darle *Create & Buy now*.
- Secretos (Settings → Secrets and variables → Actions): `HCLOUD_TOKEN` (llave de solo lectura de Hetzner) y `NTFY_TOPIC` (tema de ntfy).
- Probar: pestaña **Actions → Vigía de cupos Hetzner → Run workflow** (con "prueba" marcado).
- Apagar: **Actions → Vigía de cupos Hetzner → ⋯ → Disable workflow**.
