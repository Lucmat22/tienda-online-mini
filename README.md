# Tienda Online Mini

E-commerce completo y pequeño hecho con Node.js puro, sin dependencias. Incluye catálogo con búsqueda y categorías, carrito de compras, checkout simulado con validación y un panel de administración simple para gestionar productos.

Es el tipo de tienda que opero en el día a día con Tegnamax sobre WooCommerce, reconstruida aquí desde cero con lo mínimo: servidor HTTP nativo, persistencia en archivos JSON y una página web en HTML, CSS y JavaScript vanilla que consume la propia API.

## Qué demuestra

- API REST construida solo con `node:http`, sin frameworks ni paquetes externos.
- Lógica de negocio separada de la capa HTTP: carrito, totales e IVA en su propio módulo.
- Checkout con validación de datos del cliente, validación de stock y descuento de stock al confirmar el pedido.
- Totales con IVA del 15 %, como se maneja en Ecuador.
- Persistencia en JSON con escritura segura: se escribe un archivo temporal y luego se renombra, para no dejar datos a medias si algo falla.
- Panel admin con operaciones CRUD de productos, protegido por clave.
- Tests automáticos con el runner nativo de Node (`node:test`).

## Cómo correrlo

Requisitos: Node.js 18 o superior. No hay nada que instalar.

```bash
npm start
```

La tienda queda en http://localhost:3000 y el panel admin en http://localhost:3000/admin.html

Para correr los tests:

```bash
npm test
```

## Clave de admin (demo)

La clave de administrador por defecto es:

```
demo-admin-123
```

Es una clave de ejemplo solo para esta demostración. Se envía en la cabecera `x-admin-key` y se puede cambiar con la variable de entorno `ADMIN_KEY`. En un proyecto real iría con autenticación de verdad y nunca escrita en el repositorio.

## Endpoints

| Método | Ruta | Descripción |
| --- | --- | --- |
| GET | `/api/productos` | Lista productos. Acepta `?q=` para buscar y `?categoria=` para filtrar |
| GET | `/api/productos/:id` | Detalle de un producto |
| GET | `/api/carrito` | Ver el carrito y sus totales |
| POST | `/api/carrito/agregar` | Agregar un producto. Cuerpo: `{ "id": 2, "cantidad": 1 }` |
| DELETE | `/api/carrito/:id` | Quitar un producto del carrito |
| POST | `/api/carrito/vaciar` | Vaciar el carrito |
| POST | `/api/checkout` | Confirmar la compra. Cuerpo: `{ "cliente": { "nombre", "email", "direccion", "telefono" }, "items": [...] }`. Si no se envían `items`, usa el carrito actual |
| GET | `/api/admin/productos` | (Admin) Listar productos |
| POST | `/api/admin/productos` | (Admin) Crear un producto |
| PUT | `/api/admin/productos/:id` | (Admin) Actualizar un producto |
| DELETE | `/api/admin/productos/:id` | (Admin) Eliminar un producto |

Ejemplo de checkout:

```bash
curl -X POST http://localhost:3000/api/checkout \
  -H "Content-Type: application/json" \
  -d '{"cliente":{"nombre":"Maria Perez","email":"maria@example.com","direccion":"Av. Ejemplo 123"},"items":[{"id":2,"cantidad":1}]}'
```

## Datos

Los productos de partida son ficticios (11 artículos genéricos de tecnología) y viven en `data/semilla.json`. Al arrancar por primera vez se genera `data/productos.json`, que es el archivo de trabajo y no se versiona. Si se borra, la tienda vuelve a partir de la semilla. Los pedidos confirmados se guardan en `data/pedidos.json`.

## Estructura

```
.
├── data/
│   └── semilla.json      Productos iniciales
├── public/
│   ├── index.html        Tienda
│   ├── app.js            Lógica de la tienda
│   ├── styles.css        Estilos
│   ├── admin.html        Panel de administración
│   └── admin.js          Lógica del panel
├── src/
│   ├── servidor.js       Servidor HTTP y rutas de la API
│   ├── datos.js          Capa de datos y persistencia en JSON
│   └── carrito.js        Carrito, totales e IVA
└── test/
    └── carrito.test.js   Tests del carrito y el checkout
```

## Licencia

MIT. Ver el archivo LICENSE.
