const http = require("node:http");
const fs = require("node:fs");
const path = require("node:path");
const { crearTiendaDatos } = require("./datos");
const { crearCarrito, agregarAlCarrito, quitarDelCarrito, calcularTotales, validarStock } = require("./carrito");

const PUERTO = process.env.PORT || 3000;
const CLAVE_ADMIN = process.env.ADMIN_KEY || "demo-admin-123";
const rutaProductos = process.env.DATA_PRODUCTOS || path.join(__dirname, "..", "data", "productos.json");
const rutaPedidos = process.env.DATA_PEDIDOS || path.join(__dirname, "..", "data", "pedidos.json");
const tienda = crearTiendaDatos(rutaProductos, rutaPedidos);
let carrito = crearCarrito();

function enviarJson(res, estado, cuerpo) {
  res.writeHead(estado, { "Content-Type": "application/json; charset=utf-8" });
  res.end(JSON.stringify(cuerpo));
}

function leerCuerpo(req) {
  return new Promise((resolve) => {
    let datos = "";
    req.on("data", (trozo) => { datos += trozo; });
    req.on("end", () => {
      try { resolve(datos ? JSON.parse(datos) : {}); } catch { resolve(null); }
    });
  });
}

function filtrarProductos(productos, parametros) {
  let resultado = productos;
  const texto = parametros.get("q");
  const categoria = parametros.get("categoria");
  if (texto) {
    const buscado = texto.toLowerCase();
    resultado = resultado.filter((p) => p.nombre.toLowerCase().includes(buscado) || p.descripcion.toLowerCase().includes(buscado));
  }
  if (categoria) resultado = resultado.filter((p) => p.categoria === categoria.toLowerCase());
  return resultado;
}

function validarCliente(cliente) {
  const errores = [];
  if (!cliente || !cliente.nombre || String(cliente.nombre).trim().length < 3) errores.push("El nombre es obligatorio");
  if (!cliente || !cliente.email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cliente.email)) errores.push("El correo no es valido");
  if (!cliente || !cliente.direccion || String(cliente.direccion).trim().length < 5) errores.push("La direccion es obligatoria");
  return errores;
}

function esAdmin(req) {
  return req.headers["x-admin-key"] === CLAVE_ADMIN;
}

function validarProducto(datos) {
  const errores = [];
  if (!datos.nombre) errores.push("El nombre es obligatorio");
  if (!datos.categoria) errores.push("La categoria es obligatoria");
  if (datos.precio === undefined || Number(datos.precio) < 0) errores.push("El precio no es valido");
  if (datos.stock === undefined || Number(datos.stock) < 0) errores.push("El stock no es valido");
  return errores;
}

