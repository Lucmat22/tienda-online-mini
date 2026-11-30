const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { crearCarrito, agregarAlCarrito, quitarDelCarrito, calcularTotales, validarStock } = require("../src/carrito");
const { crearTiendaDatos } = require("../src/datos");

test("agregar suma cantidades del mismo producto", () => {
  const carrito = crearCarrito();
  const producto = { id: 1, nombre: "Mouse", precio: 10 };
  agregarAlCarrito(carrito, producto, 2);
  agregarAlCarrito(carrito, producto, 1);
  assert.equal(carrito.items.length, 1);
  assert.equal(carrito.items[0].cantidad, 3);
});

test("quitar elimina el producto del carrito", () => {
  const carrito = crearCarrito();
  agregarAlCarrito(carrito, { id: 2, nombre: "Teclado", precio: 20 }, 1);
  quitarDelCarrito(carrito, 2);
  assert.equal(carrito.items.length, 0);
});

test("totales calculan subtotal, IVA del 15% y total", () => {
  const carrito = crearCarrito();
  agregarAlCarrito(carrito, { id: 1, nombre: "Mouse", precio: 100 }, 1);
  agregarAlCarrito(carrito, { id: 2, nombre: "Cable", precio: 50 }, 2);
  const totales = calcularTotales(carrito);
  assert.equal(totales.subtotal, 200);
  assert.equal(totales.iva, 30);
  assert.equal(totales.total, 230);
});

test("totales de carrito vacio son cero", () => {
  assert.deepEqual(calcularTotales(crearCarrito()), { subtotal: 0, iva: 0, total: 0 });
});

test("validacion detecta stock insuficiente", () => {
  const carrito = crearCarrito();
  agregarAlCarrito(carrito, { id: 1, nombre: "Mouse", precio: 10 }, 5);
  const errores = validarStock(carrito, [{ id: 1, nombre: "Mouse", stock: 3 }]);
  assert.equal(errores.length, 1);
});

test("validacion pasa cuando hay stock suficiente", () => {
  const carrito = crearCarrito();
  agregarAlCarrito(carrito, { id: 1, nombre: "Mouse", precio: 10 }, 2);
  assert.deepEqual(validarStock(carrito, [{ id: 1, nombre: "Mouse", stock: 3 }]), []);
});

test("al confirmar, el stock se descuenta y queda guardado", () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "tienda-test-"));
  const rutaProductos = path.join(dir, "productos.json");
  const rutaPedidos = path.join(dir, "pedidos.json");
  const tienda = crearTiendaDatos(rutaProductos, rutaPedidos);
  const antes = tienda.buscarProducto(2);
  assert.equal(tienda.descontarStock(2, 3), true);
  assert.equal(tienda.buscarProducto(2).stock, antes.stock - 3);
  const recargada = crearTiendaDatos(rutaProductos, rutaPedidos);
  assert.equal(recargada.buscarProducto(2).stock, antes.stock - 3);
  fs.rmSync(dir, { recursive: true, force: true });
});

test("no se descuenta stock si no alcanza", () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "tienda-test-"));
  const tienda = crearTiendaDatos(path.join(dir, "productos.json"), path.join(dir, "pedidos.json"));
  assert.equal(tienda.descontarStock(2, 9999), false);
  fs.rmSync(dir, { recursive: true, force: true });
});
