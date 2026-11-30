const http = require("node:http");
const fs = require("node:fs");
const path = require("node:path");
const { crearTiendaDatos } = require("./datos");

const PUERTO = process.env.PORT || 3000;
const rutaProductos = process.env.DATA_PRODUCTOS || path.join(__dirname, "..", "data", "productos.json");
const rutaPedidos = process.env.DATA_PEDIDOS || path.join(__dirname, "..", "data", "pedidos.json");
const tienda = crearTiendaDatos(rutaProductos, rutaPedidos);

function enviarJson(res, estado, cuerpo) {
  const texto = JSON.stringify(cuerpo);
  res.writeHead(estado, { "Content-Type": "application/json; charset=utf-8" });
  res.end(texto);
}

function filtrarProductos(productos, parametros) {
  let resultado = productos;
  const texto = parametros.get("q");
  const categoria = parametros.get("categoria");
  if (texto) {
    const buscado = texto.toLowerCase();
    resultado = resultado.filter((p) => p.nombre.toLowerCase().includes(buscado) || p.descripcion.toLowerCase().includes(buscado));
  }
  if (categoria) {
    resultado = resultado.filter((p) => p.categoria === categoria.toLowerCase());
  }
  return resultado;
}

const servidor = http.createServer((req, res) => {
  const url = new URL(req.url, "http://localhost");
  if (req.method === "GET" && url.pathname === "/api/productos") {
    return enviarJson(res, 200, filtrarProductos(tienda.listarProductos(), url.searchParams));
  }
  const coincidencia = url.pathname.match(/^\/api\/productos\/(\d+)$/);
  if (req.method === "GET" && coincidencia) {
    const producto = tienda.buscarProducto(coincidencia[1]);
    if (!producto) return enviarJson(res, 404, { error: "Producto no encontrado" });
    return enviarJson(res, 200, producto);
  }
  return enviarJson(res, 404, { error: "Ruta no encontrada" });
});

if (require.main === module) {
  servidor.listen(PUERTO, () => console.log("Tienda escuchando en el puerto " + PUERTO));
}

module.exports = { servidor, tienda, filtrarProductos };