const servidor = http.createServer(async (req, res) => {
  const partes = req.url.split("?");
  const ruta = partes[0];
  const parametros = new URLSearchParams(partes[1] || "");

  if (req.method === "GET" && ruta === "/api/productos") {
    return enviarJson(res, 200, filtrarProductos(tienda.listarProductos(), parametros));
  }
  const coincidencia = ruta.match(/^\/api\/productos\/(\d+)$/);
  if (req.method === "GET" && coincidencia) {
    const producto = tienda.buscarProducto(coincidencia[1]);
    if (!producto) return enviarJson(res, 404, { error: "Producto no encontrado" });
    return enviarJson(res, 200, producto);
  }
  if (req.method === "GET" && ruta === "/api/carrito") {
    return enviarJson(res, 200, { items: carrito.items, totales: calcularTotales(carrito) });
  }
  if (req.method === "POST" && ruta === "/api/carrito/agregar") {
    const cuerpo = await leerCuerpo(req);
    if (!cuerpo) return enviarJson(res, 400, { error: "Cuerpo no valido" });
    const producto = tienda.buscarProducto(cuerpo.id);
    if (!producto) return enviarJson(res, 404, { error: "Producto no encontrado" });
    try {
      agregarAlCarrito(carrito, producto, cuerpo.cantidad || 1);
    } catch (error) {
      return enviarJson(res, 400, { error: error.message });
    }
    return enviarJson(res, 200, { items: carrito.items, totales: calcularTotales(carrito) });
  }
  const quitar = ruta.match(/^\/api\/carrito\/(\d+)$/);
  if (req.method === "DELETE" && quitar) {
    quitarDelCarrito(carrito, quitar[1]);
    return enviarJson(res, 200, { items: carrito.items, totales: calcularTotales(carrito) });
  }
  if (req.method === "POST" && ruta === "/api/carrito/vaciar") {
    carrito = crearCarrito();
    return enviarJson(res, 200, { items: [], totales: calcularTotales(carrito) });
  }
  if (req.method === "POST" && ruta === "/api/checkout") {
    const cuerpo = await leerCuerpo(req);
    if (!cuerpo) return enviarJson(res, 400, { error: "Cuerpo no valido" });
    let carritoPedido = crearCarrito();
    const itemsEntrada = Array.isArray(cuerpo.items) && cuerpo.items.length ? cuerpo.items : carrito.items;
    if (!itemsEntrada.length) return enviarJson(res, 400, { errores: ["El carrito esta vacio"] });
    for (const item of itemsEntrada) {
      const producto = tienda.buscarProducto(item.id);
      if (!producto) return enviarJson(res, 404, { error: "Producto no encontrado: " + item.id });
      agregarAlCarrito(carritoPedido, producto, item.cantidad || 1);
    }
    const erroresCliente = validarCliente(cuerpo.cliente);
    if (erroresCliente.length) return enviarJson(res, 400, { errores: erroresCliente });
    const erroresStock = validarStock(carritoPedido, tienda.listarProductos());
    if (erroresStock.length) return enviarJson(res, 400, { errores: erroresStock });
    for (const item of carritoPedido.items) tienda.descontarStock(item.id, item.cantidad);
    const totales = calcularTotales(carritoPedido);
    const pedido = {
      id: Date.now(),
      cliente: { nombre: cuerpo.cliente.nombre, email: cuerpo.cliente.email, direccion: cuerpo.cliente.direccion, telefono: cuerpo.cliente.telefono || "" },
      items: carritoPedido.items,
      subtotal: totales.subtotal,
      iva: totales.iva,
      total: totales.total,
      estado: "confirmado",
      fecha: new Date().toISOString()
    };
    tienda.guardarPedido(pedido);
    if (!Array.isArray(cuerpo.items) || !cuerpo.items.length) carrito = crearCarrito();
    return enviarJson(res, 201, pedido);
  }
  if (ruta.startsWith("/api/admin/")) {
    if (!esAdmin(req)) return enviarJson(res, 401, { error: "Clave de admin no valida" });
    if (req.method === "GET" && ruta === "/api/admin/productos") return enviarJson(res, 200, tienda.listarProductos());
    if (req.method === "POST" && ruta === "/api/admin/productos") {
      const cuerpo = await leerCuerpo(req);
      if (!cuerpo) return enviarJson(res, 400, { error: "Cuerpo no valido" });
      const errores = validarProducto(cuerpo);
      if (errores.length) return enviarJson(res, 400, { errores });
      const creado = tienda.crearProducto({ nombre: cuerpo.nombre, categoria: cuerpo.categoria, precio: Number(cuerpo.precio), stock: Number(cuerpo.stock), descripcion: cuerpo.descripcion || "" });
      return enviarJson(res, 201, creado);
    }
    const adminId = ruta.match(/^\/api\/admin\/productos\/(\d+)$/);
    if (req.method === "PUT" && adminId) {
      const cuerpo = await leerCuerpo(req);
      if (!cuerpo) return enviarJson(res, 400, { error: "Cuerpo no valido" });
      const cambios = { ...cuerpo };
      if (cambios.precio !== undefined) cambios.precio = Number(cambios.precio);
      if (cambios.stock !== undefined) cambios.stock = Number(cambios.stock);
      const actualizado = tienda.actualizarProducto(adminId[1], cambios);
      if (!actualizado) return enviarJson(res, 404, { error: "Producto no encontrado" });
      return enviarJson(res, 200, actualizado);
    }
    if (req.method === "DELETE" && adminId) {
      if (!tienda.eliminarProducto(adminId[1])) return enviarJson(res, 404, { error: "Producto no encontrado" });
      return enviarJson(res, 200, { ok: true });
    }
    return enviarJson(res, 404, { error: "Ruta de admin no encontrada" });
  }
  if (req.method === "GET" && (ruta === "/" || ruta === "/index.html" || ruta === "/admin.html")) {
    const archivo = path.join(__dirname, "..", "public", ruta === "/admin.html" ? "admin.html" : "index.html");
    if (fs.existsSync(archivo)) {
      res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
      return res.end(fs.readFileSync(archivo, "utf8"));
    }
  }
  if (req.method === "GET" && ruta.startsWith("/public/")) {
    const nombre = path.basename(ruta);
    const archivo = path.join(__dirname, "..", "public", nombre);
    if (fs.existsSync(archivo)) {
      const tipo = nombre.endsWith(".css") ? "text/css; charset=utf-8" : nombre.endsWith(".js") ? "text/javascript; charset=utf-8" : "text/plain; charset=utf-8";
      res.writeHead(200, { "Content-Type": tipo });
      return res.end(fs.readFileSync(archivo, "utf8"));
    }
  }
  if (req.method === "GET" && (ruta === "/app.js" || ruta === "/styles.css" || ruta === "/admin.js")) {
    const archivo = path.join(__dirname, "..", "public", ruta.slice(1));
    if (fs.existsSync(archivo)) {
      const tipo = ruta.endsWith(".css") ? "text/css; charset=utf-8" : "text/javascript; charset=utf-8";
      res.writeHead(200, { "Content-Type": tipo });
      return res.end(fs.readFileSync(archivo, "utf8"));
    }
  }
  return enviarJson(res, 404, { error: "Ruta no encontrada" });
});

if (require.main === module) {
  servidor.listen(PUERTO, () => console.log("Tienda escuchando en el puerto " + PUERTO));
}

module.exports = { servidor, tienda, filtrarProductos, validarCliente, validarProducto };
